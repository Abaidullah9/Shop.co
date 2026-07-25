import mongoose from 'mongoose';
import Role from './src/models/role.model';
import User from './src/models/user.model';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const seedRoles = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('Connected to DB');

    const roleName = 'Customer';
    let customerRole = await Role.findOne({ roleName });
    if (!customerRole) {
      customerRole = await Role.create({ roleName, roleAction: [] });
      console.log('Customer role created:', customerRole._id);
    } else {
      console.log('Customer role already exists:', customerRole._id);
    }

    const adminRoleName = 'Admin';
    let adminRole = await Role.findOne({ roleName: adminRoleName });
    if (!adminRole) {
      adminRole = await Role.create({ roleName: adminRoleName, roleAction: [] });
      console.log('Admin role created:', adminRole._id);
    } else {
      console.log('Admin role already exists:', adminRole._id);
    }

    const adminEmail = 'admin@test.com';
    let existingAdmin = await User.findOne({ userEmail: adminEmail });
    if (!existingAdmin) {
      existingAdmin = await User.findOne({ userName: 'Admin User' });
    }
    
    const hashedPassword = await bcrypt.hash('admin123', 10);
    if (!existingAdmin) {
      await User.create({
        userName: 'Admin User',
        userEmail: adminEmail,
        userPassword: hashedPassword,
        userRole: adminRole._id
      });
      console.log(`Admin user created: ${adminEmail} / admin123`);
    } else {
      existingAdmin.userPassword = hashedPassword;
      existingAdmin.userRole = adminRole._id;
      await existingAdmin.save();
      console.log(`Admin user updated: ${existingAdmin.userEmail} / admin123`);
    }

    mongoose.disconnect();
  } catch (error) {
    console.error('Error seeding roles:', error);
    process.exit(1);
  }
};

seedRoles();
