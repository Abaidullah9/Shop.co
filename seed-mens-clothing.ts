/**
 * Men's Clothing Store Seed Script
 *
 * Cleans the database and inserts real men's clothing data
 * with actual Unsplash images.
 *
 * Run: npx tsx seed-mens-clothing.ts
 */

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import dotenv from "dotenv";

import Action from "./src/models/action.model";
import Role from "./src/models/role.model";
import User from "./src/models/user.model";
import Brand from "./src/models/brand.model";
import Category from "./src/models/category.model";
import Color from "./src/models/color.model";
import Size from "./src/models/size.model";
import Product from "./src/models/product.model";
import ProductVariant from "./src/models/productVariant.model";
import Cart from "./src/models/cart.model";
import Coupon from "./src/models/coupon.model";
import Order from "./src/models/order.model";
import Payment from "./src/models/payment.model";
import Review from "./src/models/review.model";
import Sale from "./src/models/sale.model";
import ShippingAddress from "./src/models/shippingAddress.model";

import {
  DiscountType,
  ApplyOnType,
  PaymentStatus,
  OrderPaymentStatus,
  OrderStatus,
  CouponType,
  DressStyle,
} from "./src/utils/helper/constants/enum";

dotenv.config();

// ── High-quality Unsplash URLs for men's clothing ──
const IMAGES = {
  // T-shirts
  tshirt1: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80",  // black t-shirt man
  tshirt2: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=600&q=80",  // white t-shirt
  tshirt3: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80",  // black t-shirt model
  tshirt4: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=600&q=80",  // red t-shirt
  tshirt5: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=600&q=80",  // white t-shirt front

  // Shirts
  shirt1: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80",  // formal shirt
  shirt2: "https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=600&q=80",  // checked shirt
  shirt3: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80",  // casual linen shirt
  shirt4: "https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?w=600&q=80",  // denim shirt

  // Jeans
  jeans1: "https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=600&q=80",  // slim jeans
  jeans2: "https://images.unsplash.com/photo-1604176354204-9268737828e4?w=600&q=80",  // light wash jeans
  jeans3: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80",  // blue jeans front

  // Shorts
  shorts1: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=600&q=80",  // casual shorts
  shorts2: "https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=600&q=80",  // chino shorts

  // Hoodie
  hoodie1: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80",  // gray hoodie
  hoodie2: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80",  // black hoodie
  hoodie3: "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=600&q=80",  // pullover hoodie

  // Jackets
  jacket1: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80",  // bomber jacket
  jacket2: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80",  // leather jacket
  jacket3: "https://images.unsplash.com/photo-1544923246-77307dd270b9?w=600&q=80",  // denim jacket

  // Polos
  polo1: "https://images.unsplash.com/photo-1598713125242-5b813ab479e0?w=600&q=80",  // polo shirt
  polo2: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=600&q=80",  // striped polo

  // Accessories
  cap: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600&q=80",
  sneakers: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80",
};

// ── Product definitions ──
interface ProductDef {
  name: string;
  description: string;
  category: string;
  brand: string;
  image: string;
  price: number;
  originalPrice?: number;
  ratings: number;
  isNewArrival: boolean;
  style?: DressStyle[];
  totalSold: number;
}

