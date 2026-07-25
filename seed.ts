import mongoose from 'mongoose';
import Category from './src/models/category.model';
import Brand from './src/models/brand.model';
import Color from './src/models/color.model';
import Size from './src/models/size.model';
import Product from './src/models/product.model';
import ProductVariant from './src/models/productVariant.model';
import dotenv from 'dotenv';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1';

const productsToSeed = [
  { name: 'T-shirt with Tape Details', price: 120, rating: 4.5, category: 'T-shirts' },
  { name: 'Skinny Fit Jeans', price: 240, rating: 3.5, category: 'Jeans' },
  { name: 'Checkered Shirt', price: 180, rating: 4.5, category: 'Shirts' },
  { name: 'Sleeve Striped T-shirt', price: 130, rating: 4.5, category: 'T-shirts' },
  { name: 'Vertical Striped Shirt', price: 212, rating: 5.0, category: 'Shirts' },
  { name: 'Courage Graphic T-shirt', price: 145, rating: 4.0, category: 'T-shirts' },
  { name: 'Loose Fit Bermuda Shorts', price: 80, rating: 3.0, category: 'Shorts' },
  { name: 'Faded Skinny Jeans', price: 210, rating: 4.5, category: 'Jeans' },
  { name: 'Gradient Graphic T-shirt', price: 145, rating: 3.5, category: 'T-shirts' },
  { name: 'Polo with Tipping Details', price: 180, rating: 4.5, category: 'Shirts' },
  { name: 'Black Striped T-shirt', price: 120, rating: 5.0, category: 'T-shirts' }
];

const colorData = [
  { name: 'Black', hex: '#000000', img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80' },
  { name: 'White', hex: '#FFFFFF', img: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=500&q=80' },
  { name: 'Red', hex: '#FF0000', img: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=500&q=80' }
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB');

    // Wipe previous data for a fresh clean state
    await ProductVariant.deleteMany({});
    await Product.deleteMany({});
    
    // Create Base Categories
    const categories = ['T-shirts', 'Shorts', 'Shirts', 'Hoodie', 'Jeans'];
    const catMap: Record<string, any> = {};
    for (const c of categories) {
      let cat = await Category.findOne({ categoryName: c });
      if (!cat) {
        cat = await Category.create({ categoryName: c, categoryDescription: `${c} category`, categoryImage: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=500&q=80' });
      }
      catMap[c] = cat._id;
    }

    // Create Colors
    const colorsInDb = [];
    for (const c of colorData) {
      let col = await Color.findOneAndUpdate({ productColorName: c.name }, { productColorName: c.name, hexCode: c.hex }, { upsert: true, new: true });
      colorsInDb.push({ dbId: col._id, img: c.img });
    }

    // Create Sizes
    const sizes = ['Small', 'Medium', 'Large', 'X-Large'];
    const sizesInDb = [];
    for (const s of sizes) {
      let sz = await Size.findOneAndUpdate({ sizeName: s }, { sizeName: s }, { upsert: true, new: true });
      sizesInDb.push(sz._id);
    }

    const brand = await Brand.findOneAndUpdate({ brandName: 'Shop.co' }, { brandName: 'Shop.co', brandDescription: 'Base', brandImage: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=200&q=80' }, { upsert: true, new: true });

    for (let i = 0; i < productsToSeed.length; i++) {
      const p = productsToSeed[i];
      if (!p) continue;
      
      const productImages = colorsInDb.map((c, idx) => ({
        url: c.img,
        colorId: c.dbId,
        isPrimary: idx === 0
      }));

      const prod = await Product.create({
        productName: p.name,
        productDescription: 'A meticulously crafted garment designed to bring out your individuality and cater to your sense of style.',
        categoryId: catMap[p.category],
        brandId: brand._id,
        averageRatings: p.rating,
        productImages: productImages,
        isNewArrival: i < 4,
        totalSold: i > 4 ? 100 : 0
      });

      // Create variants for all combinations of color and size
      for (const c of colorsInDb) {
        for (const s of sizesInDb) {
          await ProductVariant.create({
            productId: prod._id,
            colorId: c.dbId,
            sizeId: s,
            sku: `SKU-${Date.now()}-${i}-${c.dbId}-${s}`,
            variantPrice: p.price,
            stockQuantity: 50,
          });
        }
      }

      console.log(`Seeded: ${p.name}`);
    }
    
    console.log('Done seeding!');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seed();
