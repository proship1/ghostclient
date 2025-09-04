const jwt = require('jsonwebtoken');
const { Client } = require('../models');
const logger = require('../config/logger');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      throw new Error();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const client = await Client.findOne({ 
      where: { 
        id: decoded.id,
        isActive: true 
      }
    });

    if (!client) {
      throw new Error();
    }

    req.token = token;
    req.client = client;
    req.clientId = client.id;
    next();
  } catch (error) {
    logger.warn('Authentication failed', { error: error.message });
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const client = await Client.findOne({ 
      where: { 
        id: decoded.id,
        isActive: true 
      }
    });

    if (client) {
      req.token = token;
      req.client = client;
      req.clientId = client.id;
    }
    next();
  } catch (error) {
    next();
  }
};

module.exports = { auth, optionalAuth };