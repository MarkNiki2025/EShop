import {
  type ApiErrorCode,
  chaosRunRequestSchema,
  chaosSettingsSchema,
  deadLetterSelectionSchema,
  type KafkaMessageFilters,
  kafkaMessageFiltersSchema,
  loginRequestSchema,
  type ServiceName,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import { delay, HttpResponse, http } from "msw";
import {
  endMockSession,
  getSignedInOperator,
  loginMockOperator,
  refreshMockSession,
} from "@/shared/mocks/auth";
import {
  changeMockChaosSettings,
  getMockChaos,
  startMockRun,
} from "@/shared/mocks/chaos";
import {
  discardMockDeadLetters,
  getMockDeadLetters,
  replayMockDeadLetters,
} from "@/shared/mocks/dead-letters";
import {
  getMockMessages,
  streamMockMessages,
} from "@/shared/mocks/kafka-messages";
import { getMockOrders, getMockOrderTrace } from "@/shared/mocks/orders";
import {
  getMockServices,
  startMockService,
  stopMockService,
  streamMockServices,
} from "@/shared/mocks/services";
import { streamEvents } from "@/shared/mocks/stream-events";
import { getMockTopics } from "@/shared/mocks/topics";

const REQUEST_DELAY_MS = 500;
const ERROR_STATUSES = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  INVALID_CREDENTIALS: 401,
  NOT_FOUND: 404,
} as const satisfies Partial<Record<ApiErrorCode, number>>;

const apiUrl = (path: string): string =>
  `${process.env.NEXT_PUBLIC_API_URL}${path}`;

const respondWithError = (code: keyof typeof ERROR_STATUSES) =>
  HttpResponse.json(
    { code, message: code, correlationId: "mock-correlation-id" },
    { status: ERROR_STATUSES[code] },
  );

const respondWithNothing = () => new HttpResponse(null, { status: 204 });

const readFilters = ({ searchParams }: URL): KafkaMessageFilters =>
  kafkaMessageFiltersSchema.parse({
    ...Object.fromEntries(searchParams),
    errorsOnly: searchParams.get("errorsOnly") === "true",
  });

const readPosition = (
  { searchParams }: URL,
  name: "before" | "after",
): number | undefined => Number(searchParams.get(name)) || undefined;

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
  http.get(apiUrl("/ops/services/stream"), () =>
    getSignedInOperator()
      ? streamEvents("services.state", streamMockServices)
      : respondWithError("UNAUTHORIZED"),
  ),
];

const messageHandlers = [
  http.get(apiUrl("/ops/events"), async ({ request }) => {
    await delay(REQUEST_DELAY_MS);
    if (!getSignedInOperator()) {
      return respondWithError("UNAUTHORIZED");
    }

    const url = new URL(request.url);
    const page = getMockMessages(readFilters(url), {
      before: readPosition(url, "before"),
      after: readPosition(url, "after"),
    });
    return HttpResponse.json(page);
  }),
  http.get(apiUrl("/ops/events/stream"), ({ request }) => {
    const filters = readFilters(new URL(request.url));
    return getSignedInOperator()
      ? streamEvents("kafka.message", (send) =>
          streamMockMessages(filters, send),
        )
      : respondWithError("UNAUTHORIZED");
  }),
];

const orderHandlers = [
  http.get(apiUrl("/ops/orders"), async ({ request }) => {
    await delay(REQUEST_DELAY_MS);
    return getSignedInOperator()
      ? HttpResponse.json(
          getMockOrders(readPosition(new URL(request.url), "before")),
        )
      : respondWithError("UNAUTHORIZED");
  }),
  http.get(apiUrl("/ops/orders/:orderId"), async ({ params }) => {
    await delay(REQUEST_DELAY_MS);
    if (!getSignedInOperator()) {
      return respondWithError("UNAUTHORIZED");
    }

    const trace = getMockOrderTrace(String(params.orderId));
    return trace ? HttpResponse.json(trace) : respondWithError("NOT_FOUND");
  }),
];

const topicHandlers = [
  http.get(apiUrl("/ops/topics"), async () => {
    await delay(REQUEST_DELAY_MS);
    return getSignedInOperator()
      ? HttpResponse.json(getMockTopics())
      : respondWithError("UNAUTHORIZED");
  }),
];

const respondToSelection = async (
  request: Request,
  changeSelected: (positions: number[]) => void,
) => {
  const selection = deadLetterSelectionSchema.safeParse(await request.json());
  await delay(REQUEST_DELAY_MS);
  if (!getSignedInOperator()) {
    return respondWithError("UNAUTHORIZED");
  }
  if (!selection.success) {
    return respondWithError("VALIDATION_ERROR");
  }

  changeSelected(selection.data.positions);
  return respondWithNothing();
};

const deadLetterHandlers = [
  http.get(apiUrl("/ops/dead-letters"), async ({ request }) => {
    await delay(REQUEST_DELAY_MS);
    return getSignedInOperator()
      ? HttpResponse.json(
          getMockDeadLetters(readPosition(new URL(request.url), "before")),
        )
      : respondWithError("UNAUTHORIZED");
  }),
  http.post(apiUrl("/ops/dead-letters/replay"), ({ request }) =>
    respondToSelection(request, replayMockDeadLetters),
  ),
  http.post(apiUrl("/ops/dead-letters/discard"), ({ request }) =>
    respondToSelection(request, discardMockDeadLetters),
  ),
];

const respondToServiceChange = async (
  name: unknown,
  changeService: (service: ServiceName) => void,
) => {
  const service = serviceNameSchema.safeParse(name);
  await delay(REQUEST_DELAY_MS);
  if (!getSignedInOperator()) {
    return respondWithError("UNAUTHORIZED");
  }
  if (!service.success) {
    return respondWithError("NOT_FOUND");
  }

  changeService(service.data);
  return respondWithNothing();
};

const chaosHandlers = [
  http.get(apiUrl("/ops/chaos"), () =>
    getSignedInOperator()
      ? HttpResponse.json(getMockChaos())
      : respondWithError("UNAUTHORIZED"),
  ),
  http.put(apiUrl("/ops/chaos/settings"), async ({ request }) => {
    const settings = chaosSettingsSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!getSignedInOperator()) {
      return respondWithError("UNAUTHORIZED");
    }
    if (!settings.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    changeMockChaosSettings(settings.data);
    return respondWithNothing();
  }),
  http.post(apiUrl("/ops/chaos/runs"), async ({ request }) => {
    const run = chaosRunRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!getSignedInOperator()) {
      return respondWithError("UNAUTHORIZED");
    }
    if (!run.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    startMockRun(run.data);
    return respondWithNothing();
  }),
  http.post(apiUrl("/ops/chaos/services/:name/stop"), ({ params }) =>
    respondToServiceChange(params.name, stopMockService),
  ),
  http.post(apiUrl("/ops/chaos/services/:name/start"), ({ params }) =>
    respondToServiceChange(params.name, startMockService),
  ),
];

export const handlers = [
  ...authHandlers,
  ...serviceHandlers,
  ...messageHandlers,
  ...orderHandlers,
  ...topicHandlers,
  ...deadLetterHandlers,
  ...chaosHandlers,
];
