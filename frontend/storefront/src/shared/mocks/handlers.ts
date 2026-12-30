import {
  type ApiErrorCode,
  createOrderRequestSchema,
  IDEMPOTENCY_KEY_HEADER,
  type LiveUpdateName,
  loginRequestSchema,
  registerRequestSchema,
} from "@eshop/shared/contracts";
import { delay, HttpResponse, http, sse } from "msw";
import {
  endMockSession,
  getSignedInCustomer,
  getSignedInEmail,
  loginMockUser,
  refreshMockSession,
  registerMockUser,
} from "@/shared/mocks/auth";
import { streamMockUpdates } from "@/shared/mocks/live-updates";
import {
  createMockOrder,
  getMockOrders,
  getMockProducts,
} from "@/shared/mocks/orders";

const REQUEST_DELAY_MS = 800;
const ERROR_STATUSES = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
} as const satisfies Partial<Record<ApiErrorCode, number>>;

const orderIdsByKey = new Map<string, string>();

const apiUrl = (path: string) => `${process.env.NEXT_PUBLIC_API_URL}${path}`;

const respondWithError = (code: keyof typeof ERROR_STATUSES) =>
  HttpResponse.json(
    { code, message: code, correlationId: "mock-correlation-id" },
    { status: ERROR_STATUSES[code] },
  );

const respondWithNothing = () => new HttpResponse(null, { status: 204 });

const authHandlers = [
  http.post(apiUrl("/auth/register"), async ({ request }) => {
    const registration = registerRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!registration.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    const customer = await registerMockUser(registration.data);
    return customer
      ? HttpResponse.json(customer, { status: 201 })
      : respondWithError("EMAIL_TAKEN");
  }),
  http.post(apiUrl("/auth/login"), async ({ request }) => {
    const credentials = loginRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!credentials.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    const customer = await loginMockUser(credentials.data);
    return customer
      ? HttpResponse.json(customer)
      : respondWithError("INVALID_CREDENTIALS");
  }),
  http.post(apiUrl("/auth/refresh"), () =>
    refreshMockSession()
      ? respondWithNothing()
      : respondWithError("UNAUTHORIZED"),
  ),
  http.post(apiUrl("/auth/logout"), () => {
    endMockSession();
    return respondWithNothing();
  }),
  http.get(apiUrl("/profile"), async () => {
    const customer = await getSignedInCustomer();
    return customer
      ? HttpResponse.json(customer)
      : respondWithError("UNAUTHORIZED");
  }),
];

const orderHandlers = [
  http.get(apiUrl("/orders"), () => {
    const email = getSignedInEmail();
    return email
      ? HttpResponse.json(getMockOrders(email))
      : respondWithError("UNAUTHORIZED");
  }),
  http.get(apiUrl("/orders/:orderId"), ({ params }) => {
    const email = getSignedInEmail();
    if (!email) {
      return respondWithError("UNAUTHORIZED");
    }

    const order = getMockOrders(email).find(({ id }) => id === params.orderId);
    return order ? HttpResponse.json(order) : respondWithError("NOT_FOUND");
  }),
  http.post(apiUrl("/orders"), async ({ request }) => {
    const email = getSignedInEmail();
    if (!email) {
      return respondWithError("UNAUTHORIZED");
    }

    const key = request.headers.get(IDEMPOTENCY_KEY_HEADER);
    const order = createOrderRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!key || !order.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    const orderId =
      orderIdsByKey.get(key) ?? createMockOrder(email, order.data);
    orderIdsByKey.set(key, orderId);
    return HttpResponse.json({ orderId }, { status: 201 });
  }),
];

export const handlers = [
  sse<Record<LiveUpdateName, object>>(apiUrl("/live-updates"), ({ client }) => {
    streamMockUpdates((event, data) => client.send({ event, data }));
  }),
  http.get(apiUrl("/products"), () => HttpResponse.json(getMockProducts())),
  ...authHandlers,
  ...orderHandlers,
];
