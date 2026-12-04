const User = require('../models/User');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Reservation = require('../models/Reservation');

// GET /api/admin/overview
exports.getOverview = async (_req, res) => {
    try {
        const [usersCount, menuCount, availableMenuCount, orders, reservations] = await Promise.all([
            User.countDocuments(),
            MenuItem.countDocuments(),
            MenuItem.countDocuments({ isAvailable: true }),
            Order.find().sort({ createdAt: -1 }),
            Reservation.find().sort({ createdAt: -1 })
        ]);

        const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
        const totalRevenue = Number(
            nonCancelledOrders.reduce((sum, o) => sum + (o.total || 0), 0).toFixed(2)
        );

        const orderStatusCounts = orders.reduce((acc, o) => {
            acc[o.status] = (acc[o.status] || 0) + 1;
            return acc;
        }, {});

        const reservationStatusCounts = reservations.reduce((acc, r) => {
            acc[r.status] = (acc[r.status] || 0) + 1;
            return acc;
        }, {});

        // Tally item quantities across non-cancelled orders
        const itemFrequency = {};
        for (const order of nonCancelledOrders) {
            for (const item of order.items || []) {
                const key = item.nameSnapshot;
                itemFrequency[key] = (itemFrequency[key] || 0) + (item.quantity || 0);
            }
        }

        const popularItems = Object.entries(itemFrequency)
            .map(([name, quantitySold]) => ({ name, quantitySold }))
            .sort((a, b) => b.quantitySold - a.quantitySold)
            .slice(0, 5);

        res.json({
            summary: {
                usersCount,
                menuCount,
                availableMenuCount,
                ordersCount: orders.length,
                reservationsCount: reservations.length,
                totalRevenue
            },
            orderStatusCounts,
            reservationStatusCounts,
            popularItems,
            recentOrders: orders.slice(0, 10),
            recentReservations: reservations.slice(0, 10)
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to load admin dashboard overview.' });
    }
};