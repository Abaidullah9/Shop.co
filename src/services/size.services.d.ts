import { CreateSizeDto } from "../utils/dtos/dtos/size.dto";
declare const addSize: (sizeData: CreateSizeDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllSize: (isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getSizeById: (_id: string, isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateSize: (_id: string, updateData: Partial<CreateSizeDto>) => Promise<(import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const deleteSize: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, sizeStatus: boolean) => Promise<import("mongoose").Document<unknown, {}, import("../models/size.model").ISize, {}, import("mongoose").DefaultSchemaOptions> & import("../models/size.model").ISize & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addSize: typeof addSize;
    getAllSize: typeof getAllSize;
    getSizeById: typeof getSizeById;
    updateSize: typeof updateSize;
    deleteSize: typeof deleteSize;
    updateStatus: typeof updateStatus;
};
export default _default;
//# sourceMappingURL=size.services.d.ts.map