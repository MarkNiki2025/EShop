import {
  type EventType,
  eventProducers,
  type KafkaMessageFilters,
  type ServiceName,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import {
  parseAsBoolean,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { useCallback, useMemo } from "react";
import { useDebounce } from "use-debounce";

const SEARCH_DELAY_MS = 300;

export const EVENT_TYPES = Object.keys(eventProducers) as EventType[];

const filterParsers = {
  service: parseAsStringLiteral(serviceNameSchema.options),
  type: parseAsStringLiteral(EVENT_TYPES),
  correlationId: parseAsString.withDefault(""),
  errorsOnly: parseAsBoolean.withDefault(false),
};

export type EventsFilterValues = {
  service: ServiceName | null;
  type: EventType | null;
  correlationId: string;
  errorsOnly: boolean;
};

type EventsFilters = {
  values: EventsFilterValues;
  filters: KafkaMessageFilters;
  changeFilters: (changes: Partial<EventsFilterValues>) => void;
  resetFilters: () => void;
};

export function useEventsFilters(): EventsFilters {
  const [values, setValues] = useQueryStates(filterParsers);
  const { service, type, errorsOnly } = values;
  const [correlationId] = useDebounce(
    values.correlationId.trim(),
    SEARCH_DELAY_MS,
  );

  const filters = useMemo<KafkaMessageFilters>(
    () => ({
      service: service ?? undefined,
      type: type ?? undefined,
      correlationId: correlationId || undefined,
      errorsOnly: errorsOnly || undefined,
    }),
    [service, type, correlationId, errorsOnly],
  );

  const changeFilters = useCallback(
    (changes: Partial<EventsFilterValues>) => void setValues(changes),
    [setValues],
  );
  const resetFilters = useCallback(() => void setValues(null), [setValues]);

  return { values, filters, changeFilters, resetFilters };
}
