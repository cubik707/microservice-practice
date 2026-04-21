# ShopFlow — Service Communication Flow

## Sequence Diagram

```
Client          Order Service       Product Service     PostgreSQL      RabbitMQ        Payment Service
  |                   |                   |                 |               |                  |
  |  POST /orders     |                   |                 |               |                  |
  |------------------>|                   |                 |               |                  |
  |                   |  GET /products/:id|                 |               |                  |
  |                   |------------------>|                 |               |                  |
  |                   |  { id, name,      |                 |               |                  |
  |                   |    price, stock } |                 |               |                  |
  |                   |<------------------|                 |               |                  |
  |                   |                   |                 |               |                  |
  |                   |  INSERT order (status=processing)   |               |                  |
  |                   |------------------------------------>|               |                  |
  |                   |  saved order                        |               |                  |
  |                   |<------------------------------------|               |                  |
  |                   |                   |                 |               |                  |
  |                   |  publish: order.created             |               |                  |
  |                   |-------------------------------------------------->  |                  |
  |                   |  publish: order.processing          |               |                  |
  |                   |-------------------------------------------------->  |                  |
  |                   |                   |                 |               |                  |
  |  HTTP 201         |                   |                 |               |                  |
  |  { id,            |                   |                 |               |                  |
  |    status:        |                   |                 |               |                  |
  |    "processing" } |                   |                 |               |                  |
  |<------------------|                   |                 |               |                  |
  |                   |                   |                 |               |                  |
  |                   |                   |                 |   order.processing                |
  |                   |                   |                 |               |----------------->|
  |                   |                   |                 |               |   ~500ms delay   |
  |                   |                   |                 |               |                  |
  |                   |                   |                 |               |  [80% success]   |
  |                   |                   |                 |   publish: payment.completed      |
  |                   |                   |                 |               |<-----------------|
  |                   |  payment.completed                  |               |                  |
  |                   |<--------------------------------------------------|                  |
  |                   |  UPDATE order (status=confirmed)    |               |                  |
  |                   |------------------------------------>|               |                  |
  |                   |  publish: order.confirmed           |               |                  |
  |                   |-------------------------------------------------->  |                  |
  |                   |                   |                 |               |                  |
  |                   |                   |                 |               |  [20% failure]   |
  |                   |                   |                 |   publish: payment.failed         |
  |                   |                   |                 |               |<-----------------|
  |                   |  payment.failed                     |               |                  |
  |                   |<--------------------------------------------------|                  |
  |                   |  UPDATE order (status=failed)       |               |                  |
  |                   |------------------------------------>|               |                  |
  |                   |  publish: order.failed              |               |                  |
  |                   |-------------------------------------------------->  |                  |
  |                   |                   |                 |               |                  |
  |  GET /orders/:id  |                   |                 |               |                  |
  |------------------>|                   |                 |               |                  |
  |                   |  SELECT order                       |               |                  |
  |                   |------------------------------------>|               |                  |
  |                   |<------------------------------------|               |                  |
  |  { status:        |                   |                 |               |                  |
  |  "confirmed"      |                   |                 |               |                  |
  |  or "failed" }    |                   |                 |               |                  |
  |<------------------|                   |                 |               |                  |
```

## RabbitMQ Queues

```
Exchange: shopflow (topic)
|
|-- order.created      consumed by: nobody (available for future services e.g. audit log)
|-- order.processing   consumed by: Payment Service
|-- payment.completed  consumed by: Order Service
|-- payment.failed     consumed by: Order Service
|-- order.confirmed    consumed by: nobody (available for future services e.g. notifications)
|-- order.failed       consumed by: nobody (available for future services e.g. notifications)
```

## Communication Protocols

```
Order Service  -->  Product Service   : HTTP (synchronous, blocking)
Order Service  -->  RabbitMQ          : AMQP publish
Payment Service --> RabbitMQ          : AMQP publish
RabbitMQ       -->  Order Service     : AMQP subscribe (payment.completed, payment.failed)
RabbitMQ       -->  Payment Service   : AMQP subscribe (order.processing)
```

## Notes

- `POST /orders` returns immediately with `status: "processing"` — payment is async
- Payment simulation runs after ~500ms delay (configurable via PAYMENT_SIMULATION_DELAY_MS)
- Payment succeeds 80% of the time (configurable via PAYMENT_SIMULATION_SUCCESS_RATE)
- Poll `GET /orders/:id` after ~1s to see the final status
- Product Service is read-only — it serves product data but does not participate in the order event flow
