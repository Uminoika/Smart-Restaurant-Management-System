const User = require('../models/User');

// GET /api/users (Admin only)
exports.getAllUsers = async (_req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: 'Failed to retrieve users.' });
    }
};

// POST /api/users (Admin only: create customer or admin account)
exports.createUser = async (req, res) => {
    try {
        const { name, email, password, phone = '', address = '', role = 'customer' } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required.' });
        }
        if (!['customer', 'admin'].includes(role)) {
            return res.status(400).json({ message: 'Role must be customer or admin.' });
        }

        const exists = await User.findOne({ email: email.toLowerCase().trim() });
        if (exists) {
            return res.status(409).json({ message: 'Email already in use.' });
        }

        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password,
            phone: phone.trim(),
            address: address.trim(),
            role
        });

        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// GET /api/users/:id (Self or Admin)
exports.getUserById = async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
            return res.status(403).json({ message: 'Access denied.' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found.' });

        res.json(user);
    } catch (err) {
        res.status(400).json({ message: 'Invalid user ID.' });
    }
};

// PUT /api/users/:id (Self or Admin; only Admin can change role)
exports.updateUser = async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
            return res.status(403).json({ message: 'Access denied.' });
        }

        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: 'User not found.' });

        if (req.body.name !== undefined) user.name = req.body.name.trim();
        if (req.body.phone !== undefined) user.phone = req.body.phone.trim();
        if (req.body.address !== undefined) user.address = req.body.address.trim();

        if (req.body.email !== undefined) {
            const normalized = req.body.email.toLowerCase().trim();
            const taken = await User.findOne({ email: normalized, _id: { $ne: user._id } });
            if (taken) return res.status(409).json({ message: 'Email already in use.' });
            user.email = normalized;
        }

        if (req.body.password) {
            if (req.body.password.length < 6) {
                return res.status(400).json({ message: 'Password must be at least 6 characters.' });
            }
            user.password = req.body.password;
        }

        if (req.body.role !== undefined) {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ message: 'Only admins can change user roles.' });
            }
            if (!['customer', 'admin'].includes(req.body.role)) {
                return res.status(400).json({ message: 'Invalid role.' });
            }
            user.role = req.body.role;
        }

        await user.save();

        if (req.user.id === user._id.toString() && req.session?.user) {
            req.session.user.name = user.name;
            req.session.user.email = user.email;
            req.session.user.role = user.role;
        }

        res.json(user);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// DELETE /api/users/:id (Self or Admin)
exports.deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
            return res.status(403).json({ message: 'Access denied.' });
        }

        const deleted = await User.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'User not found.' });

        if (req.user.id === req.params.id && req.session) {
            req.session.destroy(() => { });
        }

        res.json({ message: 'User account deleted.' });
    } catch (err) {
        res.status(400).json({ message: 'Invalid user ID.' });
    }
};