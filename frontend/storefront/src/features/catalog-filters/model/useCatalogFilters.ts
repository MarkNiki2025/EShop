import { productCategories } from "@eshop/shared/contracts";
import {
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import {
  type CatalogFilterValues,
  PRODUCT_SORTS,
} from "@/features/catalog-filters/model/select-products";

const filterParsers = {
  search: parseAsString.withDefault(""),
  category: parseAsStringLiteral(productCategories),
  priceFrom: parseAsInteger,
  priceTo: parseAsInteger,
  inStockOnly: parseAsBoolean.withDefault(false),
  sort: parseAsStringLiteral(PRODUCT_SORTS).withDefault("newest"),
};

type CatalogFilters = {
  filters: CatalogFilterValues;
  changeFilters: (changes: Partial<CatalogFilterValues>) => void;
  resetFilters: () => void;
};

export function useCatalogFilters(): CatalogFilters {
  const [filters, setFilters] = useQueryStates(filterParsers);

  return {
    filters,
    changeFilters: (changes) => void setFilters(changes),
    resetFilters: () => void setFilters(null),
  };
}
