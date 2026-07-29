import { CreateColorDto } from "../utils/dtos/dtos/color.dto";
declare const addColor: (colorData: CreateColorDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/color.model").IColor, {}, import("mongoose").DefaultSchemaOptions> & import("../models/color.model").IColor & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllColor: () => Promise<(import("mongoose").Document<unknown, {}, import("../models/color.model").IColor, {}, import("mongoose").DefaultSchemaOptions> & import("../models/color.model").IColor & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getColorById: (_id: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/color.model").IColor, {}, import("mongoose").DefaultSchemaOptions> & import("../models/color.model").IColor & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateColor: (_id: string, updateData: Partial<CreateColorDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/color.model").IColor, {}, import("mongoose").DefaultSchemaOptions> & import("../models/color.model").IColor & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteColor: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/color.model").IColor, {}, import("mongoose").DefaultSchemaOptions> & import("../models/color.model").IColor & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addColor: typeof addColor;
    getAllColor: typeof getAllColor;
    getColorById: typeof getColorById;
    updateColor: typeof updateColor;
    deleteColor: typeof deleteColor;
};
export default _default;
//# sourceMappingURL=color.services.d.ts.map