import type { ChaosState } from "@eshop/shared/contracts";
import styles from "./InvariantList.module.scss";

type Invariant = ChaosState["invariants"][number];

const INVARIANT_LABELS: Record<Invariant["name"], string> = {
  "stock-not-negative": "Залишок товару не від'ємний",
  "every-order-finished": "Кожне замовлення дійшло до кінцевого стану",
  "no-double-charge": "Жодної подвійної оплати",
};

export function InvariantList({ invariants }: { invariants: Invariant[] }) {
  return (
    <ul className={styles.invariants}>
      {invariants.map(({ name, violationCount }) => (
        <li key={name}>
          {INVARIANT_LABELS[name]}
          <strong data-violated={violationCount > 0}>
            {violationCount > 0
              ? `порушень: ${violationCount}`
              : "порушень немає"}
          </strong>
        </li>
      ))}
    </ul>
  );
}
