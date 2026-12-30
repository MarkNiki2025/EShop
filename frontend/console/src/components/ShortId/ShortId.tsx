"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import styles from "./ShortId.module.scss";

const SHORT_LENGTH = 8;
const COPIED_MS = 1_500;

type ShortIdProps = {
  id: string;
  selectLabel: string;
  onSelect: (id: string) => void;
};

export function ShortId({ id, selectLabel, onSelect }: ShortIdProps) {
  const [isCopied, setIsCopied] = useState(false);

  const copyId = async (): Promise<void> => {
    await navigator.clipboard.writeText(id);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_MS);
  };

  return (
    <span className={styles.id}>
      <button
        type="button"
        className={styles.select}
        title={`${selectLabel}: ${id}`}
        onClick={() => onSelect(id)}
      >
        {id.slice(0, SHORT_LENGTH)}
      </button>
      <button
        type="button"
        className={styles.copy}
        aria-label={isCopied ? "Скопійовано" : `Скопіювати ${id}`}
        onClick={copyId}
      >
        {isCopied ? (
          <Check size={16} aria-hidden />
        ) : (
          <Copy size={16} aria-hidden />
        )}
      </button>
    </span>
  );
}
