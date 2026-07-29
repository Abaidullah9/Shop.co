import { ICart } from "../models/cart.model";
import { CreateCartDto } from "../utils/dtos/dtos/cart.dto";
import mongoose from "mongoose";
declare const addCart: (cartData: CreateCartDto) => Promise<mongoose.Document<unknown, {}, ICart, {}, mongoose.DefaultSchemaOptions> & ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getCart: (userId?: string, uuid?: string) => Promise<{
    products: never[];
} | (ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
})>;
declare const deleteCart: (_id: string, userId?: string, uuid?: string) => Promise<(mongoose.Document<unknown, {}, ICart, {}, mongoose.DefaultSchemaOptions> & ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateCartItemQuantity: (userId: string | undefined, uuid: string | undefined, variantId: string, quantity: number) => Promise<{
    message: string;
    products: never[];
} | (mongoose.Document<unknown, {}, ICart, {}, mongoose.DefaultSchemaOptions> & ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})>;
declare const removeCartItem: (userId: string | undefined, uuid: string | undefined, variantId: string) => Promise<{
    message: string;
    products: never[];
} | (mongoose.Document<unknown, {}, ICart, {}, mongoose.DefaultSchemaOptions> & ICart & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})>;
declare const mergeGuestCart: (userId: string, guestUuid: string) => Promise<void>;
declare const _default: {
    addCart: typeof addCart;
    getCart: typeof getCart;
    deleteCart: typeof deleteCart;
    updateCartItemQuantity: typeof updateCartItemQuantity;
    removeCartItem: typeof removeCartItem;
    mergeGuestCart: typeof mergeGuestCart;
};
export default _default;
//# sourceMappingURL=cart.services.d.ts.map