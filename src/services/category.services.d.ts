import { CreateCategoryDto } from "../utils/dtos/dtos/category.dto";
declare const addCategory: (categoryData: CreateCategoryDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/category.model").ICategory, {}, import("mongoose").DefaultSchemaOptions> & import("../models/category.model").ICategory & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllCategory: (isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/category.model").ICategory, {}, import("mongoose").DefaultSchemaOptions> & import("../models/category.model").ICategory & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getCategoryById: (_id: string, isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/category.model").ICategory, {}, import("mongoose").DefaultSchemaOptions> & import("../models/category.model").ICategory & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateCategory: (_id: string, updateData: Partial<CreateCategoryDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/category.model").ICategory, {}, import("mongoose").DefaultSchemaOptions> & import("../models/category.model").ICategory & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteCategory: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/category.model").ICategory, {}, import("mongoose").DefaultSchemaOptions> & import("../models/category.model").ICategory & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addCategory: typeof addCategory;
    getAllCategory: typeof getAllCategory;
    getCategoryById: typeof getCategoryById;
    updateCategory: typeof updateCategory;
    deleteCategory: typeof deleteCategory;
};
export default _default;
//# sourceMappingURL=category.services.d.ts.map