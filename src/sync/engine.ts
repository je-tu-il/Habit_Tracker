import { db } from '../db/client';
import { habits, habitLogs } from '../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { supabase, isSupabaseConfigured } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const LAST_SYNC_KEY = 'last_pulled_at_iso';
let isSyncing = false;

export async function runSync(userId: string): Promise<void> {
  if (isSyncing) return;
  if (!isSupabaseConfigured()) {
    return;
  }
  const net = await NetInfo.fetch();
  if (!net.isConnected) return;

  isSyncing = true;
  try {
    await pushLocalChanges();
    await pullRemoteChanges(userId);
  } catch (error) {
    console.error('Sync failure:', error);
  } finally {
    isSyncing = false;
  }
}

async function pushLocalChanges(): Promise<void> {
  // 1. Push unsynced habits first (foreign key dependency)
  const unsyncedHabits = await db.select().from(habits).where(eq(habits.synced, false));

  if (unsyncedHabits.length > 0) {
    const payload = unsyncedHabits.map((h) => ({
      id: h.id,
      user_id: h.userId,
      title: h.title,
      type: h.type,
      target_max_minutes: h.targetMaxMinutes,
      archived: h.archived,
      is_deleted: h.isDeleted,
      created_at: h.createdAt,
      updated_at: h.updatedAt,
    }));

    const { error } = await supabase.from('habits').upsert(payload, { onConflict: 'id' });
    if (error) throw error;

    for (const h of unsyncedHabits) {
      // Only mark synced if the row wasn't modified again during the network call
      await db
        .update(habits)
        .set({ synced: true })
        .where(and(eq(habits.id, h.id), eq(habits.updatedAt, h.updatedAt)));
    }
  }

  // 2. Push unsynced logs
  const unsyncedLogs = await db.select().from(habitLogs).where(eq(habitLogs.synced, false));

  if (unsyncedLogs.length > 0) {
    const payload = unsyncedLogs.map((l) => ({
      id: l.id,
      habit_id: l.habitId,
      user_id: l.userId,
      log_date: l.logDate,
      value: l.value,
      is_deleted: l.isDeleted,
      updated_at: l.updatedAt,
    }));

    const { error } = await supabase
      .from('habit_logs')
      .upsert(payload, { onConflict: 'habit_id,log_date' });
    if (error) throw error;

    for (const l of unsyncedLogs) {
      await db
        .update(habitLogs)
        .set({ synced: true })
        .where(and(eq(habitLogs.id, l.id), eq(habitLogs.updatedAt, l.updatedAt)));
    }
  }
}

async function pullRemoteChanges(userId: string): Promise<void> {
  const lastSync = (await AsyncStorage.getItem(LAST_SYNC_KEY)) ?? '1970-01-01T00:00:00.000Z';
  const syncTimestamp = new Date().toISOString();

  // Pull Habits
  const { data: remoteHabits, error: hErr } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .gt('updated_at', lastSync);

  if (hErr) throw hErr;

  if (remoteHabits && remoteHabits.length > 0) {
    for (const rh of remoteHabits) {
      await db
        .insert(habits)
        .values({
          id: rh.id,
          userId: rh.user_id,
          title: rh.title,
          type: rh.type,
          targetMaxMinutes: rh.target_max_minutes,
          archived: rh.archived,
          isDeleted: rh.is_deleted,
          createdAt: rh.created_at,
          updatedAt: rh.updated_at,
          synced: true,
        })
        .onConflictDoUpdate({
          target: habits.id,
          set: {
            title: rh.title,
            targetMaxMinutes: rh.target_max_minutes,
            archived: rh.archived,
            isDeleted: rh.is_deleted,
            updatedAt: rh.updated_at,
            synced: true,
          },
          // Only overwrite local if remote is strictly newer
          where: sql`${habits.updatedAt} < ${rh.updated_at}`,
        });
    }
  }

  // Pull Logs
  const { data: remoteLogs, error: lErr } = await supabase
    .from('habit_logs')
    .select('*')
    .eq('user_id', userId)
    .gt('updated_at', lastSync);

  if (lErr) throw lErr;

  if (remoteLogs && remoteLogs.length > 0) {
    for (const rl of remoteLogs) {
      await db
        .insert(habitLogs)
        .values({
          id: rl.id,
          habitId: rl.habit_id,
          userId: rl.user_id,
          logDate: rl.log_date,
          value: rl.value,
          isDeleted: rl.is_deleted,
          updatedAt: rl.updated_at,
          synced: true,
        })
        .onConflictDoUpdate({
          target: [habitLogs.habitId, habitLogs.logDate],
          set: {
            value: rl.value,
            isDeleted: rl.is_deleted,
            updatedAt: rl.updated_at,
            synced: true,
          },
          where: sql`${habitLogs.updatedAt} < ${rl.updated_at}`,
        });
    }
  }

  await AsyncStorage.setItem(LAST_SYNC_KEY, syncTimestamp);
}
