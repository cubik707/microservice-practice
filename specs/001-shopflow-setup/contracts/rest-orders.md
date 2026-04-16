# Contract: Order Service REST API

**Service**: Order Service (NestJS)
**Base URL**: `http://localhost:3001` (local dev)
**Auth**: None (Phase 1)

---

## GET /health

Returns service health status.

**Response 200**:
```json
{ "status": "ok" }
```

---

## GET /orders/:id

Retrieves current order status by ID.

**Path params**:
- `id` — UUID of the order

**Response 200**:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "productId": "64a1f2e3b4c5d6e7f8a9b0c1",
  "productName": "Laptop Pro 15",
  "quantity": 2,
  "unitPrice": 1299.99,
  "totalPrice": 2599.98,
  "status": "confirmed",
  "correlationId": "7f3c2d11-8a4b-4e9f-b123-456789abcdef",
  "failureReason": null,
  "createdAt": "2026-04-16T10:30:00.000Z",
  "updatedAt": "2026-04-16T10:30:02.500Z"
}
```

**Response 404**:
```json
{ "statusCode": 404, "message": "Order not found" }
```

---

## POST /orders

Places a new order. Acknowledges immediately; processing is asynchronous.

**Request body**:
```json
{
  "productId": "64a1f2e3b4c5d6e7f8a9b0c1",
  "quantity": 2
}
```

**Validation**:
- `productId`: required, non-empty string
- `quantity`: required, integer ≥ 1

**Response 201** (within 1 second):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "processing",
  "correlationId": "7f3c2d11-8a4b-4e9f-b123-456789abcdef",
  "createdAt": "2026-04-16T10:30:00.000Z"
}
```

**Response 400** (validation failure):
```json
{
  "statusCode": 400,
  "message": ["quantity must be a positive integer"],
  "error": "Bad Request"
}
```

**Response 422** (insufficient stock):
```json
{
  "statusCode": 422,
  "message": "Insufficient stock for product 64a1f2e3b4c5d6e7f8a9b0c1"
}
```

**Side effects** (async, not reflected in response):
1. Publishes `order.created` event via IBroker
2. Simulates inventory reservation
3. Simulates payment (configurable delay + success rate)
4. Publishes `payment.completed` or `payment.failed`
5. Publishes `order.confirmed` or `order.failed`
6. Updates order status in database

---

## Error format (all endpoints)

```json
{
  "statusCode": number,
  "message": string | string[],
  "error": string
}
```
