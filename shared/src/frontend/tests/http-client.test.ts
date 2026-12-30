import type { ApiErrorCode } from "@eshop/shared/contracts";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHttpClient } from "../http-client";

const API_URL = "http://api.test";
const httpClient = createHttpClient({
  baseURL: API_URL,
  refreshPath: "/auth/refresh",
});

const session = { isAccessValid: false, isRefreshValid: true, refreshes: 0 };

const respondWithError = (code: ApiErrorCode) =>
  HttpResponse.json(
    { code, message: code, correlationId: "test" },
    { status: 401 },
  );

const server = setupServer(
  http.get(`${API_URL}/orders`, () =>
    session.isAccessValid
      ? HttpResponse.json([])
      : respondWithError("UNAUTHORIZED"),
  ),
  http.post(`${API_URL}/auth/login`, () =>
    respondWithError("INVALID_CREDENTIALS"),
  ),
  http.post(`${API_URL}/auth/refresh`, () => {
    session.refreshes += 1;
    session.isAccessValid = session.isRefreshValid;
    return session.isRefreshValid
      ? new HttpResponse(null, { status: 204 })
      : respondWithError("UNAUTHORIZED");
  }),
);

describe("httpClient", () => {
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterAll(() => server.close());
  beforeEach(() => {
    Object.assign(session, {
      isAccessValid: false,
      isRefreshValid: true,
      refreshes: 0,
    });
  });

  it("refreshes an expired token once for several requests", async () => {
    const responses = await Promise.all([
      httpClient.get("/orders"),
      httpClient.get("/orders"),
      httpClient.get("/orders"),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(session.refreshes).toBe(1);
  });

  it("returns the 401 when the refresh token is not valid either", async () => {
    session.isRefreshValid = false;

    await expect(httpClient.get("/orders")).rejects.toMatchObject({
      response: { status: 401, data: { code: "UNAUTHORIZED" } },
    });
    expect(session.refreshes).toBe(1);
  });

  it("does not refresh after a wrong password", async () => {
    await expect(httpClient.post("/auth/login")).rejects.toMatchObject({
      response: { data: { code: "INVALID_CREDENTIALS" } },
    });
    expect(session.refreshes).toBe(0);
  });
});
