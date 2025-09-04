const express = require('express');
const { param, body, query } = require('express-validator');
const { 
  getDashboard, 
  getConversations, 
  getConversation,
  updateConversationStatus
} = require('../controllers/dashboardController');
const { auth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

const conversationIdValidation = [
  param('conversationId')
    .isUUID()
    .withMessage('Conversation ID ไม่ถูกต้อง')
];

const updateStatusValidation = [
  body('status')
    .isIn(['active', 'pending', 'resolved', 'blocked'])
    .withMessage('สถานะไม่ถูกต้อง')
];

const conversationsQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('หน้าต้องเป็นตัวเลขมากกว่า 0'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('จำนวนต่อหน้าต้องอยู่ระหว่าง 1-100'),
  query('status')
    .optional()
    .isIn(['all', 'active', 'pending', 'resolved', 'blocked'])
    .withMessage('สถานะไม่ถูกต้อง')
];

router.get('/', auth, getDashboard);
router.get('/conversations', auth, conversationsQueryValidation, handleValidationErrors, getConversations);
router.get('/conversations/:conversationId', auth, conversationIdValidation, handleValidationErrors, getConversation);
router.put('/conversations/:conversationId/status', auth, conversationIdValidation, updateStatusValidation, handleValidationErrors, updateConversationStatus);

module.exports = router;