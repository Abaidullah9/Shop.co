import { CreateSaleDto } from "../utils/dtos/dtos/sale.dto";
declare const addSale: (saleData: CreateSaleDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllSale: (isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getSaleById: (_id: string, isAdminUser?: boolean) => Promise<(import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const updateSale: (_id: string, updateData: Partial<CreateSaleDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteSale: (_id: string) => Promise<import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const updateStatus: (_id: string, isActive: boolean) => Promise<import("mongoose").Document<unknown, {}, import("../models/sale.model").ISale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/sale.model").ISale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const _default: {
    addSale: typeof addSale;
    getAllSale: typeof getAllSale;
    getSaleById: typeof getSaleById;
    updateSale: typeof updateSale;
    deleteSale: typeof deleteSale;
    updateStatus: typeof updateStatus;
};
export default _default;
//# sourceMappingURL=sale.services.d.ts.map