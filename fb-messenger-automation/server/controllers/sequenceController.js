const { MessageSequence } = require('../models');
const logger = require('../config/logger');

const getSequences = async (req, res) => {
  try {
    const sequences = await MessageSequence.findAll({
      where: { 
        clientId: req.clientId,
        isActive: true
      },
      order: [['isDefault', 'DESC'], ['createdAt', 'DESC']],
      attributes: ['id', 'name', 'messages', 'timers', 'isDefault', 'finalAction', 'createdAt']
    });

    res.json({ sequences });
  } catch (error) {
    logger.error('Error getting message sequences', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูลลำดับข้อความ'
    });
  }
};

const createSequence = async (req, res) => {
  try {
    const { name, messages, timers, finalAction, isDefault } = req.body;

    if (messages.length !== timers.length) {
      return res.status(400).json({
        error: 'จำนวนข้อความและเวลาต้องเท่ากัน'
      });
    }

    const sequence = await MessageSequence.create({
      clientId: req.clientId,
      name,
      messages,
      timers,
      finalAction: finalAction || 'block',
      isDefault: isDefault || false
    });

    logger.info('Message sequence created', {
      sequenceId: sequence.id,
      clientId: req.clientId,
      name,
      messagesCount: messages.length
    });

    res.status(201).json({
      message: 'สร้างลำดับข้อความสำเร็จ',
      sequence: sequence.toJSON()
    });

  } catch (error) {
    logger.error('Error creating message sequence', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการสร้างลำดับข้อความ'
    });
  }
};

const updateSequence = async (req, res) => {
  try {
    const { sequenceId } = req.params;
    const { name, messages, timers, finalAction, isDefault } = req.body;

    const sequence = await MessageSequence.findOne({
      where: {
        id: sequenceId,
        clientId: req.clientId
      }
    });

    if (!sequence) {
      return res.status(404).json({
        error: 'ไม่พบลำดับข้อความ'
      });
    }

    if (messages && timers && messages.length !== timers.length) {
      return res.status(400).json({
        error: 'จำนวนข้อความและเวลาต้องเท่ากัน'
      });
    }

    sequence.name = name || sequence.name;
    sequence.messages = messages || sequence.messages;
    sequence.timers = timers || sequence.timers;
    sequence.finalAction = finalAction || sequence.finalAction;
    
    if (typeof isDefault === 'boolean') {
      sequence.isDefault = isDefault;
    }

    await sequence.save();

    logger.info('Message sequence updated', {
      sequenceId,
      clientId: req.clientId
    });

    res.json({
      message: 'อัพเดทลำดับข้อความสำเร็จ',
      sequence: sequence.toJSON()
    });

  } catch (error) {
    logger.error('Error updating message sequence', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการอัพเดทลำดับข้อความ'
    });
  }
};

const deleteSequence = async (req, res) => {
  try {
    const { sequenceId } = req.params;

    const sequence = await MessageSequence.findOne({
      where: {
        id: sequenceId,
        clientId: req.clientId
      }
    });

    if (!sequence) {
      return res.status(404).json({
        error: 'ไม่พบลำดับข้อความ'
      });
    }

    if (sequence.isDefault) {
      return res.status(400).json({
        error: 'ไม่สามารถลบลำดับข้อความเริ่มต้นได้'
      });
    }

    sequence.isActive = false;
    await sequence.save();

    logger.info('Message sequence deleted', {
      sequenceId,
      clientId: req.clientId
    });

    res.json({
      message: 'ลบลำดับข้อความสำเร็จ'
    });

  } catch (error) {
    logger.error('Error deleting message sequence', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการลบลำดับข้อความ'
    });
  }
};

const getSequence = async (req, res) => {
  try {
    const { sequenceId } = req.params;

    const sequence = await MessageSequence.findOne({
      where: {
        id: sequenceId,
        clientId: req.clientId,
        isActive: true
      }
    });

    if (!sequence) {
      return res.status(404).json({
        error: 'ไม่พบลำดับข้อความ'
      });
    }

    res.json({ sequence });

  } catch (error) {
    logger.error('Error getting message sequence', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูลลำดับข้อความ'
    });
  }
};

const setDefaultSequence = async (req, res) => {
  try {
    const { sequenceId } = req.params;

    const sequence = await MessageSequence.findOne({
      where: {
        id: sequenceId,
        clientId: req.clientId,
        isActive: true
      }
    });

    if (!sequence) {
      return res.status(404).json({
        error: 'ไม่พบลำดับข้อความ'
      });
    }

    await MessageSequence.update(
      { isDefault: false },
      { where: { clientId: req.clientId } }
    );

    sequence.isDefault = true;
    await sequence.save();

    logger.info('Default message sequence set', {
      sequenceId,
      clientId: req.clientId
    });

    res.json({
      message: 'ตั้งเป็นลำดับข้อความเริ่มต้นสำเร็จ',
      sequence: sequence.toJSON()
    });

  } catch (error) {
    logger.error('Error setting default sequence', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการตั้งค่า'
    });
  }
};

module.exports = {
  getSequences,
  createSequence,
  updateSequence,
  deleteSequence,
  getSequence,
  setDefaultSequence
};