import { getReturnPath } from "@eshop/shared/frontend";
import { LoginScreen } from "@/screens/login/LoginScreen";

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/login">) {
  const { next } = await searchParams;
  return <LoginScreen returnPath={getReturnPath(next)} />;
}
