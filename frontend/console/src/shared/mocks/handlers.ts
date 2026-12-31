import {
  type ApiErrorCode,
  chaosRunRequestSchema,
  chaosSettingsSchema,
  deadLetterSelectionSchema,
  type ServiceName,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import { delay, HttpResponse, http } from "msw";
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
import { startMockService, stopMockService } from "@/shared/mocks/services";
import { getMockTopics } from "@/shared/mocks/topics";

const REQUEST_DELAY_MS = 500;
const ERROR_STATUSES = {
  VALIDATION_ERROR: 400,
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

const readBefore = ({ url }: Request): number | undefined =>
  Number(new URL(url).searchParams.get("before")) || undefined;

const topicHandlers = [
  http.get(apiUrl("/ops/topics"), async () => {
    await delay(REQUEST_DELAY_MS);
    return HttpResponse.json(getMockTopics());
  }),
];

const respondToSelection = async (
  request: Request,
  changeSelected: (positions: number[]) => void,
) => {
  const selection = deadLetterSelectionSchema.safeParse(await request.json());
  await delay(REQUEST_DELAY_MS);
  if (!selection.success) {
    return respondWithError("VALIDATION_ERROR");
  }

  changeSelected(selection.data.positions);
  return respondWithNothing();
};

const deadLetterHandlers = [
  http.get(apiUrl("/ops/dead-letters"), async ({ request }) => {
    await delay(REQUEST_DELAY_MS);
    return HttpResponse.json(getMockDeadLetters(readBefore(request)));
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
  if (!service.success) {
    return respondWithError("NOT_FOUND");
  }

  changeService(service.data);
  return respondWithNothing();
};

const chaosHandlers = [
  http.get(apiUrl("/ops/chaos"), () => HttpResponse.json(getMockChaos())),
  http.put(apiUrl("/ops/chaos/settings"), async ({ request }) => {
    const settings = chaosSettingsSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
    if (!settings.success) {
      return respondWithError("VALIDATION_ERROR");
    }

    changeMockChaosSettings(settings.data);
    return respondWithNothing();
  }),
  http.post(apiUrl("/ops/chaos/runs"), async ({ request }) => {
    const run = chaosRunRequestSchema.safeParse(await request.json());
    await delay(REQUEST_DELAY_MS);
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
  ...topicHandlers,
  ...deadLetterHandlers,
  ...chaosHandlers,
];
