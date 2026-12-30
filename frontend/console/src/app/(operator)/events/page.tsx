import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsScreen } from "@/screens/events/EventsScreen";

export const metadata: Metadata = { title: "Події" };

export default function Page() {
  return (
    <Suspense>
      <EventsScreen />
    </Suspense>
  );
}
