import type { CreateOrderRequest, Order } from "@eshop/shared/contracts";
import { createEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { ApiException } from "@/common/filters/api.exception.js";
import type { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { isUniqueViolation } from "@/infra/prisma/unique-violation.js";
import { calculateTotal } from "./order.domain.js";

const MAX_TOTAL = 2_147_483_647;
const withItems = { items: { orderBy: { id: "asc" } } } as const;

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;

export interface NewOrder {
  userId: string;
  idempotencyKey: string;
  correlationId: string;
  request: CreateOrderRequest;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  async createOrder(newOrder: NewOrder): Promise<string> {
    const existingId = await this.findOrderIdByKey(newOrder);
    if (existingId) return existingId;

    try {
      return await this.saveOrder(newOrder);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const savedId = await this.findOrderIdByKey(newOrder);
      if (!savedId) throw error;
      return savedId;
    }
  }

  async getOrders(userId: string): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: withItems,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return orders.map(toOrder);
  }

  async getOrder(userId: string, orderId: string): Promise<Order> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: withItems,
    });
    if (!order) throw new ApiException("NOT_FOUND", "Order is not found");
    return toOrder(order);
  }

  private async findOrderIdByKey({
    userId,
    idempotencyKey,
  }: NewOrder): Promise<string | undefined> {
    const order = await this.prisma.order.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
      select: { id: true },
    });
    return order?.id;
  }

  private async saveOrder(newOrder: NewOrder): Promise<string> {
    const { userId, idempotencyKey, correlationId, request } = newOrder;
    const items = await this.priceItems(request.items);
    const total = calculateTotal(items);
    if (total > MAX_TOTAL) {
      throw new ApiException("VALIDATION_ERROR", "Order total is too large");
    }

    return this.prisma.$transaction(async (transaction) => {
      const { id: orderId } = await transaction.order.create({
        data: { userId, idempotencyKey, total, items: { create: items } },
      });
      const createOrder = createEvent(
        "CreateOrder",
        { orderId, ...request },
        { correlationId },
      );
      await this.outbox.add(transaction, orderId, createOrder);
      return orderId;
    });
  }

  private async priceItems(
    items: CreateOrderRequest["items"],
  ): Promise<Order["items"]> {
    const products = await this.prisma.product.findMany({
      where: { id: { in: items.map(({ productId }) => productId) } },
    });
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );
    return items.map(({ productId, quantity }) => {
      const product = productsById.get(productId);
      if (!product) {
        throw new ApiException("VALIDATION_ERROR", "Product does not exist");
      }
      return { productId, quantity, name: product.name, price: product.price };
    });
  }
}

function toOrder(order: OrderWithItems): Order {
  const { id, createdAt, total, status, cancelReason, paymentUrl } = order;
  const { isStockReturned, isRefunded } = order;
  return {
    id,
    createdAt: createdAt.toISOString(),
    items: order.items.map(({ productId, name, price, quantity }) => ({
      productId,
      name,
      price,
      quantity,
    })),
    total,
    status,
    cancelReason,
    isStockReturned,
    isRefunded,
    ...(status === "payment" && paymentUrl ? { paymentUrl } : {}),
  };
}
