import * as amqp from 'amqplib';
import { IBroker, BrokerEvent } from './IBroker';
import { EXCHANGE_NAME, EXCHANGE_TYPE } from './RabbitMQBroker.config';



export class RabbitMQBroker implements IBroker {
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;

  constructor(private readonly url: string) {}

  async connect(): Promise<void> {
    // 1. Open a TCP connection to RabbitMQ
    this.connection = await amqp.connect(this.url);

    // 2. Open a channel — a lightweight virtual connection inside the TCP connection.
    //    All operations (publish, consume, declare) happen on a channel.
    this.channel = await this.connection.createChannel();

    // 3. Declare the exchange. "topic" type lets us route by routing key patterns.
    //    durable: true — the exchange survives RabbitMQ restarts.
    await this.channel.assertExchange(EXCHANGE_NAME, EXCHANGE_TYPE, { durable: true });
  }

  async disconnect(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  async publish<T extends BrokerEvent>(event: T): Promise<void> {
    if (!this.channel) throw new Error('Broker not connected');

    // Convert the event object to a Buffer (RabbitMQ sends raw bytes)
    const content = Buffer.from(JSON.stringify(event));

    // Publish to the exchange using the eventType as the routing key.
    // persistent: true — message survives RabbitMQ restarts.
    this.channel.publish(EXCHANGE_NAME, event.eventType, content, { persistent: true });
  }

  async subscribe<T extends BrokerEvent>(
    eventType: string,
    handler: (event: T) => Promise<void>,
  ): Promise<void> {
    if (!this.channel) throw new Error('Broker not connected');

    // Declare a queue named after the event type.
    // durable: true — the queue survives RabbitMQ restarts.
    await this.channel.assertQueue(eventType, { durable: true });

    // Bind the queue to the exchange with the eventType as routing key.
    // This tells RabbitMQ: "deliver messages with routing key 'order.created'
    // to the queue named 'order.created'".
    await this.channel.bindQueue(eventType, EXCHANGE_NAME, eventType);

    // Start consuming messages from the queue.
    await this.channel.consume(eventType, async (msg) => {
      if (!msg) return;

      try {
        const event = JSON.parse(msg.content.toString()) as T;
        await handler(event);

        // ack — tell RabbitMQ the message was processed successfully.
        // RabbitMQ will remove it from the queue.
        this.channel!.ack(msg);
      } catch {
        // nack — tell RabbitMQ the message failed.
        // requeue: false — discard it instead of retrying infinitely.
        this.channel!.nack(msg, false, false);
      }
    });
  }
}
