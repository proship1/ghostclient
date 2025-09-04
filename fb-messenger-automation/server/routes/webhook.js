const express = require('express');
const { verifyWebhook, handleWebhook } = require('../controllers/webhookController');
const facebookService = require('../services/facebookService');
const logger = require('../config/logger');

const router = express.Router();

const verifyFacebookSignature = (req, res, next) => {
  const signature = req.get('X-Hub-Signature-256');
  
  if (!signature) {
    logger.warn('Missing Facebook signature');
    return res.status(401).send('Unauthorized');
  }

  const isValid = facebookService.verifyWebhookSignature(
    signature,
    JSON.stringify(req.body)
  );

  if (!isValid) {
    logger.warn('Invalid Facebook signature');
    return res.status(401).send('Unauthorized');
  }

  next();
};

router.get('/facebook', verifyWebhook);
router.post('/facebook', express.json({ verify: (req, res, buf) => {
  req.rawBody = buf.toString();
}}), verifyFacebookSignature, handleWebhook);

module.exports = router;