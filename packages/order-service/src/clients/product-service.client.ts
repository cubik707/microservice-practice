import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';

export interface ProductDetails {
  id: string;
  name: string;
  price: number;
  stock: number;
}

@Injectable()
export class ProductServiceClient {
  private readonly logger = new Logger(ProductServiceClient.name);
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.PRODUCT_SERVICE_URL ?? 'http://localhost:3002';
  }

  async getProduct(id: string): Promise<ProductDetails> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/products/${id}`);
    } catch (err) {
      this.logger.error(`Product Service unreachable: ${err}`);
      throw new UnprocessableEntityException(
        'Product Service is unavailable. Start product-service or set PRODUCT_SERVICE_URL.',
      );
    }

    if (response.status === 404) {
      throw new UnprocessableEntityException(`Product ${id} not found`);
    }

    if (!response.ok) {
      throw new UnprocessableEntityException(`Failed to fetch product ${id}`);
    }

    const product: ProductDetails = await response.json();

    if (product.stock <= 0) {
      throw new UnprocessableEntityException(
        `Insufficient stock for product ${id}`,
      );
    }

    return product;
  }
}
