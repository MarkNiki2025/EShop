const KOPIYKAS_IN_HRYVNIA = 100;

const priceFormat = new Intl.NumberFormat("uk", {
  style: "currency",
  currency: "UAH",
  currencyDisplay: "narrowSymbol",
});

export function formatPrice(priceInKopiykas: number): string {
  return priceFormat.format(priceInKopiykas / KOPIYKAS_IN_HRYVNIA);
}
