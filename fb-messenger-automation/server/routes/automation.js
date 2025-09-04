const express = require('express');
const { body } = require('express-validator');
const { 
  toggleGlobalAutomation,
  getAutomationStatus,
  retryFailedJobs
} = require('../controllers/automationController');
const { auth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

const toggleValidation = [
  body('pause')
    .isBoolean()
    .withMessage('pause ต้องเป็น boolean')
];

router.post('/toggle', auth, toggleValidation, handleValidationErrors, toggleGlobalAutomation);
router.get('/status', auth, getAutomationStatus);
router.post('/retry-failed', auth, retryFailedJobs);

module.exports = router;