import { useId } from "react";
import styles from "./SelectField.module.scss";

type SelectFieldProps<Option extends string> = {
  label: string;
  allLabel: string;
  options: readonly Option[];
  value: Option | null;
  onChange: (value: Option | null) => void;
};

export function SelectField<Option extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
}: SelectFieldProps<Option>) {
  const id = useId();

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className={styles.select}
        value={value ?? ""}
        onChange={({ target }) =>
          onChange(options.find((option) => option === target.value) ?? null)
        }
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}
