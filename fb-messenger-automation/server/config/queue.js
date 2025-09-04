const Bull = require('bull');
const { redisClient } = require('./redis');
const logger = require('./logger');

const createQueue = (name, options = {}) => {
  const queue = new Bull(name, {
    redis: {
      port: process.env.REDIS_PORT || 6379,
      host: process.env.REDIS_HOST || 'localhost',
      password: process.env.REDIS_PASSWORD || undefined,
      ...(process.env.REDIS_URL && { 
        url: process.env.REDIS_URL 
      })
    },
    defaultJobOptions: {
      removeOnComplete: 50,
      removeOnFail: 50,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      ...options
    }
  });

  queue.on('error', (error) => {
    logger.error(`Queue ${name} error:`, error);
  });

  queue.on('waiting', (jobId) => {
    logger.debug(`Job ${jobId} is waiting in queue ${name}`);
  });

  queue.on('active', (job, jobPromise) => {
    logger.debug(`Job ${job.id} started in queue ${name}`);
  });

  queue.on('completed', (job, result) => {
    logger.debug(`Job ${job.id} completed in queue ${name}`);
  });

  queue.on('failed', (job, err) => {
    logger.error(`Job ${job.id} failed in queue ${name}:`, err);
  });

  return queue;
};

const messageQueue = createQueue('message-automation', {
  delay: 0,
  attempts: 2
});

const cleanupQueue = createQueue('cleanup', {
  repeat: { cron: '0 2 * * *' },
  attempts: 1
});

module.exports = {
  createQueue,
  messageQueue,
  cleanupQueue
};