import { CreateBrandDto } from "../utils/dtos/dtos/brand.dto";
declare const addBrand: (brandData: CreateBrandDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/brand.model").IBrand, {}, import("mongoose").DefaultSchemaOptions> & import("../models/brand.model").IBrand & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllBrand: (isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/brand.model").IBrand, {}, import("mongoose").DefaultSchemaOptions> & import("../models/brand.model").IBrand & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getBrandById: (_id: string, isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/brand.model").IBrand, {}, import("mongoose").DefaultSchemaOptions> & import("../models/brand.model").IBrand & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateBrand: (_id: string, updateData: Partial<CreateBrandDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/brand.model").IBrand, {}, import("mongoose").DefaultSchemaOptions> & import("../models/brand.model").IBrand & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteBrand: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/brand.model").IBrand, {}, import("mongoose").DefaultSchemaOptions> & import("../models/brand.model").IBrand & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addBrand: typeof addBrand;
    getAllBrand: typeof getAllBrand;
    getBrandById: typeof getBrandById;
    updateBrand: typeof updateBrand;
    deleteBrand: typeof deleteBrand;
};
export default _default;
//# sourceMappingURL=brand.services.d.ts.map