const express = require('express');
const { body, param } = require('express-validator');
const { 
  getAuthUrl, 
  handleCallback, 
  connectPage, 
  getPages, 
  disconnectPage 
} = require('../controllers/facebookController');
const { auth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

const connectPageValidation = [
  body('pageId')
    .notEmpty()
    .withMessage('กรุณาระบุ Page ID'),
  body('accessToken')
    .notEmpty()
    .withMessage('กรุณาระบุ Access Token')
];

const pageIdValidation = [
  param('pageId')
    .isUUID()
    .withMessage('Page ID ไม่ถูกต้อง')
];

router.get('/auth-url', auth, getAuthUrl);
router.get('/callback', handleCallback);
router.post('/connect', auth, connectPageValidation, handleValidationErrors, connectPage);
router.get('/pages', auth, getPages);
router.delete('/pages/:pageId', auth, pageIdValidation, handleValidationErrors, disconnectPage);

module.exports = router;