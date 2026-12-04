require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');

const SAMPLE_MENU = [
    {
        name: 'Chicken Alfredo',
        category: 'Mains',
        description: 'Creamy parmesan fettuccine tossed with grilled chicken breast.',
        ingredients: ['Fettuccine', 'Chicken Breast', 'Cream', 'Parmesan', 'Garlic'],
        price: 18.99,
        dietary: [],
        isAvailable: true
    },
    {
        name: 'Margherita Pizza',
        category: 'Mains',
        description: 'Wood-fired crust with San Marzano tomato sauce, fresh mozzarella, and basil.',
        ingredients: ['Pizza Dough', 'Tomato Sauce', 'Mozzarella', 'Basil'],
        price: 15.99,
        dietary: ['Vegetarian'],
        isAvailable: true
    },
    {
        name: 'Garden Salad',
        category: 'Starters',
        description: 'Crisp mixed greens, cherry tomatoes, cucumber, and house vinaigrette.',
        ingredients: ['Lettuce', 'Tomatoes', 'Cucumber', 'Olive Oil', 'Lemon'],
        price: 9.99,
        dietary: ['Vegetarian', 'Gluten-Free'],
        isAvailable: true
    },
    {
        name: 'Chocolate Lava Cake',
        category: 'Desserts',
        description: 'Warm dark chocolate cake with a molten center and vanilla scoop.',
        ingredients: ['Dark Chocolate', 'Butter', 'Eggs', 'Sugar', 'Vanilla'],
        price: 8.99,
        dietary: ['Vegetarian'],
        isAvailable: true
    }
];

async function runSeed() {
    await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_restaurant');

    const adminEmail = 'admin@restaurant.local';
    if (!(await User.findOne({ email: adminEmail }))) {
        await User.create({
            name: 'Restaurant Admin',
            email: adminEmail,
            password: 'Password123!',
            role: 'admin'
        });
    }

    const customerEmail = 'customer@restaurant.local';
    if (!(await User.findOne({ email: customerEmail }))) {
        await User.create({
            name: 'Sample Customer',
            email: customerEmail,
            password: 'Password123!',
            role: 'customer'
        });
    }

    for (const dish of SAMPLE_MENU) {
        await MenuItem.updateOne({ name: dish.name }, { $setOnInsert: dish }, { upsert: true });
    }

    console.log('Seed completed (Admin: admin@restaurant.local / Customer: customer@restaurant.local)');
    await mongoose.disconnect();
}

runSeed().catch((err) => {
    console.error(err);
    process.exit(1);
});