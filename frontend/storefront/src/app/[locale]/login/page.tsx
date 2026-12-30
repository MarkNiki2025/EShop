import { getReturnPath } from "@/features/auth/model/return-path";
import { LoginScreen } from "@/screens/login/LoginScreen";

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/login">) {
  const { next } = await searchParams;
  return <LoginScreen returnPath={getReturnPath(next)} />;
}
