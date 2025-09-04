const jwt = require('jsonwebtoken');
const { Client } = require('../models');
const logger = require('../config/logger');

const generateToken = (clientId) => {
  return jwt.sign(
    { id: clientId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const register = async (req, res) => {
  try {
    const { email, password, businessName } = req.body;

    const existingClient = await Client.findOne({ where: { email } });
    if (existingClient) {
      return res.status(400).json({
        error: 'อีเมลนี้ถูกใช้งานแล้ว'
      });
    }

    const client = await Client.create({
      email,
      passwordHash: password,
      businessName
    });

    const token = generateToken(client.id);

    logger.info('New client registered', { clientId: client.id, email });

    res.status(201).json({
      message: 'ลงทะเบียนสำเร็จ',
      token,
      client: client.toJSON()
    });
  } catch (error) {
    logger.error('Registration error', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการลงทะเบียน'
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const client = await Client.findOne({ where: { email } });
    if (!client) {
      return res.status(401).json({
        error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
      });
    }

    const isValidPassword = await client.validatePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
      });
    }

    if (!client.isActive) {
      return res.status(403).json({
        error: 'บัญชีของคุณถูกระงับ'
      });
    }

    client.lastLoginAt = new Date();
    await client.save();

    const token = generateToken(client.id);

    logger.info('Client logged in', { clientId: client.id, email });

    res.json({
      message: 'เข้าสู่ระบบสำเร็จ',
      token,
      client: client.toJSON()
    });
  } catch (error) {
    logger.error('Login error', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ'
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const client = await Client.findByPk(req.clientId, {
      include: ['facebookPages']
    });

    res.json({
      client: client.toJSON()
    });
  } catch (error) {
    logger.error('Get profile error', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูล'
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { businessName } = req.body;
    
    const client = await Client.findByPk(req.clientId);
    
    if (businessName) {
      client.businessName = businessName;
    }
    
    await client.save();

    res.json({
      message: 'อัพเดทข้อมูลสำเร็จ',
      client: client.toJSON()
    });
  } catch (error) {
    logger.error('Update profile error', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการอัพเดทข้อมูล'
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile
};