const mongoose = require('mongoose');
const { Category } = require('./src/models/category.models.ts');
const { Brand } = require('./src/models/brand.models.ts');
const { Color } = require('./src/models/color.models.ts');
const { Size } = require('./src/models/size.models.ts');
const { Product } = require('./src/models/product.models.ts');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/Ecommerce-1';

const productsToSeed = [
  { name: 'T-shirt with Tape Details', price: 120, oldPrice: 0, rating: 4.5, category: 'T-shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=T-shirt+Tape' },
  { name: 'Skinny Fit Jeans', price: 240, oldPrice: 260, rating: 3.5, category: 'Jeans', image: 'https://placehold.co/400x500/F0EEED/000000?text=Skinny+Jeans' },
  { name: 'Checkered Shirt', price: 180, oldPrice: 0, rating: 4.5, category: 'Shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Checkered+Shirt' },
  { name: 'Sleeve Striped T-shirt', price: 130, oldPrice: 160, rating: 4.5, category: 'T-shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Striped+T-shirt' },
  { name: 'Vertical Striped Shirt', price: 212, oldPrice: 232, rating: 5.0, category: 'Shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Vertical+Shirt' },
  { name: 'Courage Graphic T-shirt', price: 145, oldPrice: 0, rating: 4.0, category: 'T-shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Courage+Graphic' },
  { name: 'Loose Fit Bermuda Shorts', price: 80, oldPrice: 0, rating: 3.0, category: 'Shorts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Bermuda+Shorts' },
  { name: 'Faded Skinny Jeans', price: 210, oldPrice: 0, rating: 4.5, category: 'Jeans', image: 'https://placehold.co/400x500/F0EEED/000000?text=Faded+Jeans' },
  { name: 'Gradient Graphic T-shirt', price: 145, oldPrice: 0, rating: 3.5, category: 'T-shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Gradient+T-shirt' },
  { name: 'Polo with Tipping Details', price: 180, oldPrice: 0, rating: 4.5, category: 'Shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Polo+Shirt' },
  { name: 'Black Striped T-shirt', price: 120, oldPrice: 150, rating: 5.0, category: 'T-shirts', image: 'https://placehold.co/400x500/F0EEED/000000?text=Black+Striped' }
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB');

    // Create Base Categories
    const categories = ['T-shirts', 'Shorts', 'Shirts', 'Hoodie', 'Jeans'];
    const catMap = {};
    for (let c of categories) {
      let cat = await Category.findOne({ name: c });
      if (!cat) {
        cat = await Category.create({ name: c, description: `${c} category`, image: 'url' });
      }
      catMap[c] = cat._id;
    }

    // Colors & Sizes
    const color = await Color.findOneAndUpdate({ colorName: 'Black' }, { colorName: 'Black', hexCode: '#000000' }, { upsert: true, new: true });
    const size = await Size.findOneAndUpdate({ sizeName: 'Large' }, { sizeName: 'Large' }, { upsert: true, new: true });
    const brand = await Brand.findOneAndUpdate({ name: 'Shop.co' }, { name: 'Shop.co', description: 'Base', logo: 'url' }, { upsert: true, new: true });

    for (let p of productsToSeed) {
      const existing = await Product.findOne({ name: p.name });
      if (!existing) {
        await Product.create({
          name: p.name,
          description: 'A meticulously crafted garment designed to bring out your individuality and cater to your sense of style.',
          categoryId: catMap[p.category],
          brandId: brand._id,
          basePrice: p.price,
          isVariant: true,
          status: 'Active',
          variants: [{
            sizeId: size._id,
            colorId: color._id,
            stockQuantity: 50,
            variantPrice: p.price,
            images: [{ imageUrl: p.image, altText: p.name }]
          }]
        });
        console.log(`Seeded: ${p.name}`);
      }
    }
    
    console.log('Done seeding!');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seed();
