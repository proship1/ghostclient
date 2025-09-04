const express = require('express');
const { body, param } = require('express-validator');
const { 
  getSequences,
  createSequence,
  updateSequence,
  deleteSequence,
  getSequence,
  setDefaultSequence
} = require('../controllers/sequenceController');
const { auth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

const sequenceValidation = [
  body('name')
    .isLength({ min: 2, max: 100 })
    .withMessage('ชื่อลำดับข้อความต้องมีความยาว 2-100 ตัวอักษร'),
  body('messages')
    .isArray({ min: 1, max: 10 })
    .withMessage('ต้องมีข้อความอย่างน้อย 1 ข้อความและไม่เกิน 10 ข้อความ'),
  body('messages.*')
    .isLength({ min: 1, max: 1000 })
    .withMessage('ข้อความต้องมีความยาว 1-1000 ตัวอักษร'),
  body('timers')
    .isArray({ min: 1, max: 10 })
    .withMessage('ต้องมีการตั้งเวลาอย่างน้อย 1 รายการและไม่เกิน 10 รายการ'),
  body('timers.*')
    .isInt({ min: 1, max: 10080 })
    .withMessage('เวลาต้องเป็นตัวเลขระหว่าง 1-10080 นาที (1 สัปดาห์)'),
  body('finalAction')
    .optional()
    .isIn(['none', 'block', 'notify'])
    .withMessage('การกระทำสุดท้ายไม่ถูกต้อง'),
  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage('isDefault ต้องเป็น boolean')
];

const updateSequenceValidation = [
  body('name')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('ชื่อลำดับข้อความต้องมีความยาว 2-100 ตัวอักษร'),
  body('messages')
    .optional()
    .isArray({ min: 1, max: 10 })
    .withMessage('ต้องมีข้อความอย่างน้อย 1 ข้อความและไม่เกิน 10 ข้อความ'),
  body('messages.*')
    .optional()
    .isLength({ min: 1, max: 1000 })
    .withMessage('ข้อความต้องมีความยาว 1-1000 ตัวอักษร'),
  body('timers')
    .optional()
    .isArray({ min: 1, max: 10 })
    .withMessage('ต้องมีการตั้งเวลาอย่างน้อย 1 รายการและไม่เกิน 10 รายการ'),
  body('timers.*')
    .optional()
    .isInt({ min: 1, max: 10080 })
    .withMessage('เวลาต้องเป็นตัวเลขระหว่าง 1-10080 นาที'),
  body('finalAction')
    .optional()
    .isIn(['none', 'block', 'notify'])
    .withMessage('การกระทำสุดท้ายไม่ถูกต้อง'),
  body('isDefault')
    .optional()
    .isBoolean()
    .withMessage('isDefault ต้องเป็น boolean')
];

const sequenceIdValidation = [
  param('sequenceId')
    .isUUID()
    .withMessage('Sequence ID ไม่ถูกต้อง')
];

router.get('/', auth, getSequences);
router.post('/', auth, sequenceValidation, handleValidationErrors, createSequence);
router.get('/:sequenceId', auth, sequenceIdValidation, handleValidationErrors, getSequence);
router.put('/:sequenceId', auth, sequenceIdValidation, updateSequenceValidation, handleValidationErrors, updateSequence);
router.delete('/:sequenceId', auth, sequenceIdValidation, handleValidationErrors, deleteSequence);
router.post('/:sequenceId/set-default', auth, sequenceIdValidation, handleValidationErrors, setDefaultSequence);

module.exports = router;