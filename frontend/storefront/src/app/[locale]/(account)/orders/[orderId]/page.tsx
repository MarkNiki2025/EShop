import { OrderScreen } from "@/screens/order/OrderScreen";

export default async function Page({
  params,
}: PageProps<"/[locale]/orders/[orderId]">) {
  const { orderId } = await params;
  return <OrderScreen orderId={orderId} />;
}
