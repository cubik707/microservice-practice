import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BROKER_TOKEN, RabbitMQBroker } from '@shopflow/shared';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { ProductServiceClient } from '../clients/product-service.client';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    ProductServiceClient,
    {
      provide: BROKER_TOKEN,
      useFactory: () => new RabbitMQBroker(process.env.RABBITMQ_URL!),
    },
  ],
})
export class OrdersModule {}
