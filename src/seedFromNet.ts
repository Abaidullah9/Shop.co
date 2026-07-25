import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

import Action from './models/action.model';
import Role from './models/role.model';
import User from './models/user.model';
import Brand from './models/brand.model';
import Category from './models/category.model';
import Color from './models/color.model';
import Size from './models/size.model';
import Product from './models/product.model';
import ProductVariant from './models/productVariant.model';
import Cart from './models/cart.model';
import Coupon from './models/coupon.model';
import Order from './models/order.model';
import Payment from './models/payment.model';
import Review from './models/review.model';
import Sale from './models/sale.model';
import ShippingAddress from './models/shippingAddress.model';

dotenv.config();

const seedDatabase = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1';
        console.log('Connecting to database...');
        await mongoose.connect(mongoUri);
        console.log('Connected!');

        console.log('Clearing existing data...');
        await Promise.all([
            Action.deleteMany({}), Role.deleteMany({}), User.deleteMany({}),
            Brand.deleteMany({}), Category.deleteMany({}), Color.deleteMany({}),
            Size.deleteMany({}), Product.deleteMany({}), ProductVariant.deleteMany({}),
            Cart.deleteMany({}), Coupon.deleteMany({}), Order.deleteMany({}),
            Payment.deleteMany({}), Review.deleteMany({}), Sale.deleteMany({}),
            ShippingAddress.deleteMany({})
        ]);

        console.log('Fetching products from FakeStoreAPI...');
        const response = await fetch('https://fakestoreapi.com/products');
        const fakeProducts = await response.json();

        console.log('Creating base attributes (Roles, Users, Brands, Colors, Sizes)...');
        // Roles & Users
        const createProductAction = await Action.create({ actionName: 'CREATE_PRODUCT', actionDescription: 'Can create a product' });
        const viewProductAction = await Action.create({ actionName: 'VIEW_PRODUCT', actionDescription: 'Can view products' });
        
        const adminRole = await Role.create({ roleName: 'Admin', roleAction: [createProductAction._id, viewProductAction._id] });
        const customerRole = await Role.create({ roleName: 'Customer', roleAction: [viewProductAction._id] });
        
        const hashedPassword = await bcrypt.hash('password123', 10);
        await User.create({ userName: 'Admin User', userEmail: 'admin@test.com', userPassword: hashedPassword, userRole: adminRole._id });
        await User.create({ userName: 'John Doe', userEmail: 'john@test.com', userPassword: hashedPassword, userRole: customerRole._id });

        // Brands, Colors, Sizes
        const fakeStoreBrand = await Brand.create({ brandName: 'FakeStore Brand', brandDescription: 'Products from fakestoreapi.com' });
        const defaultColor = await Color.create({ productColorName: 'Default', hexCode: '#000000' });
        const defaultSize = await Size.create({ sizeName: 'Standard', displayOrder: 1 });

        console.log('Processing Categories and Products...');
        const categoryMap = new Map();

        for (const fp of fakeProducts) {
            // Process Category
            if (!categoryMap.has(fp.category)) {
                const newCat = await Category.create({
                    categoryName: fp.category,
                    categoryImage: 'default_cat.png'
                });
                categoryMap.set(fp.category, newCat._id);
            }

            // Create Product
            const imageUrl = `https://picsum.photos/seed/${fp.id}/400/400`;
            const newProduct = await Product.create({
                productName: fp.title,
                productImages: [{ url: imageUrl, colorId: defaultColor._id, isPrimary: true }],
                categoryId: categoryMap.get(fp.category),
                brandId: fakeStoreBrand._id,
                productDescription: fp.description,
                averageRatings: fp.rating?.rate || 0,
                ratingCount: fp.rating?.count || 0
            });

            // Create ProductVariant
            await ProductVariant.create({
                productId: newProduct._id,
                colorId: defaultColor._id,
                sizeId: defaultSize._id,
                sku: `FS-${fp.id}`,
                variantPrice: fp.price,
                stockQuantity: 100
            });
        }

        console.log(`Database seeded successfully with ${fakeProducts.length} real products from the net!`);
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();
