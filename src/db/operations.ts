import { db } from './client';
import { habits, habitLogs, Habit, HabitLog } from './schema';
import { eq, and, desc } from 'drizzle-orm';
import * as Crypto from 'expo-crypto';

/**
 * Upsert daily habit log: writes locally with synced: false for offline-first replication.
 */
export async function upsertHabitLog(
  userId: string,
  habitId: string,
  logDate: string,
  value: number
): Promise<void> {
  const now = new Date().toISOString();

  const existing = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.logDate, logDate)))
    .get();

  if (existing) {
    await db
      .update(habitLogs)
      .set({ value, isDeleted: false, updatedAt: now, synced: false })
      .where(eq(habitLogs.id, existing.id));
  } else {
    await db.insert(habitLogs).values({
      id: Crypto.randomUUID(),
      habitId,
      userId,
      logDate,
      value,
      isDeleted: false,
      updatedAt: now,
      synced: false,
    });
  }
}

/**
 * Create a new habit with client-side UUID and synced: false.
 */
export async function createHabit(
  userId: string,
  title: string,
  type: 'binary' | 'duration',
  targetMaxMinutes?: number | null
): Promise<Habit> {
  const now = new Date().toISOString();
  const id = Crypto.randomUUID();

  const newHabit = {
    id,
    userId,
    title: title.trim(),
    type,
    targetMaxMinutes: type === 'duration' ? (targetMaxMinutes ?? 60) : null,
    archived: false,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
    synced: false,
  };

  await db.insert(habits).values(newHabit);
  return newHabit;
}

/**
 * Soft delete a habit (tombstone pattern) to propagate deletion to remote clients.
 */
export async function softDeleteHabit(habitId: string): Promise<void> {
  const now = new Date().toISOString();
  await db
    .update(habits)
    .set({ isDeleted: true, updatedAt: now, synced: false })
    .where(eq(habits.id, habitId));
}

/**
 * Toggle archive status for a habit.
 */
export async function toggleArchiveHabit(habitId: string, archived: boolean): Promise<void> {
  const now = new Date().toISOString();
  await db
    .update(habits)
    .set({ archived, updatedAt: now, synced: false })
    .where(eq(habits.id, habitId));
}

/**
 * Fetch all active habits (not deleted and not archived).
 */
export async function getActiveHabits(): Promise<Habit[]> {
  return await db
    .select()
    .from(habits)
    .where(and(eq(habits.isDeleted, false), eq(habits.archived, false)))
    .all();
}

/**
 * Fetch all non-deleted habits (including archived) for management screen.
 */
export async function getAllManageableHabits(): Promise<Habit[]> {
  return await db
    .select()
    .from(habits)
    .where(eq(habits.isDeleted, false))
    .orderBy(desc(habits.createdAt))
    .all();
}

/**
 * Fetch logs for a given date.
 */
export async function getHabitLogsForDate(logDate: string): Promise<HabitLog[]> {
  return await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.logDate, logDate), eq(habitLogs.isDeleted, false)))
    .all();
}
