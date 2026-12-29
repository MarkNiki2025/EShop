import {
  type ApiError,
  createOrderRequestSchema,
  IDEMPOTENCY_KEY_HEADER,
  type LiveUpdateName,
} from "@eshop/shared/contracts";
import { delay, HttpResponse, http, sse } from "msw";
import { streamMockUpdates } from "@/shared/mocks/live-updates";
import {
  createMockOrder,
  getMockOrders,
  getMockProducts,
} from "@/shared/mocks/orders";
import { mockProfile } from "@/shared/mocks/profile";

const apiUrl = (path: string) => `${process.env.NEXT_PUBLIC_API_URL}${path}`;

const ORDER_DELAY_MS = 800;
const orderIdsByKey = new Map<string, string>();

const validationError: ApiError = {
  code: "VALIDATION_ERROR",
  message: "Invalid order",
  correlationId: "mock-correlation-id",
};

const notFoundError: ApiError = {
  code: "NOT_FOUND",
  message: "Order not found",
  correlationId: "mock-correlation-id",
};

export const handlers = [
  sse<Record<LiveUpdateName, object>>(apiUrl("/live-updates"), ({ client }) => {
    streamMockUpdates((event, data) => client.send({ event, data }));
  }),
  http.get(apiUrl("/products"), () => HttpResponse.json(getMockProducts())),
  http.get(apiUrl("/profile"), () => HttpResponse.json(mockProfile)),
  http.get(apiUrl("/orders"), () => HttpResponse.json(getMockOrders())),
  http.get(apiUrl("/orders/:orderId"), ({ params }) => {
    const order = getMockOrders().find(({ id }) => id === params.orderId);
    return order
      ? HttpResponse.json(order)
      : HttpResponse.json(notFoundError, { status: 404 });
  }),
  http.post(apiUrl("/orders"), async ({ request }) => {
    const key = request.headers.get(IDEMPOTENCY_KEY_HEADER);
    const order = createOrderRequestSchema.safeParse(await request.json());
    await delay(ORDER_DELAY_MS);
    if (!key || !order.success) {
      return HttpResponse.json(validationError, { status: 400 });
    }

    const orderId = orderIdsByKey.get(key) ?? createMockOrder(order.data);
    orderIdsByKey.set(key, orderId);
    return HttpResponse.json({ orderId }, { status: 201 });
  }),
];
