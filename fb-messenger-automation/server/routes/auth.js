const express = require('express');
const { body } = require('express-validator');
const { register, login, getProfile, updateProfile } = require('../controllers/authController');
const { auth } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

const registerValidation = [
  body('email')
    .isEmail()
    .withMessage('กรุณาใส่อีเมลให้ถูกต้อง'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
  body('businessName')
    .optional()
    .isLength({ min: 2 })
    .withMessage('ชื่อธุรกิจต้องมีอย่างน้อย 2 ตัวอักษร')
];

const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('กรุณาใส่อีเมลให้ถูกต้อง'),
  body('password')
    .notEmpty()
    .withMessage('กรุณาใส่รหัสผ่าน')
];

const updateProfileValidation = [
  body('businessName')
    .optional()
    .isLength({ min: 2 })
    .withMessage('ชื่อธุรกิจต้องมีอย่างน้อย 2 ตัวอักษร')
];

router.post('/register', registerValidation, handleValidationErrors, register);
router.post('/login', loginValidation, handleValidationErrors, login);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, updateProfileValidation, handleValidationErrors, updateProfile);

module.exports = router;