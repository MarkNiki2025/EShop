import type { Metadata } from "next";
import { TopicsScreen } from "@/screens/topics/TopicsScreen";

export const metadata: Metadata = { title: "Топіки" };

export default function Page() {
  return <TopicsScreen />;
}
