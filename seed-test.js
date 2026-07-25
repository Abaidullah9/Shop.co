const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const categorySchema = new mongoose.Schema({
  categoryName: String,
  isActive: { type: Boolean, default: true }
});
const brandSchema = new mongoose.Schema({
  brandName: String,
  isActive: { type: Boolean, default: true }
});
const colorSchema = new mongoose.Schema({
  productColorName: String,
  hexCode: String,
  isActive: { type: Boolean, default: true }
});
const sizeSchema = new mongoose.Schema({
  sizeName: String,
  isActive: { type: Boolean, default: true }
});
const productSchema = new mongoose.Schema({
  productName: String,
  productDescription: String,
  categoryId: mongoose.Schema.Types.ObjectId,
  brandId: mongoose.Schema.Types.ObjectId,
  productImages: Array,
  isActive: { type: Boolean, default: true }
});
const variantSchema = new mongoose.Schema({
  productId: mongoose.Schema.Types.ObjectId,
  colorId: mongoose.Schema.Types.ObjectId,
  sizeId: mongoose.Schema.Types.ObjectId,
  stockQuantity: Number,
  variantPrice: Number,
  sku: String,
  isActive: { type: Boolean, default: true }
});

const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
const Brand = mongoose.models.Brand || mongoose.model('Brand', brandSchema);
const Color = mongoose.models.Color || mongoose.model('Color', colorSchema);
const Size = mongoose.models.Size || mongoose.model('Size', sizeSchema);
const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
const Variant = mongoose.models.ProductVariantStock || mongoose.model('ProductVariantStock', variantSchema, 'productvariantstocks');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1');
  console.log('Connected to MongoDB');

  // Create dependencies
  const category = await Category.create({ categoryName: `Test Category ${Date.now()}` });
  const brand = await Brand.create({ brandName: `Test Brand ${Date.now()}` });
  
  const colorRed = await Color.create({ productColorName: `TestRed-${Date.now()}`, hexCode: '#FF0000' });
  const colorBlue = await Color.create({ productColorName: `TestBlue-${Date.now()}`, hexCode: '#0000FF' });
  const colorGreen = await Color.create({ productColorName: `TestGreen-${Date.now()}`, hexCode: '#00FF00' });
  
  const sizeS = await Size.create({ sizeName: `TS-${Date.now()}` });
  const sizeM = await Size.create({ sizeName: `TM-${Date.now()}` });
  const sizeL = await Size.create({ sizeName: `TL-${Date.now()}` });

  // Create Product
  const product = await Product.create({
    productName: 'Frontend Test T-Shirt',
    productDescription: 'A shirt specifically created to test out-of-stock color/size combinations on the frontend.',
    categoryId: category._id,
    brandId: brand._id,
    productImages: [
      { url: 'https://placehold.co/400x400/FF0000/FFF?text=Red', isPrimary: true, colorId: colorRed._id },
      { url: 'https://placehold.co/400x400/0000FF/FFF?text=Blue', isPrimary: false, colorId: colorBlue._id },
      { url: 'https://placehold.co/400x400/00FF00/FFF?text=Green', isPrimary: false, colorId: colorGreen._id }
    ]
  });

  // Create Variants
  // Red has Small (In Stock), Medium (Out of Stock), Large (In Stock)
  await Variant.create({ productId: product._id, colorId: colorRed._id, sizeId: sizeS._id, stockQuantity: 10, variantPrice: 20, sku: 'RED-S' });
  await Variant.create({ productId: product._id, colorId: colorRed._id, sizeId: sizeM._id, stockQuantity: 0, variantPrice: 20, sku: 'RED-M' });
  await Variant.create({ productId: product._id, colorId: colorRed._id, sizeId: sizeL._id, stockQuantity: 5, variantPrice: 22, sku: 'RED-L' });

  // Blue has ONLY Medium (In Stock) - Small and Large don't exist
  await Variant.create({ productId: product._id, colorId: colorBlue._id, sizeId: sizeM._id, stockQuantity: 15, variantPrice: 20, sku: 'BLU-M' });

  // Green has Small and Large, but BOTH are Out of Stock (0)
  await Variant.create({ productId: product._id, colorId: colorGreen._id, sizeId: sizeS._id, stockQuantity: 0, variantPrice: 25, sku: 'GRN-S' });
  await Variant.create({ productId: product._id, colorId: colorGreen._id, sizeId: sizeL._id, stockQuantity: 0, variantPrice: 25, sku: 'GRN-L' });

  console.log(`Test Product created successfully!`);
  console.log(`URL to test: http://localhost:5173/shop/${product._id}`);
  
  process.exit(0);
}

seed().catch(console.error);
