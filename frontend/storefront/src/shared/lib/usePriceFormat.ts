import { useFormatter } from "next-intl";

const KOPIYKAS_IN_HRYVNIA = 100;

export function usePriceFormat() {
  const format = useFormatter();

  return (priceInKopiykas: number) =>
    format.number(priceInKopiykas / KOPIYKAS_IN_HRYVNIA, {
      style: "currency",
      currency: "UAH",
      currencyDisplay: "narrowSymbol",
    });
}
