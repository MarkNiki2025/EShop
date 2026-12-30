const ONE_MINUTE_MS = 60_000;

export const DEFAULT_LIMIT = { ttl: ONE_MINUTE_MS, limit: 120 };
export const SIGN_IN_LIMIT = { default: { ttl: ONE_MINUTE_MS, limit: 10 } };
export const CREATE_ORDER_LIMIT = {
  default: { ttl: ONE_MINUTE_MS, limit: 10 },
};
