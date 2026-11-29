const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { uploadSingle, handleMulterError } = require('../middlewares/upload');

router.post(
  '/disease-detect',
  uploadSingle('image'),
  handleMulterError,
  aiController.aiDiseaseDetect
);
router.get('/price-predict', aiController.aiPricePredict);
router.post('/voice-assistant', aiController.aiVoiceAssistant);
router.post('/chatbot', aiController.aiChatbot);

module.exports = router;
