export interface CreateCartDto {
  userId?: string | null;
  uuid?: string | null;
  products: {
    productId: string;
    productVariantStockId: string;
    quantityOrderedByUser: number;
  }[];
}