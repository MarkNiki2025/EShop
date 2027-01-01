import type { ProductCategory } from "@eshop/shared/contracts";
import { SelectField, TextField } from "@eshop/shared/frontend";
import { useTranslations } from "next-intl";
import { CategoryList } from "@/features/catalog-filters/components/CategoryList/CategoryList";
import {
  type CatalogFilterValues,
  PRODUCT_SORTS,
} from "@/features/catalog-filters/model/select-products";
import styles from "./CatalogFilters.module.scss";

type CatalogFiltersProps = {
  values: CatalogFilterValues;
  usedCategories: ProductCategory[];
  onChange: (changes: Partial<CatalogFilterValues>) => void;
};

const PRICE_FIELDS = ["priceFrom", "priceTo"] as const;

export function CatalogFilters({
  values,
  usedCategories,
  onChange,
}: CatalogFiltersProps) {
  const t = useTranslations("catalog");

  return (
    <search>
      <CategoryList
        used={usedCategories}
        selected={values.category}
        onSelect={(category) => onChange({ category })}
      />
      <div className={styles.fields}>
        <div className={styles.search}>
          <TextField
            type="search"
            name="search"
            autoComplete="off"
            label={t("filters.search")}
            placeholder={t("filters.searchHint")}
            value={values.search}
            onChange={({ target }) => onChange({ search: target.value })}
          />
        </div>
        {PRICE_FIELDS.map((name) => (
          <TextField
            key={name}
            type="number"
            inputMode="numeric"
            min={0}
            name={name}
            label={t(`filters.${name}`)}
            value={values[name] ?? ""}
            onChange={({ target }) =>
              onChange({ [name]: readPrice(target.value) })
            }
          />
        ))}
        <div className={styles.sort}>
          <SelectField
            name="sort"
            label={t("filters.sort")}
            value={values.sort}
            onChange={({ target }) =>
              onChange({
                sort: PRODUCT_SORTS.find((sort) => sort === target.value),
              })
            }
          >
            {PRODUCT_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {t(`sorts.${sort}`)}
              </option>
            ))}
          </SelectField>
        </div>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="inStockOnly"
            checked={values.inStockOnly}
            onChange={({ target }) => onChange({ inStockOnly: target.checked })}
          />
          {t("filters.inStockOnly")}
        </label>
      </div>
    </search>
  );
}

function readPrice(text: string): number | null {
  const price = Number.parseInt(text, 10);
  return Number.isNaN(price) ? null : Math.max(price, 0);
}
