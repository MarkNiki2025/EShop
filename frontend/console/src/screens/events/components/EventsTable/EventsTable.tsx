import type { KafkaMessage } from "@eshop/shared/contracts";
import { useTable } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useMemo, useRef } from "react";
import {
  createColumns,
  features,
} from "@/screens/events/components/EventsTable/columns";
import { useKeptScroll } from "@/screens/events/components/EventsTable/useKeptScroll";
import styles from "./EventsTable.module.scss";

const ROW_HEIGHT = 44;
const OVERSCAN = 10;

type EventsTableProps = {
  messages: KafkaMessage[];
  hasOlder: boolean;
  isLoadingOlder: boolean;
  onOlderNeeded: () => void;
  onCorrelationSelect: (correlationId: string) => void;
};

export function EventsTable({
  messages,
  hasOlder,
  isLoadingOlder,
  onOlderNeeded,
  onCorrelationSelect,
}: EventsTableProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const columns = useMemo(
    () => createColumns(onCorrelationSelect),
    [onCorrelationSelect],
  );
  const table = useTable({
    features,
    columns,
    data: messages,
    getRowId: ({ position }) => String(position),
  });
  const { rows } = table.getRowModel();
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
  });
  const visibleItems = virtualizer.getVirtualItems();
  const lastVisible = visibleItems.at(-1);
  const isNearEnd =
    lastVisible !== undefined && lastVisible.index >= rows.length - OVERSCAN;

  useKeptScroll({ viewportRef, messages, rowHeight: ROW_HEIGHT });

  useEffect(() => {
    if (isNearEnd && hasOlder && !isLoadingOlder) {
      onOlderNeeded();
    }
  }, [isNearEnd, hasOlder, isLoadingOlder, onOlderNeeded]);

  const spaceBefore = visibleItems[0]?.start ?? 0;
  const spaceAfter = virtualizer.getTotalSize() - (lastVisible?.end ?? 0);

  return (
    <div ref={viewportRef} className={styles.viewport}>
      <table className={styles.table} aria-rowcount={rows.length}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} scope="col" data-column={header.id}>
                  <table.FlexRender header={header} />
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          <tr className={styles.spacer} aria-hidden>
            <td colSpan={columns.length} style={{ height: spaceBefore }} />
          </tr>
          {visibleItems.map(({ index }) => {
            const row = rows[index];
            return (
              row && (
                <tr
                  key={row.id}
                  className={styles.row}
                  data-error={row.original.error !== null}
                >
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              )
            );
          })}
          <tr className={styles.spacer} aria-hidden>
            <td colSpan={columns.length} style={{ height: spaceAfter }} />
          </tr>
        </tbody>
      </table>
      {isLoadingOlder && <p className={styles.note}>Завантажуємо старіші…</p>}
      {rows.length === 0 && (
        <p className={styles.note}>Подій за цими фільтрами немає.</p>
      )}
    </div>
  );
}
