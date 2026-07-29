import { CreateProductVariantDto } from "../utils/dtos/dtos/productVariant.dto";
declare const addProductVariant: (productVariantData: CreateProductVariantDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllProductVariant: (isAdminUser?: boolean, productId?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getProductVariantById: (_id: string, isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateProductVariant: (_id: string, updateData: Partial<CreateProductVariantDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteProductVariant: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, isActive: boolean) => Promise<import("mongoose").Document<unknown, {}, import("../models/productVariant.model").IProductVariant, {}, import("mongoose").DefaultSchemaOptions> & import("../models/productVariant.model").IProductVariant & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addProductVariant: typeof addProductVariant;
    getAllProductVariant: typeof getAllProductVariant;
    getProductVariantById: typeof getProductVariantById;
    updateProductVariant: typeof updateProductVariant;
    deleteProductVariant: typeof deleteProductVariant;
    updateStatus: typeof updateStatus;
};
export default _default;
//# sourceMappingURL=productVariant.services.d.ts.map