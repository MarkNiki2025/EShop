import {
  type Customer,
  customerSchema,
  type LoginRequest,
  type RegisterRequest,
} from "@eshop/shared/contracts";
import { z } from "zod";

const USERS_KEY = "mock-users";
const SESSION_KEY = "mock-session";
const ACCESS_LIFETIME_MS = 60_000;

const userSchema = customerSchema.extend({ passwordHash: z.string() });
const sessionSchema = z.object({
  email: z.string(),
  accessExpiresAt: z.number(),
});

type MockUser = z.infer<typeof userSchema>;

const demoAccount: RegisterRequest = {
  name: "Олена Тестова",
  email: "olena@example.com",
  phone: "+380501234567",
  address: "Київ, вул. Прикладна, 1",
  password: "demo-password",
};

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function toUser({
  password,
  ...customer
}: RegisterRequest): Promise<MockUser> {
  return { ...customer, passwordHash: await hashPassword(password) };
}

async function readUsers(): Promise<MockUser[]> {
  const saved = localStorage.getItem(USERS_KEY);
  return saved
    ? z.array(userSchema).parse(JSON.parse(saved))
    : [await toUser(demoAccount)];
}

function readSession(): z.infer<typeof sessionSchema> | undefined {
  const saved = localStorage.getItem(SESSION_KEY);
  return saved ? sessionSchema.parse(JSON.parse(saved)) : undefined;
}

function saveSession(email: string): void {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ email, accessExpiresAt: Date.now() + ACCESS_LIFETIME_MS }),
  );
}

export async function registerMockUser(
  request: RegisterRequest,
): Promise<Customer | undefined> {
  const users = await readUsers();
  if (users.some(({ email }) => email === request.email)) {
    return undefined;
  }

  const user = await toUser(request);
  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
  saveSession(user.email);
  return customerSchema.parse(user);
}

export async function loginMockUser({
  email,
  password,
}: LoginRequest): Promise<Customer | undefined> {
  const passwordHash = await hashPassword(password);
  const user = (await readUsers()).find(
    (candidate) =>
      candidate.email === email && candidate.passwordHash === passwordHash,
  );
  if (!user) {
    return undefined;
  }

  saveSession(user.email);
  return customerSchema.parse(user);
}

export function refreshMockSession(): boolean {
  const session = readSession();
  if (session) {
    saveSession(session.email);
  }
  return session !== undefined;
}

export function endMockSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getSignedInEmail(): string | undefined {
  const session = readSession();
  return session && session.accessExpiresAt > Date.now()
    ? session.email
    : undefined;
}

export async function getSignedInCustomer(): Promise<Customer | undefined> {
  const signedInEmail = getSignedInEmail();
  const user = (await readUsers()).find(({ email }) => email === signedInEmail);
  return user && customerSchema.parse(user);
}
