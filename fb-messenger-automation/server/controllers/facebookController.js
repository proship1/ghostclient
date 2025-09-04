const { FacebookPage, Client } = require('../models');
const facebookService = require('../services/facebookService');
const logger = require('../config/logger');
const crypto = require('crypto');

const getAuthUrl = async (req, res) => {
  try {
    const state = crypto.randomBytes(16).toString('hex');
    const authUrl = facebookService.generateAuthUrl(state);
    
    req.session = req.session || {};
    req.session.facebookState = state;
    
    res.json({
      authUrl,
      state
    });
  } catch (error) {
    logger.error('Error generating Facebook auth URL', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการสร้างลิงก์เชื่อมต่อ Facebook'
    });
  }
};

const handleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code) {
      return res.status(400).json({
        error: 'ไม่ได้รับรหัสจาก Facebook'
      });
    }

    const userAccessToken = await facebookService.getAccessTokenFromCode(code);
    const longLivedToken = await facebookService.exchangeToken(userAccessToken);
    const pages = await facebookService.getUserPages(longLivedToken);

    res.json({
      message: 'เชื่อมต่อ Facebook สำเร็จ',
      pages: pages.map(page => ({
        id: page.id,
        name: page.name,
        picture: page.picture?.data?.url
      }))
    });

  } catch (error) {
    logger.error('Facebook callback error', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการเชื่อมต่อ Facebook'
    });
  }
};

const connectPage = async (req, res) => {
  try {
    const { pageId, accessToken } = req.body;
    
    if (!pageId || !accessToken) {
      return res.status(400).json({
        error: 'กรุณาระบุ Page ID และ Access Token'
      });
    }

    const existingPage = await FacebookPage.findOne({
      where: { pageId }
    });

    if (existingPage) {
      return res.status(400).json({
        error: 'Facebook Page นี้ได้ถูกเชื่อมต่อแล้ว'
      });
    }

    const pageInfo = await facebookService.getPageInfo(accessToken);
    
    if (pageInfo.id !== pageId) {
      return res.status(400).json({
        error: 'Access Token ไม่ตรงกับ Page ID'
      });
    }

    await facebookService.subscribeWebhook(pageId, accessToken);

    const facebookPage = await FacebookPage.create({
      clientId: req.clientId,
      pageId,
      pageName: pageInfo.name,
      accessToken,
      webhookVerified: true
    });

    logger.info('Facebook page connected', {
      pageId,
      clientId: req.clientId,
      pageName: pageInfo.name
    });

    res.json({
      message: 'เชื่อมต่อ Facebook Page สำเร็จ',
      page: {
        id: facebookPage.id,
        pageId: facebookPage.pageId,
        pageName: facebookPage.pageName
      }
    });

  } catch (error) {
    logger.error('Error connecting Facebook page', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการเชื่อมต่อ Facebook Page'
    });
  }
};

const getPages = async (req, res) => {
  try {
    const pages = await FacebookPage.findAll({
      where: {
        clientId: req.clientId,
        isActive: true
      },
      attributes: ['id', 'pageId', 'pageName', 'webhookVerified', 'lastWebhookAt', 'createdAt']
    });

    res.json({ pages });
  } catch (error) {
    logger.error('Error getting Facebook pages', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูล Facebook Pages'
    });
  }
};

const disconnectPage = async (req, res) => {
  try {
    const { pageId } = req.params;

    const page = await FacebookPage.findOne({
      where: {
        id: pageId,
        clientId: req.clientId
      }
    });

    if (!page) {
      return res.status(404).json({
        error: 'ไม่พบ Facebook Page'
      });
    }

    page.isActive = false;
    await page.save();

    logger.info('Facebook page disconnected', {
      pageId: page.pageId,
      clientId: req.clientId
    });

    res.json({
      message: 'ตัดการเชื่อมต่อ Facebook Page สำเร็จ'
    });

  } catch (error) {
    logger.error('Error disconnecting Facebook page', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการตัดการเชื่อมต่อ'
    });
  }
};

module.exports = {
  getAuthUrl,
  handleCallback,
  connectPage,
  getPages,
  disconnectPage
};