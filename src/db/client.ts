import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

// Enable change listeners for Drizzle live queries if needed
export const expoDb = openDatabaseSync('habits_local.db', { enableChangeListener: true });
export const db = drizzle(expoDb, { schema });
