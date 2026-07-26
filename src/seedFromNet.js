"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const action_model_1 = __importDefault(require("./models/action.model"));
const role_model_1 = __importDefault(require("./models/role.model"));
const user_model_1 = __importDefault(require("./models/user.model"));
const brand_model_1 = __importDefault(require("./models/brand.model"));
const category_model_1 = __importDefault(require("./models/category.model"));
const color_model_1 = __importDefault(require("./models/color.model"));
const size_model_1 = __importDefault(require("./models/size.model"));
const product_model_1 = __importDefault(require("./models/product.model"));
const productVariant_model_1 = __importDefault(require("./models/productVariant.model"));
const cart_model_1 = __importDefault(require("./models/cart.model"));
const coupon_model_1 = __importDefault(require("./models/coupon.model"));
const order_model_1 = __importDefault(require("./models/order.model"));
const payment_model_1 = __importDefault(require("./models/payment.model"));
const review_model_1 = __importDefault(require("./models/review.model"));
const sale_model_1 = __importDefault(require("./models/sale.model"));
const shippingAddress_model_1 = __importDefault(require("./models/shippingAddress.model"));
dotenv_1.default.config();
const seedDatabase = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1';
        console.log('Connecting to database...');
        await mongoose_1.default.connect(mongoUri);
        console.log('Connected!');
        console.log('Clearing existing data...');
        await Promise.all([
            action_model_1.default.deleteMany({}), role_model_1.default.deleteMany({}), user_model_1.default.deleteMany({}),
            brand_model_1.default.deleteMany({}), category_model_1.default.deleteMany({}), color_model_1.default.deleteMany({}),
            size_model_1.default.deleteMany({}), product_model_1.default.deleteMany({}), productVariant_model_1.default.deleteMany({}),
            cart_model_1.default.deleteMany({}), coupon_model_1.default.deleteMany({}), order_model_1.default.deleteMany({}),
            payment_model_1.default.deleteMany({}), review_model_1.default.deleteMany({}), sale_model_1.default.deleteMany({}),
            shippingAddress_model_1.default.deleteMany({})
        ]);
        console.log('Fetching products from FakeStoreAPI...');
        const response = await fetch('https://fakestoreapi.com/products');
        const fakeProducts = await response.json();
        console.log('Creating base attributes (Roles, Users, Brands, Colors, Sizes)...');
        // Roles & Users
        const createProductAction = await action_model_1.default.create({ actionName: 'CREATE_PRODUCT', actionDescription: 'Can create a product' });
        const viewProductAction = await action_model_1.default.create({ actionName: 'VIEW_PRODUCT', actionDescription: 'Can view products' });
        const adminRole = await role_model_1.default.create({ roleName: 'Admin', roleAction: [createProductAction._id, viewProductAction._id] });
        const customerRole = await role_model_1.default.create({ roleName: 'Customer', roleAction: [viewProductAction._id] });
        const hashedPassword = await bcryptjs_1.default.hash('password123', 10);
        await user_model_1.default.create({ userName: 'Admin User', userEmail: 'admin@test.com', userPassword: hashedPassword, userRole: adminRole._id });
        await user_model_1.default.create({ userName: 'John Doe', userEmail: 'john@test.com', userPassword: hashedPassword, userRole: customerRole._id });
        // Brands, Colors, Sizes
        const fakeStoreBrand = await brand_model_1.default.create({ brandName: 'FakeStore Brand', brandDescription: 'Products from fakestoreapi.com' });
        const defaultColor = await color_model_1.default.create({ productColorName: 'Default', hexCode: '#000000' });
        const defaultSize = await size_model_1.default.create({ sizeName: 'Standard', displayOrder: 1 });
        console.log('Processing Categories and Products...');
        const categoryMap = new Map();
        for (const fp of fakeProducts) {
            // Process Category
            if (!categoryMap.has(fp.category)) {
                const newCat = await category_model_1.default.create({
                    categoryName: fp.category,
                    categoryImage: 'default_cat.png'
                });
                categoryMap.set(fp.category, newCat._id);
            }
            // Create Product
            const imageUrl = `https://picsum.photos/seed/${fp.id}/400/400`;
            const newProduct = await product_model_1.default.create({
                productName: fp.title,
                productImages: [{ url: imageUrl, colorId: defaultColor._id, isPrimary: true }],
                categoryId: categoryMap.get(fp.category),
                brandId: fakeStoreBrand._id,
                productDescription: fp.description,
                averageRatings: fp.rating?.rate || 0,
                ratingCount: fp.rating?.count || 0
            });
            // Create ProductVariant
            await productVariant_model_1.default.create({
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
    }
    catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};
seedDatabase();
//# sourceMappingURL=seedFromNet.js.map