const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load environment variables
dotenv.config();

// Import models
const User = require('./models/User');
const Order = require('./models/Order');
const Customer = require('./models/Customer');
const Sale = require('./models/Sale');
const Supplier = require('./models/Supplier');
const Employee = require('./models/Employee');
const InventoryItem = require('./models/InventoryItem');
const MenuItem = require('./models/MenuItem');
const Expense = require('./models/Expense');
const ActivityLog = require('./models/ActivityLog');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Seed data
const seedData = async () => {
  try {
    console.log('Seeding data...');

    // Seed User
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
    });
    console.log('User seeded');

    // Seed Customer
    const customer = await Customer.create({
      name: 'John Doe',
      phone: '+1234567890',
      address: {
        street: '123 Main St',
        city: 'Anytown',
        zipCode: '12345',
      },
      createdBy: user._id,
    });
    console.log('Customer seeded');

    // Seed Supplier
    const supplier = await Supplier.create({
      name: 'Food Supplier Inc',
      contactPerson: 'Jane Smith',
      email: 'jane@supplier.com',
      phone: '+0987654321',
      address: {
        street: '456 Supply Rd',
        city: 'Supply City',
        zipCode: '67890',
      },
      categories: ['ingredients'],
      createdBy: user._id,
    });
    console.log('Supplier seeded');

    // Seed MenuItem
    const menuItem = await MenuItem.create({
      name: 'Burger',
      description: 'Delicious beef burger',
      category: 'main_course',
      price: 10.99,
      cost: 5.00,
      createdBy: user._id,
    });
    console.log('MenuItem seeded');

    // Seed InventoryItem
    const inventoryItem = await InventoryItem.create({
      name: 'Beef Patty',
      category: 'ingredients',
      unit: 'kg',
      currentStock: 50,
      minStockLevel: 10,
      unitCost: 8.00,
      supplier: supplier._id,
      createdBy: user._id,
    });
    console.log('InventoryItem seeded');

    // Seed Employee
    const employee = await Employee.create({
      user: user._id,
      name: 'Admin User',
      email: 'admin@example.com',
      phone: '+1234567890',
      position: 'Manager',
      department: 'Management',
      salary: 50000,
      createdBy: user._id,
    });
    console.log('Employee seeded');

    // Seed Order
    const order = await Order.create({
      customer: {
        name: 'John Doe',
        phone: '+1234567890',
      },
      type: 'dine_in',
      status: 'completed',
      items: [
        {
          menuItem: menuItem._id,
          quantity: 1,
          price: 10.99,
        },
      ],
      subtotal: 10.99,
      tax: 1.10,
      total: 12.09,
      payment: {
        method: 'cash',
        status: 'paid',
        amount: 12.09,
      },
      createdBy: user._id,
    });
    console.log('Order seeded');

    // Seed Sale
    const sale = await Sale.create({
      orderId: order._id,
      orderNumber: order.orderNumber,
      customer: customer._id,
      type: 'dine_in',
      paymentMethod: 'cash',
      items: [
        {
          menuItem: menuItem._id,
          name: 'Burger',
          category: 'main_course',
          quantity: 1,
          unitPrice: 10.99,
          totalPrice: 10.99,
        },
      ],
      subtotal: 10.99,
      tax: 1.10,
      total: 12.09,
      createdBy: user._id,
    });
    console.log('Sale seeded');

    // Seed Expense
    const expense = await Expense.create({
      description: 'Electricity bill',
      category: 'utilities',
      amount: 150.00,
      date: new Date(),
      paymentMethod: 'bank_transfer',
      createdBy: user._id,
    });
    console.log('Expense seeded');

    // Seed ActivityLog
    const activityLog = await ActivityLog.create({
      user: user._id,
      action: 'login',
      resource: 'user',
      resourceId: user._id,
      description: 'Admin logged in',
      severity: 'low',
    });
    console.log('ActivityLog seeded');

    console.log('All data seeded successfully!');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Run seeder
const runSeeder = async () => {
  await connectDB();
  await seedData();
};

runSeeder();
