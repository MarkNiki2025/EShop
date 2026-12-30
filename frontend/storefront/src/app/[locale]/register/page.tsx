import { getReturnPath } from "@/features/auth/model/return-path";
import { RegisterScreen } from "@/screens/register/RegisterScreen";

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/register">) {
  const { next } = await searchParams;
  return <RegisterScreen returnPath={getReturnPath(next)} />;
}
