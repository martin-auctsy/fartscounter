import * as SQLite from 'expo-sqlite';

const DB_NAME = 'fartcounter.db';

let db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase(): Promise<void> {
  if (db) return;

  db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS solo_logs (
      id TEXT PRIMARY KEY NOT NULL,
      timestamp TEXT NOT NULL,
      confidence TEXT NOT NULL DEFAULT 'medium',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_solo_logs_timestamp ON solo_logs(timestamp);
  `);
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    await initDatabase();
  }
  return db!;
}

export interface SoloLogRow {
  id: string;
  timestamp: string;
  confidence: string;
  created_at: string;
}

export async function insertSoloLog(log: SoloLogRow): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'INSERT INTO solo_logs (id, timestamp, confidence, created_at) VALUES (?, ?, ?, ?)',
    [log.id, log.timestamp, log.confidence, log.created_at]
  );
}

export async function deleteSoloLog(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM solo_logs WHERE id = ?', [id]);
}

export async function getAllSoloLogs(): Promise<SoloLogRow[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<SoloLogRow>(
    'SELECT * FROM solo_logs ORDER BY timestamp DESC'
  );
  return result;
}

export async function getSoloLogsByDateRange(startDate: string, endDate: string): Promise<SoloLogRow[]> {
  const database = await getDatabase();
  const result = await database.getAllAsync<SoloLogRow>(
    'SELECT * FROM solo_logs WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC',
    [startDate, endDate]
  );
  return result;
}

export async function getSoloLogsCount(): Promise<number> {
  const database = await getDatabase();
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM solo_logs'
  );
  return result?.count || 0;
}

export async function getSoloLogsByDate(date: string): Promise<SoloLogRow[]> {
  const database = await getDatabase();
  const startOfDay = `${date}T00:00:00.000Z`;
  const endOfDay = `${date}T23:59:59.999Z`;
  const result = await database.getAllAsync<SoloLogRow>(
    'SELECT * FROM solo_logs WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC',
    [startOfDay, endOfDay]
  );
  return result;
}

export async function clearAllSoloLogs(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM solo_logs');
}
