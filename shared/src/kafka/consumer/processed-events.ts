export interface SqlTransaction {
  $executeRaw(
    query: TemplateStringsArray,
    ...values: unknown[]
  ): PromiseLike<number>;
}

export interface EventDatabase {
  $transaction<Result>(
    action: (transaction: SqlTransaction) => Promise<Result>,
  ): Promise<Result>;
}

export async function markAsProcessed(
  transaction: SqlTransaction,
  eventId: string,
): Promise<boolean> {
  const insertedRows = await transaction.$executeRaw`
    INSERT INTO "processed_events" ("eventId")
    VALUES (${eventId}::uuid)
    ON CONFLICT DO NOTHING
  `;
  return insertedRows === 1;
}
