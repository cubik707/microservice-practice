import { Order } from '../order.entity';

export class OrderResponseDto {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: string;
  correlationId: string;
  failureReason: string | null;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(order: Order): OrderResponseDto {
    const dto = new OrderResponseDto();
    dto.id = order.id;
    dto.productId = order.productId;
    dto.productName = order.productName;
    dto.quantity = order.quantity;
    dto.unitPrice = Number(order.unitPrice);
    dto.totalPrice = Number(order.totalPrice);
    dto.status = order.status;
    dto.correlationId = order.correlationId;
    dto.failureReason = order.failureReason;
    dto.createdAt = order.createdAt;
    dto.updatedAt = order.updatedAt;
    return dto;
  }
}
