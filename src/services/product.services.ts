import productModel from "../models/product.model";
import productVariantModel from "../models/productVariant.model";
import reviewModel from "../models/review.model";
import categoryModel from "../models/category.model";
import brandModel from "../models/brand.model";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import { MESSAGES } from "../utils/helper/constants/messages";
import { ProductQuery } from "../utils/helper/helper.functions";

const addProduct = async (productData: CreateProductDto) => {
    const category = await categoryModel.findById(productData.categoryId);
    if (!category) throw new Error(MESSAGES.REFERENCED_CATEGORY_NOT_FOUND);
    const brand = await brandModel.findById(productData.brandId);
    if (!brand) throw new Error(MESSAGES.REFERENCED_BRAND_NOT_FOUND);

    const newProduct = await productModel.create(productData);
    return newProduct;
}

const getAllProduct = async (queryString: ProductQuery = {}, isAdmin: boolean = false) => {
    // 1. Filtering
    const queryObj = { ...queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search'];
    excludedFields.forEach(el => delete queryObj[el]);

    if (queryObj.isActive === undefined) {
        queryObj.isActive = true;
    } else if (String(queryObj.isActive) === "false" && !isAdmin) {
        queryObj.isActive = true;
    }

    // Sanitize to prevent NoSQL injection (e.g., $ne, $where)
    const sanitize = (obj: Record<string, unknown>) => {
        for (const key in obj) {
            if (key.startsWith('$')) {
                delete obj[key];
            } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                sanitize(obj[key] as Record<string, unknown>);
            }
        }
    };
    sanitize(queryObj as Record<string, unknown>);

    // Handle Search AFTER sanitize to preserve $regex
    if (queryString.search) {
        queryObj.productName = { $regex: queryString.search, $options: 'i' };
    }

    // Convert operators (gte, gt, lte, lt) for price filtering if needed
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`);

    let mongooseQuery = productModel.find(JSON.parse(queryStr));

    // 2. Sorting
    if (queryString.sort) {
        const sortBy = queryString.sort.split(',').join(' ');
        mongooseQuery = mongooseQuery.sort(sortBy);
    } else {
        mongooseQuery = mongooseQuery.sort('-createdAt');
    }

    // 3. Field Limiting
    if (queryString.fields) {
        const fields = queryString.fields.split(',').join(' ');
        mongooseQuery = mongooseQuery.select(fields);
    } else {
        mongooseQuery = mongooseQuery.select('-__v');
    }

    // 4. Pagination
    const page = parseInt(queryString.page || '1', 10) || 1;
    const limit = parseInt(queryString.limit || '10', 10) || 10;
    const skip = (page - 1) * limit;

    mongooseQuery = mongooseQuery.skip(skip).limit(limit);

    // Execute query
    const products = await mongooseQuery;

    // Get total document count for pagination metadata
    const totalDocuments = await productModel.countDocuments(JSON.parse(queryStr));
    const totalPages = Math.ceil(totalDocuments / limit);

    return {
        totalDocuments,
        totalPages,
        currentPage: page,
        limit,
        products
    };
}

const getProductById = async (_id: string, isAdmin: boolean = false) => {
    const productById = await productModel.findById(_id).lean();
    if (!productById) throw new Error(MESSAGES.PRODUCT_NOT_FOUND);

    const variantQuery: any = { productId: _id };
    if (!isAdmin) {
        variantQuery.isActive = true;
    }

    const variants = await productVariantModel.find(variantQuery).populate("colorId").populate("sizeId");
    const reviews = await reviewModel.find({ productId: _id }).populate("userId", "userName userEmail");

    return { ...productById, variants, reviews };
}

const getRelatedProducts = async (categoryId: string, currentProductId: string) => {
    const relatedProducts = await productModel.find({ categoryId, _id: { $ne: currentProductId }, isActive: true }).limit(4);
    return relatedProducts;
}

const getNewArrivals = async () => {
    const newProducts = await productModel.find({ isNewArrival: true, isActive: true });
    return newProducts;
}

const getTopSelling = async () => {
    const topSellingProducts = await productModel.find({ isActive: true }).sort({ totalSold: -1 }).limit(10);
    return topSellingProducts;
}

const updateProduct = async (_id: string, updateData: Partial<CreateProductDto>) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, updateData, { new: true });
    if (!updatedProduct) throw new Error(MESSAGES.PRODUCT_NOT_FOUND);

    return updatedProduct;
}

const deleteProduct = async (_id: string) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const deletedProduct = await productModel.findByIdAndDelete(_id);
    if (!deletedProduct) throw new Error(MESSAGES.PRODUCT_NOT_FOUND);

    return deletedProduct;
}

const updateStatus = async (_id: string, isActive: boolean) => {
    if (!_id) throw new Error(MESSAGES.MISSING_REQUIRED_FIELDS);

    const updatedProduct = await productModel.findByIdAndUpdate(_id, { isActive }, { new: true });
    if (!updatedProduct) throw new Error(MESSAGES.PRODUCT_NOT_FOUND);

    return updatedProduct;
}

export default {
    addProduct,
    getAllProduct,
    getProductById,
    getRelatedProducts,
    getNewArrivals,
    getTopSelling,
    updateProduct,
    deleteProduct,
    updateStatus
}

