import {
  type ProductCategory,
  productCategories,
} from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import styles from "./CategoryList.module.scss";

type CategoryListProps = {
  used: ProductCategory[];
  selected: ProductCategory | null;
  onSelect: (category: ProductCategory | null) => void;
};

export function CategoryList({ used, selected, onSelect }: CategoryListProps) {
  const t = useTranslations("catalog");
  const categories = productCategories.filter(
    (category) => used.includes(category) || category === selected,
  );

  return (
    <fieldset className={styles.list}>
      <legend className={styles.legend}>{t("filters.category")}</legend>
      <button
        type="button"
        className={styles.category}
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
      >
        {t("filters.allCategories")}
      </button>
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          className={styles.category}
          aria-pressed={selected === category}
          onClick={() => onSelect(category)}
        >
          {t(`categories.${category}`)}
        </button>
      ))}
    </fieldset>
  );
}
