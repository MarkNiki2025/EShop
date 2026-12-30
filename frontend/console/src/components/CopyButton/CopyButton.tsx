"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import styles from "./CopyButton.module.scss";

const COPIED_MS = 1_500;

export function CopyButton({ text }: { text: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const copyText = async (): Promise<void> => {
    await navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_MS);
  };

  return (
    <button
      type="button"
      className={styles.copy}
      aria-label={isCopied ? "Скопійовано" : `Скопіювати ${text}`}
      onClick={copyText}
    >
      {isCopied ? (
        <Check size={16} aria-hidden />
      ) : (
        <Copy size={16} aria-hidden />
      )}
    </button>
  );
}
