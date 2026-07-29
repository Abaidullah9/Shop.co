import { CreateShippingAddressDto } from "../utils/dtos/dtos/shippingAddress.dto";
declare const addShippingAddress: (shippingAddressData: CreateShippingAddressDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllShippingAddress: (userId?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getShippingAddressById: (_id: string, userId?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateShippingAddress: (_id: string, updateData: Partial<CreateShippingAddressDto>, userId?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const deleteShippingAddress: (_id: string, userId?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const setDefaultAddress: (_id: string, userId: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/shippingAddress.model").IShippingAddress, {}, import("mongoose").DefaultSchemaOptions> & import("../models/shippingAddress.model").IShippingAddress & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addShippingAddress: typeof addShippingAddress;
    getAllShippingAddress: typeof getAllShippingAddress;
    getShippingAddressById: typeof getShippingAddressById;
    updateShippingAddress: typeof updateShippingAddress;
    deleteShippingAddress: typeof deleteShippingAddress;
    setDefaultAddress: typeof setDefaultAddress;
};
export default _default;
//# sourceMappingURL=shippingAddress.services.d.ts.map