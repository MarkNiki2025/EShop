import { SelectField as SharedSelectField } from "@eshop/shared/frontend";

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
  return (
    <SharedSelectField
      label={label}
      value={value ?? ""}
      onChange={({ target }) =>
        onChange(options.find((option) => option === target.value) ?? null)
      }
    >
      <option value="">{allLabel}</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </SharedSelectField>
  );
}
