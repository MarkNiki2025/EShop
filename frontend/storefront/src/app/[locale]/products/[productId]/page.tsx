import { ProductScreen } from "@/screens/product/ProductScreen";

export default async function Page({
  params,
}: PageProps<"/[locale]/products/[productId]">) {
  const { productId } = await params;
  return <ProductScreen productId={productId} />;
}
