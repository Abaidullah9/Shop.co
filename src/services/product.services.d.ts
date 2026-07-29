import mongoose from "mongoose";
import { CreateProductDto } from "../utils/dtos/dtos/product.dto";
import { ProductQuery } from "../utils/helper/helper.functions";
declare const addProduct: (productData: CreateProductDto) => Promise<mongoose.Document<unknown, {}, import("../models/product.model").IProduct, {}, mongoose.DefaultSchemaOptions> & import("../models/product.model").IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllProduct: (queryString?: ProductQuery, isAdmin?: boolean) => Promise<{
    totalItems: any;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNext: boolean;
    hasPrev: boolean;
    products: any;
}>;
declare const getProductById: (_id: string, isAdmin?: boolean) => Promise<any>;
declare const getRelatedProducts: (categoryId: string, currentProductId: string) => Promise<any[]>;
declare const getNewArrivals: () => Promise<any[]>;
declare const getTopSelling: () => Promise<any[]>;
declare const updateProduct: (_id: string, updateData: Partial<CreateProductDto>) => Promise<mongoose.Document<unknown, {}, import("../models/product.model").IProduct, {}, mongoose.DefaultSchemaOptions> & import("../models/product.model").IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteProduct: (_id: string) => Promise<mongoose.Document<unknown, {}, import("../models/product.model").IProduct, {}, mongoose.DefaultSchemaOptions> & import("../models/product.model").IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, isActive: boolean) => Promise<mongoose.Document<unknown, {}, import("../models/product.model").IProduct, {}, mongoose.DefaultSchemaOptions> & import("../models/product.model").IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const bulkImport: (csvBuffer: Buffer) => Promise<(mongoose.Document<unknown, {}, import("../models/product.model").IProduct, {}, mongoose.DefaultSchemaOptions> & import("../models/product.model").IProduct & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const _default: {
    addProduct: typeof addProduct;
    getAllProduct: typeof getAllProduct;
    getProductById: typeof getProductById;
    getRelatedProducts: typeof getRelatedProducts;
    getNewArrivals: typeof getNewArrivals;
    getTopSelling: typeof getTopSelling;
    updateProduct: typeof updateProduct;
    deleteProduct: typeof deleteProduct;
    updateStatus: typeof updateStatus;
    bulkImport: typeof bulkImport;
};
export default _default;
//# sourceMappingURL=product.services.d.ts.map