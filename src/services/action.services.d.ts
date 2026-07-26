import { CreateActionDto } from "../utils/dtos/dtos/action.dto";
declare const addAction: (actionData: CreateActionDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/action.model").IAction, {}, import("mongoose").DefaultSchemaOptions> & import("../models/action.model").IAction & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllAction: () => Promise<(import("mongoose").Document<unknown, {}, import("../models/action.model").IAction, {}, import("mongoose").DefaultSchemaOptions> & import("../models/action.model").IAction & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getActionById: (_id: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/action.model").IAction, {}, import("mongoose").DefaultSchemaOptions> & import("../models/action.model").IAction & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateAction: (_id: string, updateData: Partial<CreateActionDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/action.model").IAction, {}, import("mongoose").DefaultSchemaOptions> & import("../models/action.model").IAction & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteAction: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/action.model").IAction, {}, import("mongoose").DefaultSchemaOptions> & import("../models/action.model").IAction & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addAction: typeof addAction;
    getAllAction: typeof getAllAction;
    getActionById: typeof getActionById;
    updateAction: typeof updateAction;
    deleteAction: typeof deleteAction;
};
export default _default;
//# sourceMappingURL=action.services.d.ts.map