const PRODUCTS: ProductDef[] = [
  {
    name: "Classic Fit Oxford Shirt",
    description: "Timeless Oxford cotton shirt perfect for smart-casual occasions. Features a button-down collar and chest pocket. Made from breathable 100% cotton.",
    category: "Shirts",
    brand: "Ralph Lauren",
    image: IMAGES.shirt1,
    price: 89.99,
    originalPrice: 120,
    ratings: 4.5,
    isNewArrival: false,
    style: [DressStyle.FORMAL],
    totalSold: 342,
  },
  {
    name: "Slim Fit Stretch Chino Shorts",
    description: "Lightweight stretch cotton chino shorts with an adjustable waistband. Perfect for summer days. Features side pockets and a clean modern fit.",
    category: "Shorts",
    brand: "Dockers",
    image: IMAGES.shorts1,
    price: 54.99,
    originalPrice: 68,
    ratings: 4.2,
    isNewArrival: true,
    totalSold: 189,
  },
  {
    name: "Essential Slub Crew Neck Tee",
    description: "A premium everyday essential tee made from slub cotton for a unique textured look. Ribbed crew neckline and reinforced shoulder seams.",
    category: "T-shirts",
    brand: "Nike",
    image: IMAGES.tshirt1,
    price: 34.99,
    originalPrice: 45,
    ratings: 4.7,
    isNewArrival: true,
    style: [DressStyle.CASUAL, DressStyle.GYM],
    totalSold: 891,
  },
  {
    name: "Slim Straight Raw Denim Jeans",
    description: "Classic five-pocket raw denim jeans in a slim straight cut. Made from Japanese selvedge denim that will fade beautifully over time.",
    category: "Jeans",
    brand: "Levi's",
    image: IMAGES.jeans1,
    price: 128.00,
    originalPrice: 165,
    ratings: 4.6,
    isNewArrival: false,
    style: [DressStyle.CASUAL],
    totalSold: 567,
  },
  {
    name: "Heavyweight French Terry Hoodie",
    description: "A heavyweight 400GSM fleece hoodie with a relaxed fit. Double-lined hood, ribbed cuffs and hem, kangaroo pocket. Pre-shrunk cotton.",
    category: "Hoodie",
    brand: "Champion",
    image: IMAGES.hoodie1,
    price: 79.99,
    ratings: 4.8,
    isNewArrival: true,
    style: [DressStyle.CASUAL, DressStyle.GYM],
    totalSold: 723,
  },
  {
    name: "Unstructured Linen Blazer",
    description: "An unlined, unstructured linen blazer that pairs perfectly with chinos or jeans. Notch lapel, patch pockets, and a relaxed drape.",
    category: "Jackets",
    brand: "Ralph Lauren",
    image: IMAGES.jacket1,
    price: 245.00,
    originalPrice: 325,
    ratings: 4.3,
    isNewArrival: false,
    style: [DressStyle.FORMAL, DressStyle.PARTY],
    totalSold: 156,
  },
  {
    name: "Performance Dri-FIT Polo",
    description: "Moisture-wicking performance polo with a two-button placket and ribbed collar. Stretch fabric allows full range of motion.",
    category: "Shirts",
    brand: "Nike",
    image: IMAGES.polo1,
    price: 64.99,
    originalPrice: 75,
    ratings: 4.4,
    isNewArrival: true,
    style: [DressStyle.CASUAL, DressStyle.GYM],
    totalSold: 445,
  },
  {
    name: "Relaxed Fit Carpenter Jeans",
    description: "Relaxed straight leg carpenter jeans with utility pockets. Durable 14oz denim with slight stretch for all-day comfort.",
    category: "Jeans",
    brand: "Levi's",
    image: IMAGES.jeans2,
    price: 98.00,
    ratings: 4.1,
    isNewArrival: false,
    style: [DressStyle.CASUAL],
    totalSold: 298,
  },
  {
    name: "Organic Cotton Graphic Tee",
    description: "A soft graphic tee made from 100% organic cotton. Features a vintage-inspired screen printed design. Pre-washed for added softness.",
    category: "T-shirts",
    brand: "Adidas",
    image: IMAGES.tshirt2,
    price: 39.99,
    ratings: 4.5,
    isNewArrival: true,
    style: [DressStyle.CASUAL],
    totalSold: 612,
  },
  {
    name: "Washed Chino Shorts",
    description: "Pre-washed cotton chino shorts with a mid-rise fit. Belt loops, slant pockets, and rear welt pockets. A summer wardrobe staple.",
    category: "Shorts",
    brand: "Dockers",
    image: IMAGES.shorts2,
    price: 48.00,
    originalPrice: 58,
    ratings: 4.0,
    isNewArrival: false,
    totalSold: 234,
  },
  {
    name: "Sherpa-Lined Denim Jacket",
    description: "A rugged denim trucker jacket with a plush sherpa-lined body and quilted sleeves. Button front closure with snap cuffs.",
    category: "Jackets",
    brand: "Levi's",
    image: IMAGES.jacket3,
    price: 168.00,
    ratings: 4.7,
    isNewArrival: true,
    style: [DressStyle.CASUAL],
    totalSold: 189,
  },
  {
    name: "Three-Button Blazer",
    description: "Classic navy blazer in a modern slim fit. Side vents, flap pockets, and a three-roll-two button stance. Fully canvassed front.",
    category: "Jackets",
    brand: "Ralph Lauren",
    image: IMAGES.jacket2,
    price: 395.00,
    originalPrice: 495,
    ratings: 4.6,
    isNewArrival: false,
    style: [DressStyle.FORMAL, DressStyle.PARTY],
    totalSold: 87,
  },
  {
    name: "Pullover Fleece Hoodie",
    description: "Midweight brushed fleece pullover with a crew neck and front pouch pocket. Ribbed cuffs and hem. A layering essential.",
    category: "Hoodie",
    brand: "Adidas",
    image: IMAGES.hoodie3,
    price: 59.99,
    originalPrice: 75,
    ratings: 4.3,
    isNewArrival: true,
    style: [DressStyle.CASUAL, DressStyle.GYM],
    totalSold: 389,
  },
  {
    name: "Light Blue Oxford Button-Down",
    description: "The essential button-down collar oxford shirt in light blue. Made from 100% cotton with a garment-washed finish for lived-in softness.",
    category: "Shirts",
    brand: "Ralph Lauren",
    image: IMAGES.shirt2,
    price: 94.99,
    ratings: 4.5,
    isNewArrival: false,
    style: [DressStyle.CASUAL, DressStyle.FORMAL],
    totalSold: 456,
  },
  {
    name: "Vintage Logo Sweatshirt",
    description: "A heavyweight fleece sweatshirt featuring a retro-inspired logo print. Drop shoulder silhouette with ribbed trim. Pre-shrunk cotton blend.",
    category: "T-shirts",
    brand: "Champion",
    image: IMAGES.tshirt5,
    price: 54.99,
    originalPrice: 65,
    ratings: 4.4,
    isNewArrival: false,
    style: [DressStyle.CASUAL],
    totalSold: 534,
  },
  {
    name: "Athletic Mesh Shorts",
    description: "Lightweight breathable mesh shorts with an elastic drawstring waist. Built-in brief liner for extra support. Quick-dry fabric.",
    category: "Shorts",
    brand: "Adidas",
    image: IMAGES.shorts1,
    price: 34.99,
    ratings: 4.1,
    isNewArrival: true,
    style: [DressStyle.GYM],
    totalSold: 678,
  },
  {
    name: "Modern Slim Tapered Jeans",
    description: "Slim through the thigh with a subtle taper below the knee. Stretch denim in a dark indigo wash. Five-pocket styling.",
    category: "Jeans",
    brand: "Nike",
    image: IMAGES.jeans3,
    price: 110.00,
    originalPrice: 130,
    ratings: 4.3,
    isNewArrival: true,
    style: [DressStyle.CASUAL],
    totalSold: 345,
  },
  {
    name: "Zip-Up Bomber Jacket",
    description: "A sleek bomber jacket with a full zip front and stand collar. Ribbed knit cuffs and hem. Satin lining for easy layering.",
    category: "Jackets",
    brand: "Puma",
    image: IMAGES.jacket1,
    price: 129.99,
    originalPrice: 175,
    ratings: 4.2,
    isNewArrival: false,
    style: [DressStyle.CASUAL, DressStyle.PARTY],
    totalSold: 267,
  },
  {
    name: "Terry Cloth Pullover Hoodie",
    description: "Lightweight cotton terry hoodie with an adjustable drawstring hood. Ribbed cuffs and hem. A warmer-weather alternative to fleece.",
    category: "Hoodie",
    brand: "Puma",
    image: IMAGES.hoodie2,
    price: 69.99,
    ratings: 4.0,
    isNewArrival: false,
    style: [DressStyle.CASUAL],
    totalSold: 312,
  },
  {
    name: "Linen-Blend Camp Shirt",
    description: "A relaxed camp-collar shirt in a linen-cotton blend. Short sleeves with a chest pocket. The perfect vacation button-down.",
    category: "Shirts",
    brand: "Dockers",
    image: IMAGES.shirt3,
    price: 74.99,
    ratings: 4.2,
    isNewArrival: true,
    style: [DressStyle.CASUAL, DressStyle.PARTY],
    totalSold: 178,
  },
];

