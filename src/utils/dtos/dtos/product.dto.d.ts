import { DressStyle } from "../../helper/constants/enum";
export interface CreateProductDto {
    productName: string;
    productImages: {
        url: string;
        colorId?: string;
        isPrimary?: boolean;
    }[];
    categoryId: string;
    brandId: string;
    productDescription: string;
    isNewArrival?: boolean;
    style?: DressStyle[];
}
//# sourceMappingURL=product.dto.d.ts.map