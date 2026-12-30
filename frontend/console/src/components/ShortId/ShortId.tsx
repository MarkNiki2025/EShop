import { CopyButton } from "@/components/CopyButton/CopyButton";
import { shortenId } from "@/shared/lib/shorten-id";
import styles from "./ShortId.module.scss";

type ShortIdProps = {
  id: string;
  selectLabel: string;
  onSelect: (id: string) => void;
};

export function ShortId({ id, selectLabel, onSelect }: ShortIdProps) {
  return (
    <span className={styles.id}>
      <button
        type="button"
        className={styles.select}
        title={`${selectLabel}: ${id}`}
        onClick={() => onSelect(id)}
      >
        {shortenId(id)}
      </button>
      <CopyButton text={id} />
    </span>
  );
}
