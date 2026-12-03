const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderItems,
  updateOrderStatus
} = require('../controllers/orderController');

router.use(protect);
router.post('/', createOrder);
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.patch('/:id/items', updateOrderItems);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;