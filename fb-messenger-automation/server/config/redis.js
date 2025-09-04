const redis = require('redis');
const winston = require('./logger');

const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        winston.error('Redis connection failed after 10 retries');
        return new Error('Too many retries');
      }
      return Math.min(retries * 50, 500);
    }
  }
});

redisClient.on('error', (err) => {
  winston.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  winston.info('Redis client connected');
});

redisClient.on('ready', () => {
  winston.info('Redis client ready');
});

const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    winston.error('Failed to connect to Redis:', error);
    process.exit(1);
  }
};

module.exports = {
  redisClient,
  connectRedis
};