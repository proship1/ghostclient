const { Conversation, MessageLog, FacebookPage, Client, MessageSequence } = require('../models');
const facebookService = require('../services/facebookService');
const logger = require('../config/logger');
const { messageQueue } = require('../config/queue');

const processFollowUpMessage = async (job) => {
  try {
    const { conversationId, sequenceStep, messageText } = job.data;
    
    const conversation = await Conversation.findByPk(conversationId, {
      include: [{
        model: FacebookPage,
        as: 'facebookPage',
        include: [{
          model: Client,
          as: 'client'
        }]
      }]
    });

    if (!conversation) {
      logger.error('Conversation not found', { conversationId });
      return;
    }

    if (!conversation.facebookPage) {
      logger.error('Facebook page not found', { conversationId });
      return;
    }

    const client = conversation.facebookPage.client;
    if (client.globalPause || !conversation.automationActive) {
      logger.info('Automation paused or inactive', { conversationId });
      return;
    }

    if (conversation.conversationStatus === 'blocked') {
      logger.info('Conversation is blocked', { conversationId });
      return;
    }

    const lastMessage = await MessageLog.findOne({
      where: { conversationId },
      order: [['sentAt', 'DESC']]
    });

    if (lastMessage && 
        lastMessage.direction === 'inbound' && 
        lastMessage.sentAt > job.processedOn) {
      logger.info('Customer responded after job was queued', { conversationId });
      conversation.automationActive = false;
      await conversation.save();
      return;
    }

    await facebookService.sendMessage(
      conversation.facebookPage.accessToken,
      conversation.customerPsid,
      messageText
    );

    await MessageLog.create({
      conversationId,
      messageText,
      direction: 'outbound',
      messageType: 'text',
      automationTriggered: true,
      sequenceStep,
      sentAt: new Date()
    });

    conversation.sequenceStep = sequenceStep;
    await conversation.save();

    const io = require('../index').io;
    if (io) {
      io.to(`client_${client.id}`).emit('automationMessage', {
        conversationId,
        message: {
          text: messageText,
          direction: 'outbound',
          timestamp: new Date(),
          automated: true
        }
      });
    }

    logger.info('Follow-up message sent', {
      conversationId,
      sequenceStep,
      messagePreview: messageText.substring(0, 50)
    });

  } catch (error) {
    logger.error('Error processing follow-up message', {
      error: error.message,
      conversationId: job.data.conversationId
    });
    throw error;
  }
};

const processBlockCustomer = async (job) => {
  try {
    const { conversationId } = job.data;

    const conversation = await Conversation.findByPk(conversationId, {
      include: [{
        model: FacebookPage,
        as: 'facebookPage',
        include: [{
          model: Client,
          as: 'client'
        }]
      }]
    });

    if (!conversation) {
      logger.error('Conversation not found for blocking', { conversationId });
      return;
    }

    const client = conversation.facebookPage.client;
    if (client.globalPause) {
      logger.info('Global pause active - not blocking customer', { conversationId });
      return;
    }

    const warningMessage = 'เนื่องจากคุณไม่ได้ตอบกลับข้อความของเรา เราจึงขอปิดการสนทนานี้ หากต้องการติดต่ออีกครั้งกรุณาส่งข้อความใหม่';
    
    await facebookService.sendMessage(
      conversation.facebookPage.accessToken,
      conversation.customerPsid,
      warningMessage
    );

    await MessageLog.create({
      conversationId,
      messageText: warningMessage,
      direction: 'outbound',
      messageType: 'text',
      automationTriggered: true,
      sequenceStep: -1,
      sentAt: new Date()
    });

    conversation.isBlocked = true;
    conversation.conversationStatus = 'blocked';
    conversation.automationActive = false;
    await conversation.save();

    const io = require('../index').io;
    if (io) {
      io.to(`client_${client.id}`).emit('customerBlocked', {
        conversationId,
        conversation: conversation.toJSON()
      });
    }

    logger.info('Customer blocked', { conversationId });

  } catch (error) {
    logger.error('Error blocking customer', {
      error: error.message,
      conversationId: job.data.conversationId
    });
    throw error;
  }
};

messageQueue.process('follow-up-message', processFollowUpMessage);
messageQueue.process('block-customer', processBlockCustomer);

const cleanupCompletedJobs = async () => {
  try {
    await messageQueue.clean(24 * 60 * 60 * 1000, 'completed');
    await messageQueue.clean(7 * 24 * 60 * 60 * 1000, 'failed');
    logger.info('Queue cleanup completed');
  } catch (error) {
    logger.error('Queue cleanup failed', error);
  }
};

setInterval(cleanupCompletedJobs, 60 * 60 * 1000);

module.exports = {
  processFollowUpMessage,
  processBlockCustomer,
  cleanupCompletedJobs
};