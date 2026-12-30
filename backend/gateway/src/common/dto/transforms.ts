import { Transform } from "class-transformer";

const PHONE_SEPARATORS = /[\s()-]/g;

export function Trim(): PropertyDecorator {
  return transformText((text) => text.trim());
}

export function NormalizeEmail(): PropertyDecorator {
  return transformText((text) => text.trim().toLowerCase());
}

export function NormalizePhone(): PropertyDecorator {
  return transformText((text) => text.replace(PHONE_SEPARATORS, ""));
}

function transformText(change: (text: string) => string): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? change(value) : value,
  );
}
