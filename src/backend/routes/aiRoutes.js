const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { askAssistant } = require('../controllers/aiController');

router.post('/ask', protect, askAssistant);

module.exports = router;