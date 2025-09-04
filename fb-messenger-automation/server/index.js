require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');

const logger = require('./config/logger');
const { connectRedis } = require('./config/redis');
const db = require('./models');

const authRoutes = require('./routes/auth');
const facebookRoutes = require('./routes/facebook');
const dashboardRoutes = require('./routes/dashboard');
const sequenceRoutes = require('./routes/sequences');
const automationRoutes = require('./routes/automation');
const webhookRoutes = require('./routes/webhook');

require('./jobs/messageProcessor');

const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
  }
});

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    error: 'เกิดการเรียกใช้งาน API มากเกินไป กรุณารอสักครู่'
  }
});

const webhookLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 1000,
  skip: (req) => {
    return req.get('X-Hub-Signature-256') ? false : true;
  }
});

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(morgan('combined', {
  stream: {
    write: (message) => logger.info(message.trim())
  }
}));

app.use('/webhooks', webhookLimiter);
app.use('/api', limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/facebook', facebookRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sequences', sequenceRoutes);
app.use('/api/automation', automationRoutes);
app.use('/webhooks', webhookRoutes);

if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: 'ไม่พบหน้าที่ต้องการ' });
});

app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดของเซิร์ฟเวอร์' });
});

const jwt = require('jsonwebtoken');
const { Client } = require('./models');

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      throw new Error('No token provided');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const client = await Client.findByPk(decoded.id);
    
    if (!client || !client.isActive) {
      throw new Error('Invalid client');
    }

    socket.clientId = client.id;
    socket.join(`client_${client.id}`);
    next();
  } catch (error) {
    logger.warn('Socket authentication failed:', error.message);
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  logger.info('Client connected to socket', { 
    clientId: socket.clientId,
    socketId: socket.id 
  });

  socket.on('disconnect', () => {
    logger.info('Client disconnected from socket', { 
      clientId: socket.clientId,
      socketId: socket.id 
    });
  });

  socket.on('error', (error) => {
    logger.error('Socket error:', error);
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectRedis();
    
    await db.sequelize.authenticate();
    logger.info('Database connected successfully');

    if (process.env.NODE_ENV !== 'production') {
      await db.sequelize.sync({ alter: true });
      logger.info('Database synchronized');
    }

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

module.exports = { app, server, io };

if (require.main === module) {
  startServer();
}