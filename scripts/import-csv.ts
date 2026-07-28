import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import { parse } from "csv-parse/sync";

import Product from "../src/models/product.model";
import ProductVariant from "../src/models/productVariant.model";
import Color from "../src/models/color.model";
import Size from "../src/models/size.model";
import Category from "../src/models/category.model";
import Brand from "../src/models/brand.model";
import Cart from "../src/models/cart.model";
import Order from "../src/models/order.model";
import Review from "../src/models/review.model";
import Sale from "../src/models/sale.model";
import Coupon from "../src/models/coupon.model";
import connectDB from "../src/config/db";

dotenv.config();

const CSV_FILE_PATH = "scripts/products-import.csv";

async function run() {
  console.log("Connecting to MongoDB via app config...");
  await connectDB();
  console.log("Connected to MongoDB.");

  console.log("Deleting all dependent collections to start fresh...");
  await Cart.deleteMany({});
  await Order.deleteMany({});
  await Review.deleteMany({});
  await Sale.deleteMany({});
  await Coupon.deleteMany({});

  console.log("Deleting old products, variants, colors, and sizes...");
  await Product.deleteMany({});
  await ProductVariant.deleteMany({});
  await Color.deleteMany({});
  await Size.deleteMany({});
  console.log("Deleted old data successfully.");

  const fileContent = fs.readFileSync(CSV_FILE_PATH, 'utf-8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true
  });

  console.log(`Read ${records.length} records from CSV.`);

  const categoryCache = new Map<string, any>();
  const brandCache = new Map<string, any>();
  const sizeCache = new Map<string, any>();
  const colorCache = new Map<string, any>();
  const productCache = new Map<string, any>();

  for (const record of records) {
    // Upsert Category
    if (!categoryCache.has(record.category)) {
      let category = await Category.findOne({ categoryName: record.category });
      if (!category) {
        category = await Category.create({ 
          categoryName: record.category,
          categoryImage: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800" // Placeholder
        });
      }
      categoryCache.set(record.category, category._id);
    }
    
    // Upsert Brand
    if (!brandCache.has(record.brand)) {
      let brand = await Brand.findOne({ brandName: record.brand });
      if (!brand) {
        brand = await Brand.create({ brandName: record.brand });
      }
      brandCache.set(record.brand, brand._id);
    }

    // Upsert Size
    if (!sizeCache.has(record.sizeName)) {
      let size = await Size.findOne({ sizeName: record.sizeName });
      if (!size) {
        size = await Size.create({ sizeName: record.sizeName });
      }
      sizeCache.set(record.sizeName, size._id);
    }

    // Upsert Color
    if (!colorCache.has(record.colorName)) {
      let color = await Color.findOne({ productColorName: record.colorName });
      if (!color) {
        color = await Color.create({ 
          productColorName: record.colorName,
          hexCode: record.colorHex
        });
      }
      colorCache.set(record.colorName, color._id);
    }

    // Handle Product
    if (!productCache.has(record.productName)) {
      let styles = [];
      if (record.style) {
        styles = record.style.split(',').map((s: string) => s.trim());
      }

      const product = await Product.create({
        productName: record.productName,
        productDescription: record.productDescription,
        categoryId: categoryCache.get(record.category),
        brandId: brandCache.get(record.brand),
        isNewArrival: record.isNewArrival === 'true',
        style: styles,
        productImages: [] // We'll update this next
      });
      productCache.set(record.productName, product);
    }
    
    const product = productCache.get(record.productName);

    // Ensure image is added to product
    const colorId = colorCache.get(record.colorName);
    const hasImage = product.productImages.some((img: any) => img.colorId?.toString() === colorId.toString());
    
    if (!hasImage) {
      product.productImages.push({
        url: record.imageUrl,
        colorId: colorId,
        isPrimary: record.isPrimaryImage === 'true'
      });
      await product.save();
    }

    // Create Variant
    await ProductVariant.create({
      productId: product._id,
      colorId: colorId,
      sizeId: sizeCache.get(record.sizeName),
      sku: record.sku,
      variantPrice: Number(record.variantPrice),
      stockQuantity: Number(record.stockQuantity)
    });
  }

  console.log("Imported data from CSV successfully.");
  await mongoose.disconnect();
}

run().catch(err => {
  console.error("Error during import:", err);
  process.exit(1);
});
