export function inTransaction(database, operation) {
  if (database.transactionSync) return database.transactionSync(operation);

  database.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
