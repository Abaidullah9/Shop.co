export interface CreateCategoryDto {
  categoryName: string;
  parentCategoryId?: string | null;
  categoryImage: string;
  categoryDescription?: string;
}