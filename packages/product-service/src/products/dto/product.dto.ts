import { ProductDocument } from '../product.schema';

export class ProductDto {
  id: string;
  name: string;
  description?: string;
  price: number;
  stock: number;

  static fromDocument(doc: ProductDocument): ProductDto {
    const dto = new ProductDto();
    dto.id = (doc._id as any).toString();
    dto.name = doc.name;
    dto.description = doc.description;
    dto.price = doc.price;
    dto.stock = doc.stock;
    return dto;
  }
}
