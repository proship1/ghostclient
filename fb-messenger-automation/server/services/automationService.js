const { MessageSequence, Client } = require('../models');
const { messageQueue } = require('../config/queue');
const logger = require('../config/logger');

class AutomationService {
  async startAutomation(conversation, facebookPage) {
    try {
      if (conversation.isBlocked || conversation.automationActive) {
        logger.info('Automation already active or conversation blocked', {
          conversationId: conversation.id
        });
        return;
      }

      const client = await Client.findByPk(facebookPage.clientId);
      if (client.globalPause) {
        logger.info('Global automation paused', {
          conversationId: conversation.id,
          clientId: client.id
        });
        return;
      }

      const sequence = await MessageSequence.findOne({
        where: {
          clientId: facebookPage.clientId,
          isActive: true,
          isDefault: true
        }
      });

      if (!sequence) {
        logger.warn('No default message sequence found', {
          clientId: facebookPage.clientId
        });
        return;
      }

      if (!sequence.messages || sequence.messages.length === 0) {
        logger.warn('Message sequence is empty', {
          sequenceId: sequence.id
        });
        return;
      }

      conversation.automationActive = true;
      conversation.sequenceStep = 0;
      await conversation.save();

      await this.scheduleSequenceMessages(conversation, sequence);

      logger.info('Automation started', {
        conversationId: conversation.id,
        sequenceId: sequence.id,
        messagesCount: sequence.messages.length
      });

      const io = require('../index').io;
      if (io) {
        io.to(`client_${facebookPage.clientId}`).emit('automationStarted', {
          conversationId: conversation.id,
          conversation: conversation.toJSON()
        });
      }

    } catch (error) {
      logger.error('Error starting automation', {
        error: error.message,
        conversationId: conversation.id
      });
      throw error;
    }
  }

  async scheduleSequenceMessages(conversation, sequence) {
    const { messages, timers } = sequence;
    const now = Date.now();

    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      const delay = timers[i] * 60 * 1000;
      
      const jobId = `${conversation.id}-step-${i + 1}`;
      
      await messageQueue.add(
        'follow-up-message',
        {
          conversationId: conversation.id,
          sequenceStep: i + 1,
          messageText: message
        },
        {
          delay,
          jobId,
          attempts: 2,
          removeOnComplete: true,
          removeOnFail: false
        }
      );

      logger.debug('Scheduled follow-up message', {
        conversationId: conversation.id,
        step: i + 1,
        delayMinutes: timers[i],
        jobId
      });
    }

    if (sequence.finalAction === 'block') {
      const totalDelay = timers.reduce((sum, timer) => sum + timer, 0) * 60 * 1000 + (5 * 60 * 1000);
      const blockJobId = `${conversation.id}-block`;

      await messageQueue.add(
        'block-customer',
        {
          conversationId: conversation.id
        },
        {
          delay: totalDelay,
          jobId: blockJobId,
          attempts: 1,
          removeOnComplete: true,
          removeOnFail: false
        }
      );

      logger.debug('Scheduled customer blocking', {
        conversationId: conversation.id,
        delayMinutes: totalDelay / (60 * 1000),
        jobId: blockJobId
      });
    }
  }

  async cancelAutomationJobs(conversationId) {
    try {
      const jobs = await messageQueue.getJobs(['waiting', 'delayed']);
      
      const jobsToCancel = jobs.filter(job => 
        job.data.conversationId === conversationId
      );

      for (const job of jobsToCancel) {
        await job.remove();
        logger.debug('Cancelled automation job', {
          jobId: job.id,
          conversationId
        });
      }

      logger.info('Automation jobs cancelled', {
        conversationId,
        cancelledJobsCount: jobsToCancel.length
      });

    } catch (error) {
      logger.error('Error cancelling automation jobs', {
        error: error.message,
        conversationId
      });
    }
  }

  async pauseAllAutomation(clientId) {
    try {
      const client = await Client.findByPk(clientId);
      if (!client) {
        throw new Error('Client not found');
      }

      client.globalPause = true;
      await client.save();

      logger.info('Global automation paused', { clientId });

      return { success: true, message: 'หยุดระบบอัตโนมัติทั้งหมดแล้ว' };
    } catch (error) {
      logger.error('Error pausing automation', error);
      throw error;
    }
  }

  async resumeAllAutomation(clientId) {
    try {
      const client = await Client.findByPk(clientId);
      if (!client) {
        throw new Error('Client not found');
      }

      client.globalPause = false;
      await client.save();

      logger.info('Global automation resumed', { clientId });

      return { success: true, message: 'เปิดระบบอัตโนมัติแล้ว' };
    } catch (error) {
      logger.error('Error resuming automation', error);
      throw error;
    }
  }

  async getAutomationStatus(clientId) {
    try {
      const client = await Client.findByPk(clientId);
      if (!client) {
        throw new Error('Client not found');
      }

      const jobs = await messageQueue.getJobs(['waiting', 'delayed', 'active']);
      
      return {
        globalPause: client.globalPause,
        pendingJobs: jobs.length,
        queueHealth: await this.checkQueueHealth()
      };
    } catch (error) {
      logger.error('Error getting automation status', error);
      throw error;
    }
  }

  async checkQueueHealth() {
    try {
      const waiting = await messageQueue.getWaiting();
      const active = await messageQueue.getActive();
      const completed = await messageQueue.getCompleted();
      const failed = await messageQueue.getFailed();

      return {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        healthy: failed.length < 10
      };
    } catch (error) {
      logger.error('Error checking queue health', error);
      return { healthy: false, error: error.message };
    }
  }

  async retryFailedJobs() {
    try {
      const failedJobs = await messageQueue.getFailed();
      let retriedCount = 0;

      for (const job of failedJobs) {
        if (job.attemptsMade < job.opts.attempts) {
          await job.retry();
          retriedCount++;
        }
      }

      logger.info('Failed jobs retried', { retriedCount });
      return { success: true, retriedCount };
    } catch (error) {
      logger.error('Error retrying failed jobs', error);
      throw error;
    }
  }
}

module.exports = new AutomationService();