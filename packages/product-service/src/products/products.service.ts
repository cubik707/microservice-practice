import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from './product.schema';
import { ProductDto } from './dto/product.dto';

const SEED_DATA = [
  { name: 'Laptop Pro 15', description: 'High-performance laptop', price: 1299.99, stock: 50 },
  { name: 'Wireless Headphones', description: 'Premium wireless audio', price: 89.99, stock: 200 },
  { name: 'USB-C Hub', description: '7-in-1 USB-C hub', price: 34.99, stock: 500 },
  { name: 'Mechanical Keyboard', description: 'TKL mechanical keyboard', price: 149.99, stock: 75 },
  { name: 'Webcam HD', description: '1080p HD webcam', price: 59.99, stock: 120 },
];

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.SEED_ON_START === 'true') {
      await this.seed();
    }
  }

  async seed(): Promise<void> {
    const count = await this.productModel.countDocuments();
    if (count > 0) {
      this.logger.log(`Catalog already has ${count} products, skipping seed`);
      return;
    }
    await this.productModel.insertMany(SEED_DATA);
    this.logger.log(`Seeded ${SEED_DATA.length} products`);
  }

  async findAll(): Promise<ProductDto[]> {
    const products = await this.productModel.find().exec();
    return products.map(ProductDto.fromDocument);
  }

  async findById(id: string): Promise<ProductDto> {
    let product: ProductDocument | null;
    try {
      product = await this.productModel.findById(id).exec();
    } catch {
      throw new NotFoundException('Product not found');
    }
    if (!product) throw new NotFoundException('Product not found');
    return ProductDto.fromDocument(product);
  }
}
