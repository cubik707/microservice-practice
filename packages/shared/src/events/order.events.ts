import { BrokerEvent } from '../broker/IBroker';

export interface OrderCreatedEvent extends BrokerEvent {
  eventType: 'order.created';
  payload: {
    orderId: string;
    productId: string;
    productName: string;
    quantity: number;
    totalPrice: number;
  };
}

export interface OrderProcessingEvent extends BrokerEvent {
  eventType: 'order.processing';
  payload: {
    orderId: string;
    totalPrice: number;
  };
}

export interface PaymentCompletedEvent extends BrokerEvent {
  eventType: 'payment.completed';
  payload: {
    orderId: string;
    amountPaid: number;
  };
}

export interface PaymentFailedEvent extends BrokerEvent {
  eventType: 'payment.failed';
  payload: {
    orderId: string;
    reason: string;
  };
}

export interface OrderConfirmedEvent extends BrokerEvent {
  eventType: 'order.confirmed';
  payload: {
    orderId: string;
  };
}

export interface OrderFailedEvent extends BrokerEvent {
  eventType: 'order.failed';
  payload: {
    orderId: string;
    failureReason: string;
  };
}
