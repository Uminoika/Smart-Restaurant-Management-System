const User = require('../models/User');

// POST /api/auth/register
exports.register = async (req, res) => {
    try {
        const { name, email, password, phone = '', address = '' } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required.' });
        }

        const existing = await User.findOne({ email: email.toLowerCase().trim() });
        if (existing) {
            return res.status(409).json({ message: 'An account with that email already exists.' });
        }

        // Always default public signups to 'customer'
        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password,
            phone: phone.trim(),
            address: address.trim(),
            role: 'customer'
        });

        req.session.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };

        res.status(201).json({ user });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// POST /api/auth/login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        req.session.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };

        res.json({ user });
    } catch (err) {
        res.status(500).json({ message: 'Login failed.' });
    }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
    if (!req.session) {
        return res.json({ message: 'Logged out.' });
    }

    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ message: 'Failed to end session.' });
        }
        res.clearCookie('connect.sid');
        res.json({ message: 'Logged out successfully.' });
    });
};

// GET /api/auth/me
exports.getCurrentSession = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User account not found.' });
        }
        res.json({ user });
    } catch (err) {
        res.status(500).json({ message: 'Failed to load session user.' });
    }
};