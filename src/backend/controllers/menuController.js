const MenuItem = require('../models/MenuItem');

// GET /api/menu
exports.getMenuItems = async (req, res) => {
    try {
        const query = {};
        if (req.query.availableOnly === 'true') {
            query.isAvailable = true;
        }
        if (req.query.category && req.query.category !== 'All') {
            query.category = req.query.category;
        }

        const items = await MenuItem.find(query).sort({ createdAt: -1 });
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: 'Failed to load menu items.' });
    }
};

// GET /api/menu/:id
exports.getMenuItemById = async (req, res) => {
    try {
        const item = await MenuItem.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Menu item not found.' });
        res.json(item);
    } catch (err) {
        res.status(400).json({ message: 'Invalid menu item ID.' });
    }
};

// POST /api/menu (Admin only)
exports.createMenuItem = async (req, res) => {
    try {
        const { name, category, description, ingredients = [], price, dietary = [], isAvailable = true } =
            req.body;

        if (!name || !category || !description || price === undefined) {
            return res
                .status(400)
                .json({ message: 'Name, category, description, and price are required.' });
        }

        const numericPrice = Number(price);
        if (Number.isNaN(numericPrice) || numericPrice <= 0) {
            return res.status(400).json({ message: 'Price must be a positive number.' });
        }

        const item = await MenuItem.create({
            name: name.trim(),
            category,
            description: description.trim(),
            ingredients: Array.isArray(ingredients) ? ingredients : [],
            price: numericPrice,
            dietary: Array.isArray(dietary) ? dietary : [],
            isAvailable: Boolean(isAvailable)
        });

        res.status(201).json(item);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// PUT /api/menu/:id (Admin only)
exports.updateMenuItem = async (req, res) => {
    try {
        const item = await MenuItem.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Menu item not found.' });

        if (req.body.name !== undefined) item.name = req.body.name.trim();
        if (req.body.category !== undefined) item.category = req.body.category;
        if (req.body.description !== undefined) item.description = req.body.description.trim();
        if (req.body.ingredients !== undefined && Array.isArray(req.body.ingredients)) {
            item.ingredients = req.body.ingredients;
        }
        if (req.body.dietary !== undefined && Array.isArray(req.body.dietary)) {
            item.dietary = req.body.dietary;
        }
        if (req.body.isAvailable !== undefined) {
            item.isAvailable = Boolean(req.body.isAvailable);
        }
        if (req.body.price !== undefined) {
            const numericPrice = Number(req.body.price);
            if (Number.isNaN(numericPrice) || numericPrice <= 0) {
                return res.status(400).json({ message: 'Price must be a positive number.' });
            }
            item.price = numericPrice;
        }

        await item.save();
        res.json(item);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// DELETE /api/menu/:id (Admin only)
exports.deleteMenuItem = async (req, res) => {
    try {
        const deleted = await MenuItem.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'Menu item not found.' });
        res.json({ message: 'Menu item deleted.' });
    } catch (err) {
        res.status(400).json({ message: 'Invalid menu item ID.' });
    }
};