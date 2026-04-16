import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BROKER_TOKEN, InMemoryBroker } from '@shopflow/shared';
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
      useClass: InMemoryBroker,
    },
  ],
})
export class OrdersModule {}
