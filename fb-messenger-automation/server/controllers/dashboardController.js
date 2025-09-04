const { Op } = require('sequelize');
const { Conversation, MessageLog, FacebookPage, MessageSequence } = require('../models');
const logger = require('../config/logger');

const getDashboard = async (req, res) => {
  try {
    const clientId = req.clientId;
    
    const facebookPages = await FacebookPage.findAll({
      where: { 
        clientId,
        isActive: true 
      },
      attributes: ['pageId']
    });

    const pageIds = facebookPages.map(page => page.pageId);

    if (pageIds.length === 0) {
      return res.json({
        totalConversations: 0,
        activeConversations: 0,
        automationActive: 0,
        blockedConversations: 0,
        todayMessages: 0,
        connectedPages: 0
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalConversations,
      activeConversations,
      automationActive,
      blockedConversations,
      todayMessages
    ] = await Promise.all([
      Conversation.count({
        where: { pageId: pageIds }
      }),
      Conversation.count({
        where: { 
          pageId: pageIds,
          conversationStatus: 'active'
        }
      }),
      Conversation.count({
        where: { 
          pageId: pageIds,
          automationActive: true
        }
      }),
      Conversation.count({
        where: { 
          pageId: pageIds,
          isBlocked: true
        }
      }),
      MessageLog.count({
        include: [{
          model: Conversation,
          as: 'conversation',
          where: { pageId: pageIds },
          attributes: []
        }],
        where: {
          sentAt: {
            [Op.gte]: today,
            [Op.lt]: tomorrow
          }
        }
      })
    ]);

    res.json({
      totalConversations,
      activeConversations,
      automationActive,
      blockedConversations,
      todayMessages,
      connectedPages: facebookPages.length
    });

  } catch (error) {
    logger.error('Error getting dashboard data', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูล Dashboard'
    });
  }
};

const getConversations = async (req, res) => {
  try {
    const clientId = req.clientId;
    const { page = 1, limit = 20, status, search } = req.query;

    const facebookPages = await FacebookPage.findAll({
      where: { 
        clientId,
        isActive: true 
      },
      attributes: ['pageId']
    });

    const pageIds = facebookPages.map(page => page.pageId);

    if (pageIds.length === 0) {
      return res.json({
        conversations: [],
        pagination: {
          page: 1,
          limit: parseInt(limit),
          total: 0,
          pages: 0
        }
      });
    }

    const where = {
      pageId: pageIds
    };

    if (status && status !== 'all') {
      where.conversationStatus = status;
    }

    if (search) {
      where.customerName = {
        [Op.iLike]: `%${search}%`
      };
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: conversations } = await Conversation.findAndCountAll({
      where,
      include: [
        {
          model: FacebookPage,
          as: 'facebookPage',
          attributes: ['pageName']
        },
        {
          model: MessageLog,
          as: 'messages',
          limit: 1,
          order: [['sentAt', 'DESC']],
          attributes: ['messageText', 'direction', 'sentAt', 'automationTriggered']
        }
      ],
      order: [['lastMessageAt', 'DESC']],
      limit: parseInt(limit),
      offset
    });

    const conversationsWithLastMessage = conversations.map(conversation => {
      const conversationData = conversation.toJSON();
      conversationData.lastMessage = conversationData.messages[0] || null;
      delete conversationData.messages;
      return conversationData;
    });

    res.json({
      conversations: conversationsWithLastMessage,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count,
        pages: Math.ceil(count / parseInt(limit))
      }
    });

  } catch (error) {
    logger.error('Error getting conversations', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูลการสนทนา'
    });
  }
};

const getConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const clientId = req.clientId;

    const conversation = await Conversation.findOne({
      where: { id: conversationId },
      include: [
        {
          model: FacebookPage,
          as: 'facebookPage',
          where: { clientId },
          attributes: ['id', 'pageName', 'pageId']
        },
        {
          model: MessageLog,
          as: 'messages',
          order: [['sentAt', 'ASC']],
          attributes: ['id', 'messageText', 'direction', 'messageType', 'automationTriggered', 'sentAt', 'deliveryStatus']
        }
      ]
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'ไม่พบการสนทนา'
      });
    }

    res.json({ conversation });

  } catch (error) {
    logger.error('Error getting conversation', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูลการสนทนา'
    });
  }
};

const updateConversationStatus = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { status } = req.body;
    const clientId = req.clientId;

    const conversation = await Conversation.findOne({
      where: { id: conversationId },
      include: [{
        model: FacebookPage,
        as: 'facebookPage',
        where: { clientId },
        attributes: ['id']
      }]
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'ไม่พบการสนทนา'
      });
    }

    conversation.conversationStatus = status;
    await conversation.save();

    logger.info('Conversation status updated', {
      conversationId,
      status,
      clientId
    });

    res.json({
      message: 'อัพเดทสถานะการสนทนาสำเร็จ',
      conversation: conversation.toJSON()
    });

  } catch (error) {
    logger.error('Error updating conversation status', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการอัพเดทสถานะ'
    });
  }
};

module.exports = {
  getDashboard,
  getConversations,
  getConversation,
  updateConversationStatus
};