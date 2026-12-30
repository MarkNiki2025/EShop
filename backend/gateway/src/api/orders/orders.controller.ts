import type { CreateOrderResponse, Order } from "@eshop/shared/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { CurrentUserId } from "@/common/decorators/current-user.decorator.js";
import { IdempotencyKey } from "@/common/decorators/idempotency-key.decorator.js";
import {
  RequestContext,
  type RequestSource,
} from "@/common/decorators/request-context.decorator.js";
import { AccessTokenGuard } from "@/common/guards/access-token.guard.js";
import { CREATE_ORDER_LIMIT } from "@/common/rate-limits.js";
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { OrdersService } from "./orders.service.js";

@Controller("orders")
@UseGuards(AccessTokenGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Throttle(CREATE_ORDER_LIMIT)
  @HttpCode(HttpStatus.ACCEPTED)
  async createOrder(
    @RequestContext() source: RequestSource,
    @IdempotencyKey() idempotencyKey: string,
    @Body() request: CreateOrderDto,
  ): Promise<CreateOrderResponse> {
    const orderId = await this.orders.createOrder({
      ...source,
      idempotencyKey,
      request,
    });
    return { orderId };
  }

  @Get()
  async getOrders(@CurrentUserId() userId: string): Promise<Order[]> {
    return this.orders.getOrders(userId);
  }

  @Get(":id")
  async getOrder(
    @CurrentUserId() userId: string,
    @Param("id", ParseUUIDPipe) orderId: string,
  ): Promise<Order> {
    return this.orders.getOrder(userId, orderId);
  }
}
