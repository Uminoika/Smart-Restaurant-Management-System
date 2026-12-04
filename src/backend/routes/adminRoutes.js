const express = require('express');
const router = express.Router();
const { protect, authorizeAdmin } = require('../middleware/auth');
const { getOverview } = require('../controllers/adminController');

router.use(protect, authorizeAdmin);
router.get('/overview', getOverview);

module.exports = router;