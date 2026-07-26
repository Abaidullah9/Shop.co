import { DiscountType, ApplyOnType } from '../../helper/constants/enum';
export interface CreateSaleDto {
    saleName: string;
    saleDescription?: string;
    discountType: DiscountType;
    discountValue: number;
    applyOn: ApplyOnType;
    productIds?: string[];
    categoryIds?: string[];
    brandIds?: string[];
    startDate: Date | string;
    endDate: Date | string;
}
//# sourceMappingURL=sale.dto.d.ts.map