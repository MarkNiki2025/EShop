import type { LoginRequest, Operator } from "@eshop/shared/contracts";

const SESSION_KEY = "mock-operator-access-expires-at";
const ACCESS_LIFETIME_MS = 60_000;

const demoCredentials: LoginRequest = {
  email: "operator@example.com",
  password: "demo-password",
};

const demoOperator: Operator = {
  name: "Оператор",
  email: demoCredentials.email,
};

export function loginMockOperator({
  email,
  password,
}: LoginRequest): Operator | undefined {
  const isKnown =
    email === demoCredentials.email && password === demoCredentials.password;
  if (!isKnown) {
    return undefined;
  }

  saveSession();
  return demoOperator;
}

export function refreshMockSession(): boolean {
  const hasSession = localStorage.getItem(SESSION_KEY) !== null;
  if (hasSession) {
    saveSession();
  }
  return hasSession;
}

export function endMockSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getSignedInOperator(): Operator | undefined {
  const accessExpiresAt = Number(localStorage.getItem(SESSION_KEY));
  return accessExpiresAt > Date.now() ? demoOperator : undefined;
}

function saveSession(): void {
  localStorage.setItem(SESSION_KEY, String(Date.now() + ACCESS_LIFETIME_MS));
}
