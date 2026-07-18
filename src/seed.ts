import mongoose from 'mongoose';
import dotenv from 'dotenv';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// Import all models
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

// Import Enums
import { 
    DiscountType, 
    ApplyOnType, 
    PaymentStatus, 
    OrderPaymentStatus, 
    OrderStatus, 
    CouponType 
} from './utils/helper/constants/enum';

dotenv.config();

const seedDatabase = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1';
        console.log('Connecting to database...');
        await mongoose.connect(mongoUri);
        console.log('Connected!');

        console.log('Clearing existing data...');
        await Action.deleteMany({});
        await Role.deleteMany({});
        await User.deleteMany({});
        await Brand.deleteMany({});
        await Category.deleteMany({});
        await Color.deleteMany({});
        await Size.deleteMany({});
        await Product.deleteMany({});
        await ProductVariant.deleteMany({});
        await Cart.deleteMany({});
        await Coupon.deleteMany({});
        await Order.deleteMany({});
        await Payment.deleteMany({});
        await Review.deleteMany({});
        await Sale.deleteMany({});
        await ShippingAddress.deleteMany({});

        console.log('Inserting Actions...');
        const createProductAction = await Action.create({ actionName: 'CREATE_PRODUCT', actionDescription: 'Can create a product' });
        const viewProductAction = await Action.create({ actionName: 'VIEW_PRODUCT', actionDescription: 'Can view products' });

        console.log('Inserting Roles...');
        const adminRole = await Role.create({
            roleName: 'Admin',
            roleAction: [createProductAction._id, viewProductAction._id]
        });
        const customerRole = await Role.create({
            roleName: 'Customer',
            roleAction: [viewProductAction._id]
        });

        console.log('Inserting Users...');
        const hashedPassword = await bcrypt.hash('password123', 10);
        const adminUser = await User.create({
            userName: 'Admin User',
            userEmail: 'admin@test.com',
            userPassword: hashedPassword,
            userRole: adminRole._id
        });
        const regularUser = await User.create({
            userName: 'John Doe',
            userEmail: 'john@test.com',
            userPassword: hashedPassword,
            userRole: customerRole._id
        });

        console.log('Inserting Shipping Address...');
        const shippingAddress = await ShippingAddress.create({
            userId: regularUser._id,
            phone: '+1234567890',
            street: '123 Main St',
            city: 'New York',
            state: 'NY',
            country: 'USA',
            zipcode: '10001',
            isDefault: true
        });

        console.log('Inserting Categories, Brands, Colors, Sizes...');
        const electronicsCategory = await Category.create({
            categoryName: 'Electronics',
            categoryImage: 'electronics.png'
        });
        
        const localBrand = await Brand.create({
            brandName: 'Local Electronics Co.',
            brandDescription: 'Best local electronics'
        });
        
        const redColor = await Color.create({ productColorName: 'Red', hexCode: '#FF0000' });
        const blueColor = await Color.create({ productColorName: 'Blue', hexCode: '#0000FF' });
        
        const sizeSmall = await Size.create({ sizeName: 'Small', displayOrder: 1 });
        const sizeLarge = await Size.create({ sizeName: 'Large', displayOrder: 2 });

        console.log('Inserting Products & Variants...');
        const phoneProduct = await Product.create({
            productName: 'Smartphone X',
            productImages: [{ url: 'phone.jpg', colorId: redColor._id, isPrimary: true }],
            categoryId: electronicsCategory._id,
            brandId: localBrand._id,
            productDescription: 'A really cool phone.',
            averageRatings: 4.5,
            ratingCount: 1
        });

        const phoneVariantRed = await ProductVariant.create({
            productId: phoneProduct._id,
            colorId: redColor._id,
            sizeId: sizeSmall._id,
            sku: 'PHONE-RED-SM',
            variantPrice: 499,
            stockQuantity: 10
        });

        console.log('Inserting Reviews...');
        await Review.create({
            userId: regularUser._id,
            productId: phoneProduct._id,
            
            rating: 5,
            reviewDetail: 'Amazing phone!'
        });

        console.log('Inserting Coupons & Sales...');
        const summerCoupon = await Coupon.create({
            couponCode: 'SUMMER20',
            discount: 20,
            couponType: CouponType.PERCENTAGE,
            startDate: new Date(),
            expiryDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
            usageLimit: 100,
            usedCount: 1
        });

        await Sale.create({
            saleName: 'Black Friday Sale',
            discountType: DiscountType.FIXED,
            discountValue: 50,
            applyOn: ApplyOnType.PRODUCT,
            productIds: [phoneProduct._id],
            brandIds: [localBrand._id],
            startDate: new Date(),
            endDate: new Date(new Date().setMonth(new Date().getMonth() + 1))
        });

        console.log('Inserting Carts...');
        const cart = await Cart.create({
            userId: regularUser._id,
            uuid: crypto.randomUUID(),
            products: [{
                productId: phoneProduct._id,
                productVariantStockId: phoneVariantRed._id,
                productName: phoneProduct.productName,
                productImage: 'phone.jpg',
                colorName: 'Red',
                sizeName: 'Small',
                variantPrice: phoneVariantRed.variantPrice,
                quantityOrderedByUser: 1,
                subtotal: phoneVariantRed.variantPrice
            }]
        });

        console.log('Inserting Orders & Payments...');
        const order = await Order.create({
            userId: regularUser._id,
            products: [{
                productId: phoneProduct._id,
                productVariantStockId: phoneVariantRed._id,
                productName: phoneProduct.productName,
                productImage: 'phone.jpg',
                colorName: 'Red',
                sizeName: 'Small',
                originalPrice: phoneVariantRed.variantPrice,
                saleDiscount: 50, // from our sale
                variantPrice: phoneVariantRed.variantPrice - 50,
                quantityOrderedByUser: 1,
                subtotal: phoneVariantRed.variantPrice - 50
            }],
            shippingAddress: {
                userName: regularUser.userName,
                phone: shippingAddress.phone,
                street: shippingAddress.street,
                city: shippingAddress.city,
                state: shippingAddress.state,
                country: shippingAddress.country,
                zipcode: shippingAddress.zipcode
            },
            subtotal: 449,
            coupon: {
                couponId: summerCoupon._id,
                couponCode: summerCoupon.couponCode,
                couponDiscount: 89.8 // 20% off 449
            },
            tax: 25,
            shippingFee: 10,
            discountFromSales: 50,
            totalDiscount: 89.8 + 50, // coupon + sale
            total: 394.2, // 449 - 89.8 + 25 + 10
            paymentMethod: 'Credit Card',
            paymentStatus: OrderPaymentStatus.PAID,
            orderStatus: OrderStatus.PROCESSING
        });

        await Payment.create({
            orderId: order._id,
            transactionId: 'TXN-1234567890',
            paymentGateway: 'Stripe',
            paymentMethod: 'Credit Card',
            paymentStatus: PaymentStatus.SUCCESS,
            currency: 'USD',
            paidAmount: order.total
        });

        console.log('Database seeded successfully with all models!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();
