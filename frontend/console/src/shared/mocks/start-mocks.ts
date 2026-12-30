export const mocksEnabled =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_API_MOCKS === "true";

let startPromise: Promise<unknown> | undefined;

export function startMocks() {
  if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
    startPromise ??= import("@/shared/mocks/browser").then(({ worker }) =>
      worker.start({ onUnhandledFrame: "bypass" }),
    );
  }
  return startPromise ?? Promise.resolve();
}
