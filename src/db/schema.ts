import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(), // Client-generated UUID
  userId: text('user_id').notNull(),
  title: text('title').notNull(),
  type: text('type', { enum: ['binary', 'duration'] }).notNull(),
  // Null for 'binary', integer (minutes) for 'duration' (e.g., 60 for 1h max)
  targetMaxMinutes: integer('target_max_minutes'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  isDeleted: integer('is_deleted', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(), // ISO-8601 UTC
  updatedAt: text('updated_at').notNull(), // ISO-8601 UTC
  synced: integer('synced', { mode: 'boolean' }).notNull().default(false),
});

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(), // Client-generated UUID
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    logDate: text('log_date').notNull(), // Format: YYYY-MM-DD
    // For 'binary': 1 = Done, 0 = Not Done.
    // For 'duration': Actual minutes spent (e.g., 45).
    value: integer('value').notNull().default(0),
    isDeleted: integer('is_deleted', { mode: 'boolean' }).notNull().default(false),
    updatedAt: text('updated_at').notNull(), // ISO-8601 UTC
    synced: integer('synced', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => ({
    habitDateIdx: uniqueIndex('habit_date_idx').on(table.habitId, table.logDate),
  })
);

export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;
export type HabitLog = typeof habitLogs.$inferSelect;
export type NewHabitLog = typeof habitLogs.$inferInsert;
