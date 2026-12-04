const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');

// POST /api/ai/ask
exports.askAssistant = async (req, res) => {
    try {
        const rawPrompt = typeof req.body.message === 'string' ? req.body.message.trim() : '';
        if (!rawPrompt) {
            return res.status(400).json({ message: 'Please provide a question for the AI assistant.' });
        }

        const q = rawPrompt.toLowerCase();
        const availableItems = await MenuItem.find({ isAvailable: true });

        //Order history check (uses authenticated user's most recent order if present)
        if (q.includes('last time') || q.includes('previous order') || q.includes('my order') || q.includes('history')) {
            const latestOrder = await Order.findOne({ user: req.user.id }).sort({ createdAt: -1 });
            if (latestOrder && latestOrder.items.length > 0) {
                const summary = latestOrder.items
                    .map((i) => `${i.nameSnapshot} (x${i.quantity})`)
                    .join(', ');
                return res.json({
                    reply: `Your most recent order (${latestOrder.status}) included: ${summary} for $${latestOrder.total.toFixed(2)}.`
                });
            }
            return res.json({
                reply: 'You do not have any past orders on file yet. Once you place an order, I can look it up for you.'
            });
        }

        //Dietary filtering: Vegetarian
        if (q.includes('vegetarian') || /\bveg\b/.test(q)) {
            const vegItems = availableItems.filter((item) =>
                item.dietary.some((d) => d.toLowerCase().includes('vegetarian'))
            );
            if (vegItems.length > 0) {
                const list = vegItems.map((i) => `${i.name} ($${i.price.toFixed(2)})`).join(', ');
                return res.json({ reply: `Our vegetarian options include: ${list}.` });
            }
        }

        //Dietary filtering: Gluten-Free
        if (q.includes('gluten')) {
            const gfItems = availableItems.filter((item) =>
                item.dietary.some((d) => d.toLowerCase().includes('gluten'))
            );
            if (gfItems.length > 0) {
                const list = gfItems.map((i) => `${i.name} ($${i.price.toFixed(2)})`).join(', ');
                return res.json({ reply: `Yes, we have gluten-free options such as: ${list}.` });
            }
        }

        //Desserts
        if (q.includes('dessert') || q.includes('sweet')) {
            const desserts = availableItems.filter((item) => item.category === 'Desserts');
            if (desserts.length > 0) {
                const list = desserts.map((i) => `${i.name} ($${i.price.toFixed(2)})`).join(', ');
                return res.json({ reply: `Available desserts: ${list}.` });
            }
        }

        //Specials & Recommendations
        if (q.includes('special') || q.includes('today') || q.includes('recommend') || q.includes('popular')) {
            const mains = availableItems.filter((item) => item.category === 'Mains');
            const featured = mains[0] || availableItems[0];
            if (featured) {
                return res.json({
                    reply: `Today's featured recommendation is ${featured.name} for $${featured.price.toFixed(2)} — ${featured.description}`
                });
            }
        }

        //Fallback with current available menu count
        return res.json({
            reply: `I can help with ${availableItems.length} available menu items, dietary options (vegetarian or gluten-free), desserts, recommendations, or your recent order history.`
        });
    } catch (err) {
        res.status(500).json({ message: 'AI assistant encountered an error.' });
    }
};