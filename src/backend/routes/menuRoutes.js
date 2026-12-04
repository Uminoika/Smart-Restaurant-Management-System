const express = require('express');
const router = express.Router();
const { protect, authorizeAdmin } = require('../middleware/auth');
const {
    getMenuItems,
    getMenuItemById,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem
} = require('../controllers/menuController');

router.get('/', getMenuItems);
router.get('/:id', getMenuItemById);
router.post('/', protect, authorizeAdmin, createMenuItem);
router.put('/:id', protect, authorizeAdmin, updateMenuItem);
router.delete('/:id', protect, authorizeAdmin, deleteMenuItem);

module.exports = router;