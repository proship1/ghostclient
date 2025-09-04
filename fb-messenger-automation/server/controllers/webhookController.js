const { FacebookPage, Conversation, MessageLog } = require('../models');
const facebookService = require('../services/facebookService');
const automationService = require('../services/automationService');
const logger = require('../config/logger');

const verifyWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.FACEBOOK_VERIFY_TOKEN) {
      logger.info('Webhook verified');
      res.status(200).send(challenge);
    } else {
      logger.warn('Webhook verification failed', { mode, token });
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
};

const handleWebhook = async (req, res) => {
  try {
    const body = req.body;
    
    if (body.object !== 'page') {
      return res.sendStatus(404);
    }

    for (const entry of body.entry) {
      const pageId = entry.id;
      
      const facebookPage = await FacebookPage.findOne({ 
        where: { pageId },
        include: ['client']
      });

      if (!facebookPage) {
        logger.warn('Received webhook for unknown page', { pageId });
        continue;
      }

      facebookPage.lastWebhookAt = new Date();
      await facebookPage.save();

      if (entry.messaging) {
        for (const messagingEvent of entry.messaging) {
          await processMessagingEvent(messagingEvent, facebookPage);
        }
      }
    }

    res.status(200).send('EVENT_RECEIVED');
  } catch (error) {
    logger.error('Webhook processing error', error);
    res.sendStatus(500);
  }
};

const processMessagingEvent = async (event, facebookPage) => {
  try {
    const senderId = event.sender.id;
    const recipientId = event.recipient.id;
    const timestamp = new Date(event.timestamp);

    if (event.message && !event.message.is_echo) {
      await handleIncomingMessage(event, facebookPage);
    } else if (event.message && event.message.is_echo) {
      await handleOutgoingMessage(event, facebookPage);
    } else if (event.delivery) {
      await handleDeliveryConfirmation(event, facebookPage);
    } else if (event.read) {
      await handleMessageRead(event, facebookPage);
    }
  } catch (error) {
    logger.error('Error processing messaging event', error);
  }
};

const handleIncomingMessage = async (event, facebookPage) => {
  try {
    const senderId = event.sender.id;
    const messageText = event.message.text || '';
    const timestamp = new Date(event.timestamp);

    let conversation = await Conversation.findOne({
      where: {
        pageId: facebookPage.pageId,
        customerPsid: senderId
      }
    });

    if (!conversation) {
      const userProfile = await facebookService.getUserProfile(
        senderId, 
        facebookPage.accessToken
      );

      conversation = await Conversation.create({
        pageId: facebookPage.pageId,
        customerPsid: senderId,
        customerName: userProfile ? 
          `${userProfile.first_name} ${userProfile.last_name}` : 'ไม่ทราบชื่อ',
        lastMessageAt: timestamp,
        lastCustomerMessageAt: timestamp,
        conversationStatus: 'active'
      });

      logger.info('New conversation created', {
        conversationId: conversation.id,
        pageId: facebookPage.pageId,
        customerPsid: senderId
      });
    } else {
      conversation.lastMessageAt = timestamp;
      conversation.lastCustomerMessageAt = timestamp;
      
      if (conversation.automationActive) {
        conversation.automationActive = false;
        conversation.sequenceStep = 0;
        await automationService.cancelAutomationJobs(conversation.id);
        
        logger.info('Customer responded - automation cancelled', {
          conversationId: conversation.id
        });
      }
      
      await conversation.save();
    }

    await MessageLog.create({
      conversationId: conversation.id,
      messageText,
      direction: 'inbound',
      messageType: 'text',
      fbMessageId: event.message.mid,
      sentAt: timestamp
    });

    const io = require('../index').io;
    if (io) {
      io.to(`client_${facebookPage.clientId}`).emit('newMessage', {
        conversationId: conversation.id,
        message: {
          text: messageText,
          direction: 'inbound',
          timestamp: timestamp
        },
        conversation: conversation.toJSON()
      });
    }

    logger.info('Incoming message processed', {
      conversationId: conversation.id,
      messageText: messageText.substring(0, 50)
    });

  } catch (error) {
    logger.error('Error handling incoming message', error);
  }
};

const handleOutgoingMessage = async (event, facebookPage) => {
  try {
    if (!event.message.text) return;

    const recipientId = event.recipient.id;
    const messageText = event.message.text;
    const timestamp = new Date(event.timestamp);

    let conversation = await Conversation.findOne({
      where: {
        pageId: facebookPage.pageId,
        customerPsid: recipientId
      }
    });

    if (conversation) {
      conversation.lastMessageAt = timestamp;
      conversation.lastBusinessMessageAt = timestamp;
      await conversation.save();

      await MessageLog.create({
        conversationId: conversation.id,
        messageText,
        direction: 'outbound',
        messageType: 'text',
        fbMessageId: event.message.mid,
        sentAt: timestamp
      });

      if (!conversation.automationActive && !event.message.metadata?.automation) {
        setTimeout(async () => {
          const updatedConversation = await Conversation.findByPk(conversation.id);
          if (updatedConversation && 
              !updatedConversation.automationActive && 
              updatedConversation.lastBusinessMessageAt > updatedConversation.lastCustomerMessageAt) {
            
            await automationService.startAutomation(updatedConversation, facebookPage);
          }
        }, 30000);
      }

      const io = require('../index').io;
      if (io) {
        io.to(`client_${facebookPage.clientId}`).emit('newMessage', {
          conversationId: conversation.id,
          message: {
            text: messageText,
            direction: 'outbound',
            timestamp: timestamp
          },
          conversation: conversation.toJSON()
        });
      }
    }
  } catch (error) {
    logger.error('Error handling outgoing message', error);
  }
};

const handleDeliveryConfirmation = async (event, facebookPage) => {
  try {
    if (!event.delivery.mids) return;

    for (const messageId of event.delivery.mids) {
      await MessageLog.update(
        { deliveryStatus: 'delivered' },
        { where: { fbMessageId: messageId } }
      );
    }
  } catch (error) {
    logger.error('Error handling delivery confirmation', error);
  }
};

const handleMessageRead = async (event, facebookPage) => {
  try {
    const conversation = await Conversation.findOne({
      where: {
        pageId: facebookPage.pageId,
        customerPsid: event.sender.id
      }
    });

    if (conversation) {
      await MessageLog.update(
        { deliveryStatus: 'read' },
        { 
          where: { 
            conversationId: conversation.id,
            direction: 'outbound',
            sentAt: { [require('sequelize').Op.lte]: new Date(event.read.watermark) }
          }
        }
      );
    }
  } catch (error) {
    logger.error('Error handling message read', error);
  }
};

module.exports = {
  verifyWebhook,
  handleWebhook
};