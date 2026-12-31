import type { OrderSummariesPage, OrderTrace } from "@eshop/shared/contracts";
import {
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Query,
} from "@nestjs/common";
import { OrdersQueryDto } from "./dto/orders-query.dto.js";
import { OrdersService } from "./orders.service.js";

const orderIdPipe = new ParseUUIDPipe({
  errorHttpStatusCode: HttpStatus.NOT_FOUND,
});

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  async getPage(
    @Query() { before }: OrdersQueryDto,
  ): Promise<OrderSummariesPage> {
    return this.orders.getPage(before);
  }

  @Get(":id")
  async getTrace(@Param("id", orderIdPipe) id: string): Promise<OrderTrace> {
    return this.orders.getTrace(id.toLowerCase());
  }
}
