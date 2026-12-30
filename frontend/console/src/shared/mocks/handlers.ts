import { type ApiErrorCode, loginRequestSchema } from "@eshop/shared/contracts";
import { delay, HttpResponse, http, sse } from "msw";
import {
  endMockSession,
  getSignedInOperator,
  loginMockOperator,
  refreshMockSession,
} from "@/shared/mocks/auth";
import {
  getMockServices,
  stopMockServicesStream,
  streamMockServices,
} from "@/shared/mocks/services";

const REQUEST_DELAY_MS = 500;
const ERROR_STATUSES = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
} as const satisfies Partial<Record<ApiErrorCode, number>>;

const apiUrl = (path: string): string =>
  `${process.env.NEXT_PUBLIC_API_URL}${path}`;

const respondWithError = (code: keyof typeof ERROR_STATUSES) =>
  HttpResponse.json(
    { code, message: code, correlationId: "mock-correlation-id" },
    { status: ERROR_STATUSES[code] },
  );

const respondWithNothing = () => new HttpResponse(null, { status: 204 });

const authHandlers = [
  http.post(apiUrl("/ops/auth/login"), async ({ request }) => {
    const credentials = loginRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!credentials.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    const operator = loginMockOperator(credentials.data);
    return operator
      ? HttpResponse.json(operator)
      : respondWithError("INVALID_CREDENTIALS");
  }),
  http.post(apiUrl("/ops/auth/refresh"), () =>
    refreshMockSession()
      ? respondWithNothing()
      : respondWithError("UNAUTHORIZED"),
  ),
  http.post(apiUrl("/ops/auth/logout"), () => {
    endMockSession();
    stopMockServicesStream();
    return respondWithNothing();
  }),
  http.get(apiUrl("/ops/profile"), () => {
    const operator = getSignedInOperator();
    return operator
      ? HttpResponse.json(operator)
      : respondWithError("UNAUTHORIZED");
  }),
];

const serviceHandlers = [
  http.get(apiUrl("/ops/services"), () =>
    getSignedInOperator()
      ? HttpResponse.json(getMockServices())
      : respondWithError("UNAUTHORIZED"),
  ),
  sse<{ "services.state": object }>(
    apiUrl("/ops/services/stream"),
    ({ client }) => {
      streamMockServices((services) =>
        client.send({ event: "services.state", data: services }),
      );
    },
  ),
];

export const handlers = [...authHandlers, ...serviceHandlers];
