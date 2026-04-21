import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BROKER_TOKEN, InMemoryBroker, RabbitMQBroker } from '@shopflow/shared';
import { Order } from './order.entity';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { PaymentSimulationService } from '../payment/payment-simulation.service';
import { ProductServiceClient } from '../clients/product-service.client';

@Module({
  imports: [TypeOrmModule.forFeature([Order])],
  controllers: [OrdersController],
  providers: [
    OrdersService,
    PaymentSimulationService,
    ProductServiceClient,
    {
      provide: BROKER_TOKEN,
      useFactory: () => new RabbitMQBroker(process.env.RABBITMQ_URL!),
    },
  ],
})
export class OrdersModule {}