// ── Colors ──
interface ColorDef {
  name: string;
  hex: string;
}
const COLORS: ColorDef[] = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Navy", hex: "#1B2838" },
  { name: "Charcoal", hex: "#36454F" },
  { name: "Olive", hex: "#556B2F" },
  { name: "Burgundy", hex: "#800020" },
  { name: "Light Blue", hex: "#ADD8E6" },
  { name: "Khaki", hex: "#C3B091" },
];

// ── Sizes (men's) ──
const SIZES_MEN = [
  { name: "XS", order: 1 },
  { name: "S", order: 2 },
  { name: "M", order: 3 },
  { name: "L", order: 4 },
  { name: "XL", order: 5 },
  { name: "XXL", order: 6 },
];

// ═══════════════════════════════════════════════════════════
//  MAIN SEED FUNCTION
// ═══════════════════════════════════════════════════════════

async function seed() {
  // This script wipes every collection. Refuse to run against production
  // unless explicitly confirmed.
  if (process.env.NODE_ENV === "production" && process.env.SEED_CONFIRM !== "YES") {
    throw new Error("Refusing to seed in production. Set SEED_CONFIRM=YES to override.");
  }
  const adminPassword = process.env.ADMIN_PASSWORD || crypto.randomBytes(12).toString("base64url");
  const customerPassword = process.env.CUSTOMER_PASSWORD || crypto.randomBytes(12).toString("base64url");
  if (process.env.NODE_ENV === "production" && (!process.env.ADMIN_PASSWORD || !process.env.CUSTOMER_PASSWORD)) {
    throw new Error("ADMIN_PASSWORD and CUSTOMER_PASSWORD env vars are required in production.");
  }
  const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/Ecommerce-1";
  console.log("🔗 Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("✅ Connected to MongoDB\n");

  // ── 1. Wipe everything ──
  console.log("🧹 Clearing existing data...");
  const clearOps = [
    Action.deleteMany({}),
    Role.deleteMany({}),
    User.deleteMany({}),
    Brand.deleteMany({}),
    Category.deleteMany({}),
    Color.deleteMany({}),
    Size.deleteMany({}),
    Product.deleteMany({}),
    ProductVariant.deleteMany({}),
    Cart.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    Review.deleteMany({}),
    Sale.deleteMany({}),
    ShippingAddress.deleteMany({}),
  ];
  await Promise.all(clearOps);
  console.log("✅ All collections cleared\n");

  // ── 2. Actions & Roles ──
  console.log("📋 Setting up roles...");
  const actionNames = [
    "CREATE_PRODUCT", "VIEW_PRODUCT", "MANAGE_USERS",
    "MANAGE_ORDERS", "MANAGE_COUPONS", "MANAGE_SALES",
  ];
  const actions = await Action.insertMany(
    actionNames.map((an) => ({
      actionName: an,
      actionDescription: `Can ${an.replace(/_/g, " ").toLowerCase()}`,
    }))
  );
  const allActionIds = actions.map((a) => a._id);

  const adminRole = await Role.create({
    roleName: "Admin",
    roleAction: allActionIds,
  });
  const customerRole = await Role.create({
    roleName: "Customer",
    roleAction: [actions.find((a) => a.actionName === "VIEW_PRODUCT")!._id],
  });
  console.log(`✅ Created roles: Admin, Customer\n`);

  // ── 3. Users ──
  console.log("👤 Creating users...");
  const pw = await bcrypt.hash(adminPassword, 12);
  const customerPw = await bcrypt.hash(customerPassword, 12);
  const adminUser = await User.create({
    userName: "Admin",
    userEmail: "admin@test.com",
    userPassword: pw,
    userRole: adminRole._id,
  });
  const customerUser = await User.create({
    userName: "John Smith",
    userEmail: "john@test.com",
    userPassword: customerPw,
    userRole: customerRole._id,
  });
  console.log(`✅ Admin: admin@test.com / ${adminPassword}`);
  console.log(`✅ Customer: john@test.com / ${customerPassword}\n`);

  // ── 4. Shipping Address ──
  const address = await ShippingAddress.create({
    userId: customerUser._id,
    phone: "+1 (212) 555-0198",
    street: "350 Fifth Avenue",
    city: "New York",
    state: "NY",
    country: "United States",
    zipcode: "10118",
    isDefault: true,
  });
  console.log(`✅ Shipping address created\n`);

  // ── 5. Categories ──
  console.log("📁 Creating categories...");
  const categoryData = [
    { name: "T-shirts", image: IMAGES.tshirt3 },
    { name: "Shirts", image: IMAGES.shirt1 },
    { name: "Jeans", image: IMAGES.jeans1 },
    { name: "Shorts", image: IMAGES.shorts1 },
    { name: "Hoodie", image: IMAGES.hoodie1 },
    { name: "Jackets", image: IMAGES.jacket1 },
  ];
  const catDocs = await Category.insertMany(
    categoryData.map((c) => ({
      categoryName: c.name,
      categoryImage: c.image,
      categoryDescription: `Men's ${c.name.toLowerCase()}`,
    }))
  );
  const catMap: Record<string, mongoose.Types.ObjectId> = Object.fromEntries(
    catDocs.map((d) => [d.categoryName!, d._id])
  );
  console.log(`✅ ${catDocs.length} categories\n`);

  // ── 6. Brands ──
  console.log("🏷️  Creating brands...");
  const brandData = [
    { name: "Nike", desc: "Just Do It. Premium athletic and casual wear." },
    { name: "Adidas", desc: "Impossible is Nothing. Sport-inspired lifestyle brand." },
    { name: "Levi's", desc: "The original denim brand since 1853." },
    { name: "Ralph Lauren", desc: "American luxury lifestyle brand." },
    { name: "Champion", desc: "Authentic athletic apparel since 1919." },
    { name: "Dockers", desc: "Modern khakis and casual essentials." },
    { name: "Puma", desc: "Forever Faster. Sport and casual footwear & apparel." },
  ];
  const brandDocs = await Brand.insertMany(
    brandData.map((b) => ({
      brandName: b.name,
      brandDescription: b.desc,
      brandImage: `https://placehold.co/200x80/e0e0e0/333333?text=${encodeURIComponent(b.name)}`,
    }))
  );
  const brandMap: Record<string, mongoose.Types.ObjectId> = Object.fromEntries(
    brandDocs.map((d) => [d.brandName!, d._id])
  );
  console.log(`✅ ${brandDocs.length} brands\n`);

  // ── 7. Colors ──
  console.log("🎨 Creating colors...");
  const colorDocs = await Color.insertMany(
    COLORS.map((c) => ({ productColorName: c.name, hexCode: c.hex }))
  );
  const colorMap: Record<string, mongoose.Types.ObjectId> = Object.fromEntries(
    colorDocs.map((d) => [d.productColorName!, d._id])
  );
  console.log(`✅ ${colorDocs.length} colors\n`);

  // ── 8. Sizes ──
  console.log("📏 Creating sizes...");
  const sizeDocs = await Size.insertMany(
    SIZES_MEN.map((s) => ({ sizeName: s.name, displayOrder: s.order }))
  );
  const sizeIds = sizeDocs.map((s) => s._id);
  console.log(`✅ ${sizeDocs.length} sizes\n`);

  // ── 9. Products + Variants ──
  console.log("👕 Creating products and variants...");
  const colorKeys = Object.keys(colorMap);
  const COLORS_PER_PRODUCT = 3;
  const SIZES_PER_PRODUCT = sizeIds.length;

  let totalVariants = 0;

  for (const prod of PRODUCTS) {
    // Pick colors for this product (deterministic by index)
    const startIdx = PRODUCTS.indexOf(prod) % colorKeys.length;
    const productColors: { name: string; id: mongoose.Types.ObjectId }[] = [];
    for (let i = 0; i < Math.min(COLORS_PER_PRODUCT, colorKeys.length); i++) {
      const key = colorKeys[(startIdx + i) % colorKeys.length]!;
      const colorId = colorMap[key];
      if (colorId) productColors.push({ name: key, id: colorId });
    }

    // Build product images — one per color, first color is primary
    const productImages = productColors.map((pc, idx) => ({
      url: prod.image,
      colorId: pc.id,
      isPrimary: idx === 0,
    }));

    const created = await Product.create({
      productName: prod.name,
      productImages,
      categoryId: catMap[prod.category]!,
      brandId: brandMap[prod.brand]!,
      productDescription: prod.description,
      averageRatings: prod.ratings,
      ratingCount: Math.floor(Math.random() * 200) + 10,
      isNewArrival: prod.isNewArrival,
      style: prod.style || [DressStyle.CASUAL],
      totalSold: prod.totalSold,
    });

    // Create variants for all color+size combos
    for (const pc of productColors) {
      for (const szId of sizeIds) {
        await ProductVariant.create({
          productId: created._id,
          colorId: pc.id,
          sizeId: szId,
          sku: `MEN-${prod.name.substring(0, 4).toUpperCase()}-${pc.name.substring(0, 3).toUpperCase()}-${Date.now()}-${totalVariants}`,
          variantPrice: prod.price,
          stockQuantity: Math.floor(Math.random() * 80) + 20,
        });
        totalVariants++;
      }
    }

    // Create a review for this product
    await Review.create({
      userId: customerUser._id,
      productId: created._id,
      rating: Math.min(5, Math.max(1, Math.round(prod.ratings + (Math.random() - 0.5)))),
      reviewDetail: getReviewText(prod.ratings),
    });

    console.log(`  ✓ ${prod.name} — $${prod.price} (${productColors.length} colors × ${SIZES_PER_PRODUCT} sizes)`);
  }

  console.log(`✅ ${PRODUCTS.length} products, ${totalVariants} variants created\n`);

  // ── 10. Coupons ──
  console.log("🎫 Creating coupons...");
  const coupons = await Coupon.insertMany([
    {
      couponCode: "WELCOME20",
      discount: 20,
      couponType: CouponType.PERCENTAGE,
      minAmount: 50,
      maxDiscount: 50,
      startDate: new Date(Date.now() - 86400000),
      expiryDate: new Date(Date.now() + 86400000 * 60),
      usageLimit: 500,
      usedCount: 0,
      usedBy: [],
    },
    {
      couponCode: "FLAT15",
      discount: 15,
      couponType: CouponType.FIXED,
      minAmount: 100,
      startDate: new Date(Date.now() - 86400000),
      expiryDate: new Date(Date.now() + 86400000 * 30),
      usageLimit: 200,
      usedCount: 0,
      usedBy: [],
    },
    {
      couponCode: "SUMMER25",
      discount: 25,
      couponType: CouponType.PERCENTAGE,
      minAmount: 75,
      maxDiscount: 60,
      startDate: new Date(Date.now() - 86400000),
      expiryDate: new Date(Date.now() + 86400000 * 45),
      usageLimit: 300,
      usedCount: 0,
      usedBy: [],
    },
  ]);
  console.log(`✅ ${coupons.length} coupons\n`);

  // ── 11. Sales ──
  console.log("🏷️  Creating sales...");
  const [firstProduct] = await Product.find().limit(1);
  const allProducts = await Product.find();
  const tshirtCat = await Category.findOne({ categoryName: "T-shirts" });
  const nikeBrand = await Brand.findOne({ brandName: "Nike" });

  await Sale.create({
    saleName: "T-Shirt Sale",
    saleDescription: "20% off all T-shirts",
    discountType: DiscountType.PERCENTAGE,
    discountValue: 20,
    applyOn: ApplyOnType.CATEGORY,
    categoryIds: [tshirtCat!._id],
    startDate: new Date(Date.now() - 86400000),
    endDate: new Date(Date.now() + 86400000 * 30),
    isActive: true,
  });

  await Sale.create({
    saleName: "Nike Apparel",
    saleDescription: "$10 off Nike products",
    discountType: DiscountType.FIXED,
    discountValue: 10,
    applyOn: ApplyOnType.BRAND,
    brandIds: [nikeBrand!._id],
    startDate: new Date(Date.now() - 86400000),
    endDate: new Date(Date.now() + 86400000 * 60),
    isActive: true,
  });

  await Sale.create({
    saleName: "New Arrivals",
    saleDescription: "15% off new arrivals",
    discountType: DiscountType.PERCENTAGE,
    discountValue: 15,
    applyOn: ApplyOnType.EVERYTHING,
    startDate: new Date(),
    endDate: new Date(Date.now() + 86400000 * 14),
    isActive: true,
  });
  console.log(`✅ 3 sales created\n`);

  // ── 12. Sample Cart ──
  console.log("🛒 Creating sample cart...");
  const sampleVariant = await ProductVariant.findOne({
    productId: firstProduct!._id,
  }).populate("colorId sizeId");
  if (sampleVariant) {
    const populatedColor = sampleVariant.colorId as any;
    const populatedSize = sampleVariant.sizeId as any;
    const sampleProduct = allProducts.find(
      (p) => p._id.toString() === sampleVariant.productId.toString()
    );
    await Cart.create({
      userId: customerUser._id,
      uuid: crypto.randomUUID(),
      products: [
        {
          productId: sampleVariant.productId,
          productVariantStockId: sampleVariant._id,
          productName: sampleProduct?.productName || "Product",
          productImage: sampleProduct?.productImages?.[0]?.url || "",
          colorName: populatedColor?.productColorName || "",
          sizeName: populatedSize?.sizeName || "",
          variantPrice: sampleVariant.variantPrice,
          quantityOrderedByUser: 1,
          subtotal: sampleVariant.variantPrice,
        },
      ],
    });
    console.log(`✅ Sample cart created for customer\n`);
  }

  // ── 13. Sample Order ──
  console.log("📦 Creating sample order...");
  const orderVariant = await ProductVariant.findOne().populate("colorId sizeId");
  const orderProduct = allProducts.find(
    (p) => orderVariant && p._id.toString() === orderVariant.productId.toString()
  );
  if (orderVariant && orderProduct) {
    const oc = orderVariant.colorId as any;
    const os = orderVariant.sizeId as any;

    const order = await Order.create({
      userId: customerUser._id,
      products: [
        {
          productId: orderVariant.productId,
          productVariantStockId: orderVariant._id,
          productName: orderProduct.productName,
          productImage: orderProduct.productImages?.[0]?.url || "",
          colorName: oc?.productColorName || "Black",
          sizeName: os?.sizeName || "M",
          originalPrice: orderVariant.variantPrice,
          saleDiscount: 0,
          variantPrice: orderVariant.variantPrice,
          quantityOrderedByUser: 2,
          subtotal: orderVariant.variantPrice * 2,
        },
      ],
      shippingAddress: {
        userName: "John Smith",
        phone: "+1 (212) 555-0198",
        street: "350 Fifth Avenue",
        city: "New York",
        state: "NY",
        country: "United States",
        zipcode: "10118",
      },
      subtotal: orderVariant.variantPrice * 2,
      total: orderVariant.variantPrice * 2,
      tax: 0,
      shippingFee: 0,
      discountFromSales: 0,
      totalDiscount: 0,
      paymentMethod: "COD",
      paymentStatus: OrderPaymentStatus.PENDING,
      orderStatus: OrderStatus.PENDING,
    });

    await Payment.create({
      orderId: order._id,
      transactionId: `COD-${Date.now()}`,
      paymentGateway: "COD",
      paymentMethod: "Cash on Delivery",
      paymentStatus: PaymentStatus.PENDING,
      currency: "USD",
      paidAmount: order.total,
    });

    console.log(`✅ Sample order created: #${order._id.toString().slice(-8).toUpperCase()}\n`);
  }

  // ── Summary ──
  console.log("═══════════════════════════════════════════");
  console.log("  🎉 SEED COMPLETE!");
  console.log("═══════════════════════════════════════════");
  console.log(`  Products:     ${PRODUCTS.length}`);
  console.log(`  Variants:     ${totalVariants}`);
  console.log(`  Categories:   ${catDocs.length}`);
  console.log(`  Brands:       ${brandDocs.length}`);
  console.log(`  Colors:       ${colorDocs.length}`);
  console.log(`  Sizes:        ${sizeDocs.length}`);
  console.log(`  Coupons:      ${coupons.length}`);
  console.log(`  Sales:        3`);
  console.log("");
  console.log(`  Admin:       admin@test.com / ${adminPassword}`);
  console.log(`  Customer:    john@test.com / ${customerPassword}`);
  console.log("═══════════════════════════════════════════\n");

  await mongoose.disconnect();
  process.exit(0);
}

function getReviewText(rating: number): string {
  if (rating >= 4.5) {
    const texts = [
      "Absolutely love this! The quality is outstanding and the fit is perfect. Highly recommend!",
      "Best purchase I've made. The fabric feels premium and the stitching is impeccable.",
      "Incredible quality for the price. Already planning to buy more colors.",
    ];
    return texts[Math.floor(Math.random() * texts.length)] ?? "";
  }
  if (rating >= 4) {
    const texts = [
      "Great quality and comfortable fit. Would definitely recommend.",
      "Really happy with this purchase. Looks great and feels comfortable.",
      "Solid product. The material is good quality and the sizing is accurate.",
    ];
    return texts[Math.floor(Math.random() * texts.length)] ?? "";
  }
  const texts = [
    "Good value for money. Does the job well and looks decent.",
    "Decent quality. Slightly larger than expected but still works.",
    "Not bad overall. The material could be better but it's acceptable.",
  ];
  return texts[Math.floor(Math.random() * texts.length)] ?? "";
}

seed().catch((err) => {
  console.error("💥 Seed failed:", err);
  process.exit(1);
});
