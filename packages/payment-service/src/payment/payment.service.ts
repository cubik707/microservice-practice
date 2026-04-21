import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { OrderProcessingEvent } from '@shopflow/shared'; 
import {
  BROKER_TOKEN,
  IBroker,
  PaymentCompletedEvent,
  PaymentFailedEvent,
} from '@shopflow/shared';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);
  private readonly delayMs: number;
  private readonly successRate: number;

  constructor(@Inject(BROKER_TOKEN) private readonly broker: IBroker) {
    this.delayMs = parseInt(process.env.PAYMENT_SIMULATION_DELAY_MS ?? '500', 10);
    this.successRate = parseFloat(process.env.PAYMENT_SIMULATION_SUCCESS_RATE ?? '0.8');
  }

  async onModuleInit(): Promise<void> {
    await this.broker.connect();
    await this.broker.subscribe<OrderProcessingEvent>(
     'order.processing',
      async (event) => {
        await this.simulatePayment(
          event.payload.orderId,
          event.correlationId,
          event.payload.totalPrice
        );
      }
    );
    this.logger.log('Subscribed to order.processing');
  }

  async simulatePayment(
    orderId: string,
    correlationId: string,
    amount: number,
  ): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));

    const success = Math.random() < this.successRate;
    const timestamp = new Date().toISOString();

    if (success) {
      this.logger.log(`Payment succeeded for order ${orderId}`);
      await this.broker.publish<PaymentCompletedEvent>({
        eventType: 'payment.completed',
        correlationId,
        timestamp,
        payload: { orderId, amountPaid: amount },
      });
    } else {
      this.logger.log(`Payment failed for order ${orderId}`);
      await this.broker.publish<PaymentFailedEvent>({
        eventType: 'payment.failed',
        correlationId,
        timestamp,
        payload: { orderId, reason: 'Payment declined by processor' },
      });
    }
  }
}