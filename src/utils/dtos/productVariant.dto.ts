export interface CreateProductVariantDto {
  productId: string;
  colorId: string;
  sizeId: string;
  sku: string;
  variantPrice: number;
  stockQuantity: number;
}