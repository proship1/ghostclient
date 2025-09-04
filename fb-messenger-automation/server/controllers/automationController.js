const { Client } = require('../models');
const automationService = require('../services/automationService');
const logger = require('../config/logger');

const toggleGlobalAutomation = async (req, res) => {
  try {
    const { pause } = req.body;
    const clientId = req.clientId;

    let result;
    if (pause) {
      result = await automationService.pauseAllAutomation(clientId);
    } else {
      result = await automationService.resumeAllAutomation(clientId);
    }

    const io = require('../index').io;
    if (io) {
      io.to(`client_${clientId}`).emit('automationToggle', {
        globalPause: pause,
        message: result.message
      });
    }

    logger.info('Global automation toggled', {
      clientId,
      pause,
      action: pause ? 'paused' : 'resumed'
    });

    res.json(result);

  } catch (error) {
    logger.error('Error toggling global automation', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการเปลี่ยนสถานะระบบอัตโนมัติ'
    });
  }
};

const getAutomationStatus = async (req, res) => {
  try {
    const clientId = req.clientId;
    const status = await automationService.getAutomationStatus(clientId);

    res.json({
      status,
      message: 'ดึงข้อมูลสถานะระบบอัตโนมัติสำเร็จ'
    });

  } catch (error) {
    logger.error('Error getting automation status', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการดึงข้อมูลสถานะระบบอัตโนมัติ'
    });
  }
};

const retryFailedJobs = async (req, res) => {
  try {
    const result = await automationService.retryFailedJobs();

    logger.info('Failed jobs retry requested', {
      clientId: req.clientId,
      retriedCount: result.retriedCount
    });

    res.json({
      ...result,
      message: `ลองส่งข้อความที่ล้มเหลวใหม่แล้ว ${result.retriedCount} รายการ`
    });

  } catch (error) {
    logger.error('Error retrying failed jobs', error);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการลองส่งข้อความใหม่'
    });
  }
};

module.exports = {
  toggleGlobalAutomation,
  getAutomationStatus,
  retryFailedJobs
};