import { getReturnPath } from "@eshop/shared/frontend";
import { RegisterScreen } from "@/screens/register/RegisterScreen";

export default async function Page({
  searchParams,
}: PageProps<"/[locale]/register">) {
  const { next } = await searchParams;
  return <RegisterScreen returnPath={getReturnPath(next)} />;
}
