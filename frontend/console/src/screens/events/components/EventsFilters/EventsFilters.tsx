import { serviceNameSchema } from "@eshop/shared/contracts";
import { Button, TextField } from "@eshop/shared/frontend";
import { SelectField } from "@/components/ui/SelectField/SelectField";
import {
  EVENT_TYPES,
  type EventsFilterValues,
} from "@/features/events-feed/model/useEventsFilters";
import styles from "./EventsFilters.module.scss";

type EventsFiltersProps = {
  values: EventsFilterValues;
  onChange: (changes: Partial<EventsFilterValues>) => void;
  onReset: () => void;
};

export function EventsFilters({
  values,
  onChange,
  onReset,
}: EventsFiltersProps) {
  return (
    <search className={styles.filters}>
      <SelectField
        label="Сервіс"
        allLabel="Усі"
        options={serviceNameSchema.options}
        value={values.service}
        onChange={(service) => onChange({ service })}
      />
      <SelectField
        label="Тип події"
        allLabel="Усі"
        options={EVENT_TYPES}
        value={values.type}
        onChange={(type) => onChange({ type })}
      />
      <TextField
        label="correlationId"
        placeholder="Перші символи або весь id"
        value={values.correlationId}
        onChange={({ target }) => onChange({ correlationId: target.value })}
      />
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={values.errorsOnly}
          onChange={({ target }) => onChange({ errorsOnly: target.checked })}
        />
        Лише помилки
      </label>
      <Button variant="soft" onClick={onReset}>
        Скинути
      </Button>
    </search>
  );
}
