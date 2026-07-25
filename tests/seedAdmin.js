require('dotenv/config');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function seedAdmin() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce');
    const Role = require('../src/models/role.model.ts').default;
    const User = require('../src/models/user.model.ts').default;

    let adminRole = await Role.findOne({ roleName: 'ADMIN' });
    if (!adminRole) {
        adminRole = await Role.create({ roleName: 'ADMIN', roleDescription: 'Administrator' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    let admin = await User.findOne({ userEmail: 'admin@test.com' });
    if (!admin) {
        await User.create({
            userName: 'Seed Admin',
            userEmail: 'admin@test.com',
            userPassword: hashedPassword,
            userRole: adminRole._id
        });
        console.log('Admin seeded.');
    } else {
        admin.userPassword = hashedPassword;
        admin.userRole = adminRole._id;
        await admin.save();
        console.log('Admin updated.');
    }
    
    // Also create USER role for registration
    let userRole = await Role.findOne({ roleName: 'USER' });
    if (!userRole) {
        await Role.create({ roleName: 'USER', roleDescription: 'User' });
    }

    mongoose.disconnect();
}
seedAdmin().catch(console.error);
