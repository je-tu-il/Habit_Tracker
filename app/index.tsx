import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, Pressable, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { db } from '../src/db/client';
import { habits, habitLogs, Habit } from '../src/db/schema';
import { eq, and } from 'drizzle-orm';
import { upsertHabitLog } from '../src/db/operations';
import { runSync } from '../src/sync/engine';
import { BinaryHabitCard } from '../src/components/BinaryHabitCard';
import { DurationHabitCard } from '../src/components/DurationHabitCard';
import { getTodayDateString, formatDisplayDate } from '../src/utils/date';

// Replace with authenticated Supabase user ID from your Auth context
const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000000';

export default function DailyDashboard() {
  const [today] = useState(getTodayDateString());
  const [activeHabits, setActiveHabits] = useState<Habit[]>([]);
  const [logsMap, setLogsMap] = useState<Record<string, number>>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLocalData = useCallback(async () => {
    const fetchedHabits = await db
      .select()
      .from(habits)
      .where(and(eq(habits.archived, false), eq(habits.isDeleted, false)));

    const fetchedLogs = await db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.logDate, today), eq(habitLogs.isDeleted, false)));

    const map: Record<string, number> = {};
    for (const log of fetchedLogs) {
      map[log.habitId] = log.value;
    }

    setActiveHabits(fetchedHabits);
    setLogsMap(map);
  }, [today]);

  useEffect(() => {
    let isMounted = true;
    runSync(CURRENT_USER_ID).then(() => {
      if (isMounted) {
        loadLocalData();
      }
    });
    return () => {
      isMounted = false;
    };
  }, [loadLocalData]);

  // Refresh data when navigating back to this screen
  useFocusEffect(
    useCallback(() => {
      loadLocalData();
    }, [loadLocalData])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await runSync(CURRENT_USER_ID);
    await loadLocalData();
    setIsRefreshing(false);
  };

  const handleUpdate = async (habitId: string, newValue: number) => {
    // 1. Optimistic state update for immediate UI response
    setLogsMap((prev) => ({ ...prev, [habitId]: newValue }));
    // 2. Persist to local SQLite
    await upsertHabitLog(CURRENT_USER_ID, habitId, today, newValue);
    // 3. Trigger non-blocking background sync
    runSync(CURRENT_USER_ID);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.dateLabel}>{formatDisplayDate(today).toUpperCase()}</Text>
              <Text style={styles.heading}>TODAY</Text>
            </View>
            <Pressable
              style={styles.manageButton}
              onPress={() => router.push('/manage')}
              accessibilityRole="button"
              accessibilityLabel="Manage Habits"
            >
              <Text style={styles.manageButtonText}>MANAGE</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor="#000000"
              colors={['#212723']}
            />
          }
        >
          {activeHabits.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>NO ACTIVE HABITS</Text>
              <Text style={styles.emptySubtitle}>
                Add your daily habits to start tracking your routine.
              </Text>
              <Pressable
                style={styles.createButton}
                onPress={() => router.push('/manage')}
              >
                <Text style={styles.createButtonText}>+ CREATE HABIT</Text>
              </Pressable>
            </View>
          ) : (
            activeHabits.map((habit) => {
              const currentValue = logsMap[habit.id] ?? 0;

              if (habit.type === 'binary') {
                return (
                  <BinaryHabitCard
                    key={habit.id}
                    title={habit.title}
                    completed={currentValue === 1}
                    onToggle={() => handleUpdate(habit.id, currentValue === 1 ? 0 : 1)}
                  />
                );
              }

              return (
                <DurationHabitCard
                  key={habit.id}
                  title={habit.title}
                  currentMinutes={currentValue}
                  maxMinutes={habit.targetMaxMinutes ?? 60}
                  onUpdate={(val) => handleUpdate(habit.id, val)}
                />
              );
            })
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F4F5',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    paddingVertical: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#212723',
    marginBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#52525B',
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 36,
    fontWeight: '900',
    color: '#212723',
    letterSpacing: -1,
  },
  manageButton: {
    backgroundColor: '#212723',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  manageButtonText: {
    color: '#FFFAF0',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1,
  },
  list: {
    paddingBottom: 40,
    flexGrow: 1,
  },
  emptyState: {
    marginTop: 48,
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#FFFAF0',
    borderWidth: 2,
    borderColor: '#212723',
    borderRadius: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 8,
    color: '#212723',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#52525B',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: '#212723',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 6,
  },
  createButtonText: {
    color: '#FFFAF0',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.5,
  },
});
