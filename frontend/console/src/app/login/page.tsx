import { getReturnPath } from "@eshop/shared/frontend";
import type { Metadata } from "next";
import { LoginScreen } from "@/screens/login/LoginScreen";

export const metadata: Metadata = { title: "Вхід" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <LoginScreen returnPath={getReturnPath(next)} />;
}
