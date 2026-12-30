import type { KafkaMessage } from "@eshop/shared/contracts";
import { createColumnHelper, tableFeatures } from "@tanstack/react-table";
import { ShortId } from "@/components/ShortId/ShortId";
import { formatTime } from "@/shared/lib/format-time";

export const features = tableFeatures({});

const helper = createColumnHelper<typeof features, KafkaMessage>();

function describeNotes({ isDuplicate, error }: KafkaMessage): string {
  return [isDuplicate && "дублікат", error].filter(Boolean).join(", ");
}

export const createColumns = (
  onCorrelationSelect: (correlationId: string) => void,
) =>
  helper.columns([
    helper.accessor(({ receivedAt }) => formatTime(receivedAt), {
      id: "time",
      header: "Час",
    }),
    helper.accessor(({ event }) => event?.type ?? "не прочитано", {
      id: "type",
      header: "Подія",
    }),
    helper.accessor(({ service }) => service ?? "невідомий", {
      id: "service",
      header: "Сервіс",
    }),
    helper.accessor(({ event }) => event?.correlationId, {
      id: "correlationId",
      header: "correlationId",
      cell: ({ getValue }) => {
        const correlationId = getValue();
        return correlationId ? (
          <ShortId
            id={correlationId}
            selectLabel="Показати лише цей correlationId"
            onSelect={onCorrelationSelect}
          />
        ) : null;
      },
    }),
    helper.accessor("topic", { header: "Топік" }),
    helper.accessor(({ partition, offset }) => `${partition} / ${offset}`, {
      id: "location",
      header: "Партиція / offset",
    }),
    helper.accessor(describeNotes, { id: "notes", header: "Примітки" }),
  ]);
