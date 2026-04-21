import { Module } from '@nestjs/common';
import { BROKER_TOKEN, RabbitMQBroker } from '@shopflow/shared';
import { PaymentService } from './payment.service';

@Module({
  providers: [
    PaymentService,
    {
      provide: BROKER_TOKEN,
      useFactory: () => new RabbitMQBroker(process.env.RABBITMQ_URL!),
    }
  ],
})
export class PaymentModule {}