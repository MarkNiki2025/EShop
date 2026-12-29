import styles from "./CatalogSkeleton.module.scss";

const PLACEHOLDERS = ["first", "second", "third", "fourth"];

export function CatalogSkeleton() {
  return PLACEHOLDERS.map((placeholder) => (
    <li key={placeholder} className={styles.card} aria-hidden />
  ));
}
