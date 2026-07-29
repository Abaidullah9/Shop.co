import { CreateReviewDto } from "../utils/dtos/dtos/review.dto";
declare const addReview: (reviewData: CreateReviewDto) => Promise<import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const getAllReview: () => Promise<(import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const getReviewById: (_id: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const getReviewsByProduct: (productId: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
})[]>;
declare const updateReview: (_id: string, userId: string, updateData: Partial<CreateReviewDto>) => Promise<import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}>;
declare const deleteReview: (_id: string, userId?: string, guestUuid?: string) => Promise<(import("mongoose").Document<unknown, {}, import("../models/review.model").IReview, {}, import("mongoose").DefaultSchemaOptions> & import("../models/review.model").IReview & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}) | null>;
declare const _default: {
    addReview: typeof addReview;
    getAllReview: typeof getAllReview;
    getReviewById: typeof getReviewById;
    getReviewsByProduct: typeof getReviewsByProduct;
    updateReview: typeof updateReview;
    deleteReview: typeof deleteReview;
};
export default _default;
//# sourceMappingURL=review.services.d.ts.map