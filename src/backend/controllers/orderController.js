const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const DELIVERY_FEE = 4.99;

async function buildVerifiedOrderPayload(rawItems, orderType, deliveryAddress) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Order must include at least one item.');
  }

  if (orderType === 'Delivery' && (!deliveryAddress || !deliveryAddress.trim())) {
    throw new Error('Delivery address is required for delivery orders.');
  }

  let subtotal = 0;
  const verifiedItems = [];

  for (const entry of rawItems) {
    const qty = Number(entry.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new Error('Each item quantity must be a whole number of at least 1.');
    }

    const menuDoc = await MenuItem.findById(entry.menuItemId || entry.id);
    if (!menuDoc) {
      throw new Error(`Menu item not found: ${entry.menuItemId || entry.id}`);
    }
    if (!menuDoc.isAvailable) {
      throw new Error(`"${menuDoc.name}" is currently unavailable.`);
    }

    subtotal += menuDoc.price * qty;
    verifiedItems.push({
      menuItem: menuDoc._id,
      nameSnapshot: menuDoc.name,
      priceSnapshot: menuDoc.price,
      quantity: qty
    });
  }

  const fee = orderType === 'Delivery' ? DELIVERY_FEE : 0;
  const total = Number((subtotal + fee).toFixed(2));

  return {
    items: verifiedItems,
    subtotal: Number(subtotal.toFixed(2)),
    deliveryFee: fee,
    total
  };
}

exports.createOrder = async (req, res) => {
  try {
    const { items, orderType = 'Pickup', deliveryAddress = '' } = req.body;
    const pricing = await buildVerifiedOrderPayload(items, orderType, deliveryAddress);

    const order = await Order.create({
      user: req.user.id,
      orderType,
      deliveryAddress: orderType === 'Delivery' ? deliveryAddress.trim() : 'Pickup at Restaurant',
      ...pricing,
      status: 'Preparing'
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load orders.' });
  }
};

// GET /api/orders/:id
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (req.user.role !== 'admin' && order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied to this order.' });
    }

    res.json(order);
  } catch (err) {
    res.status(400).json({ message: 'Invalid order ID.' });
  }
};

exports.updateOrderItems = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    if (req.user.role !== 'admin' && order.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied to modify this order.' });
    }

    if (order.status !== 'Preparing') {
      return res.status(400).json({ message: `Cannot modify items once order is ${order.status}.` });
    }

    const mappedItems = req.body.items.map((i) => ({
      menuItemId: i.menuItem || i.menuItemId,
      quantity: i.quantity
    }));

    const pricing = await buildVerifiedOrderPayload(
      mappedItems,
      order.orderType,
      order.deliveryAddress
    );

    order.items = pricing.items;
    order.subtotal = pricing.subtotal;
    order.deliveryFee = pricing.deliveryFee;
    order.total = pricing.total;

    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Preparing', 'Ready', 'Delivered', 'Cancelled'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });

    const isOwner = order.user.toString() === req.user.id;
    if (req.user.role !== 'admin') {
      if (!isOwner || status !== 'Cancelled' || order.status !== 'Preparing') {
        return res.status(403).json({ message: 'Not authorized for this status change.' });
      }
    }

    order.status = status;
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: 'Failed to update order status.' });
  }
};