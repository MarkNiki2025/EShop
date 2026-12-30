import type { DeadLetter } from "@eshop/shared/contracts";
import { Fragment, useState } from "react";
import { DeadLetterDetails } from "@/screens/dead-letters/components/DeadLetterDetails/DeadLetterDetails";
import { formatTime } from "@/shared/lib/format-time";
import styles from "./DeadLettersTable.module.scss";

const COLUMN_COUNT = 8;

const STATUS_LABELS: Record<DeadLetter["status"], string> = {
  pending: "Чекає рішення",
  replayed: "Повторено",
  discarded: "Відкинуто",
};

type DeadLettersTableProps = {
  deadLetters: DeadLetter[];
  selected: number[];
  onSelectedChange: (positions: number[]) => void;
};

export function DeadLettersTable({
  deadLetters,
  selected,
  onSelectedChange,
}: DeadLettersTableProps) {
  const [openPosition, setOpenPosition] = useState<number | null>(null);
  const pendingPositions = deadLetters
    .filter(({ status }) => status === "pending")
    .map(({ position }) => position);
  const isAllSelected =
    pendingPositions.length > 0 && selected.length === pendingPositions.length;

  const toggleSelected = (position: number): void =>
    onSelectedChange(
      selected.includes(position)
        ? selected.filter((other) => other !== position)
        : [...selected, position],
    );

  return (
    <div className={styles.viewport}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">
              <input
                type="checkbox"
                aria-label="Вибрати всі, що чекають рішення"
                checked={isAllSelected}
                disabled={pendingPositions.length === 0}
                onChange={() =>
                  onSelectedChange(isAllSelected ? [] : pendingPositions)
                }
              />
            </th>
            <th scope="col">Коли</th>
            <th scope="col">Подія</th>
            <th scope="col">Група</th>
            <th scope="col">Помилка</th>
            <th scope="col">Спроб</th>
            <th scope="col">Стан</th>
            <th scope="col">Деталі</th>
          </tr>
        </thead>
        <tbody>
          {deadLetters.map((deadLetter) => {
            const { position, status } = deadLetter;
            const isOpen = openPosition === position;
            return (
              <Fragment key={position}>
                <tr>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Вибрати повідомлення ${position}`}
                      checked={selected.includes(position)}
                      disabled={status !== "pending"}
                      onChange={() => toggleSelected(position)}
                    />
                  </td>
                  <td className={styles.time}>
                    {formatTime(deadLetter.failedAt)}
                  </td>
                  <td>{deadLetter.event?.type ?? "Не прочитано"}</td>
                  <td>{deadLetter.consumerGroup}</td>
                  <td>{deadLetter.error}</td>
                  <td>{deadLetter.attempts}</td>
                  <td className={styles.status} data-status={status}>
                    {STATUS_LABELS[status]}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={styles.toggle}
                      aria-expanded={isOpen}
                      onClick={() => setOpenPosition(isOpen ? null : position)}
                    >
                      {isOpen ? "Сховати" : "Показати"}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={COLUMN_COUNT}>
                      <DeadLetterDetails deadLetter={deadLetter} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
