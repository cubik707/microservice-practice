import { Inject, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  BROKER_TOKEN,
  IBroker,
  generateCorrelationId,
  OrderCreatedEvent,
  OrderProcessingEvent,
  OrderConfirmedEvent,
  OrderFailedEvent,
  PaymentCompletedEvent,
  PaymentFailedEvent,
} from '@shopflow/shared';
import { Order, OrderStatus } from './order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentSimulationService } from '../payment/payment-simulation.service';
import { ProductServiceClient } from '../clients/product-service.client';

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @Inject(BROKER_TOKEN) private readonly broker: IBroker,
    private readonly paymentService: PaymentSimulationService,
    private readonly productClient: ProductServiceClient,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.broker.connect();
    await this.broker.subscribe<PaymentCompletedEvent>(
      'payment.completed',
      this.handlePaymentCompleted.bind(this),
    );
    await this.broker.subscribe<PaymentFailedEvent>(
      'payment.failed',
      this.handlePaymentFailed.bind(this),
    );
    this.logger.log('Subscribed to payment events');
  }

  async createOrder(dto: CreateOrderDto): Promise<Order> {
    const product = await this.productClient.getProduct(dto.productId);

    const correlationId = generateCorrelationId();
    const totalPrice = product.price * dto.quantity;
    const timestamp = new Date().toISOString();

    const order = this.orderRepo.create({
      productId: dto.productId,
      productName: product.name,
      quantity: dto.quantity,
      unitPrice: product.price,
      totalPrice,
      status: OrderStatus.PROCESSING,
      correlationId,
      failureReason: null,
    });

    const saved = await this.orderRepo.save(order);

    await this.broker.publish<OrderCreatedEvent>({
      eventType: 'order.created',
      correlationId,
      timestamp,
      payload: {
        orderId: saved.id,
        productId: dto.productId,
        productName: product.name,
        quantity: dto.quantity,
        totalPrice,
      },
    });

    await this.broker.publish<OrderProcessingEvent>({
      eventType: 'order.processing',
      correlationId,
      timestamp,
      payload: { orderId: saved.id },
    });

    // Fire-and-forget: payment simulation runs async
    this.paymentService
      .simulatePayment(saved.id, correlationId, totalPrice)
      .catch((err) => this.logger.error(err, 'Payment simulation error'));

    return saved;
  }

  async findById(id: string): Promise<Order> {
    const order = await this.orderRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  private async handlePaymentCompleted(event: PaymentCompletedEvent): Promise<void> {
    const { orderId } = event.payload;
    await this.orderRepo.update(orderId, { status: OrderStatus.CONFIRMED });
    this.logger.log(`Order ${orderId} confirmed`);

    await this.broker.publish<OrderConfirmedEvent>({
      eventType: 'order.confirmed',
      correlationId: event.correlationId,
      timestamp: new Date().toISOString(),
      payload: { orderId },
    });
  }

  private async handlePaymentFailed(event: PaymentFailedEvent): Promise<void> {
    const { orderId, reason } = event.payload;
    await this.orderRepo.update(orderId, {
      status: OrderStatus.FAILED,
      failureReason: reason,
    });
    this.logger.log(`Order ${orderId} failed: ${reason}`);

    await this.broker.publish<OrderFailedEvent>({
      eventType: 'order.failed',
      correlationId: event.correlationId,
      timestamp: new Date().toISOString(),
      payload: { orderId, failureReason: reason },
    });
  }
}
