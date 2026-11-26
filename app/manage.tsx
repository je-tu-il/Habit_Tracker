import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  createHabit,
  getAllManageableHabits,
  toggleArchiveHabit,
  softDeleteHabit,
} from '../src/db/operations';
import { Habit } from '../src/db/schema';
import { runSync } from '../src/sync/engine';
import { CURRENT_USER_ID } from './_layout';

export default function ManageHabitsScreen() {
  const [habitsList, setHabitsList] = useState<Habit[]>([]);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'binary' | 'duration'>('binary');
  const [targetMaxMinutes, setTargetMaxMinutes] = useState('60');

  const loadHabits = useCallback(async () => {
    const list = await getAllManageableHabits();
    setHabitsList(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHabits();
    }, [loadHabits])
  );

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please provide a habit title.');
      return;
    }

    const minutes = type === 'duration' ? parseInt(targetMaxMinutes, 10) || 60 : null;
    await createHabit(CURRENT_USER_ID, title, type, minutes);
    setTitle('');
    loadHabits();
    runSync(CURRENT_USER_ID);
  };

  const handleToggleArchive = async (habit: Habit) => {
    await toggleArchiveHabit(habit.id, !habit.archived);
    loadHabits();
    runSync(CURRENT_USER_ID);
  };

  const handleDelete = (habit: Habit) => {
    Alert.alert(
      'Delete Habit',
      `Are you sure you want to delete "${habit.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await softDeleteHabit(habit.id);
            loadHabits();
            runSync(CURRENT_USER_ID);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Creation Form */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>NEW HABIT</Text>

          <Text style={styles.label}>HABIT TITLE</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Read 20 pages"
            placeholderTextColor="#A1A1AA"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>TRACKING TYPE</Text>
          <View style={styles.typeSelector}>
            <Pressable
              style={[styles.typeButton, type === 'binary' && styles.typeButtonActive]}
              onPress={() => setType('binary')}
            >
              <Text style={[styles.typeButtonText, type === 'binary' && styles.typeButtonTextActive]}>
                BINARY (DONE / TODO)
              </Text>
            </Pressable>
            <Pressable
              style={[styles.typeButton, type === 'duration' && styles.typeButtonActive]}
              onPress={() => setType('duration')}
            >
              <Text style={[styles.typeButtonText, type === 'duration' && styles.typeButtonTextActive]}>
                DURATION (MINUTES CAP)
              </Text>
            </Pressable>
          </View>

          {type === 'duration' && (
            <View style={styles.durationInputContainer}>
              <Text style={styles.label}>DAILY TARGET / CAP (MINUTES)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={targetMaxMinutes}
                onChangeText={setTargetMaxMinutes}
                placeholder="60"
                placeholderTextColor="#A1A1AA"
              />
            </View>
          )}

          <Pressable style={styles.submitButton} onPress={handleCreate}>
            <Text style={styles.submitButtonText}>ADD HABIT</Text>
          </Pressable>
        </View>

        {/* Existing Habits List */}
        <View style={styles.listSection}>
          <Text style={styles.sectionHeading}>YOUR HABITS ({habitsList.length})</Text>

          {habitsList.length === 0 ? (
            <Text style={styles.emptyNote}>No habits created yet.</Text>
          ) : (
            habitsList.map((h) => (
              <View key={h.id} style={[styles.habitItem, h.archived && styles.habitItemArchived]}>
                <View style={styles.habitMeta}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.habitTitle, h.archived && styles.archivedText]}>
                      {h.title}
                    </Text>
                    {h.archived && (
                      <View style={styles.archiveBadge}>
                        <Text style={styles.archiveBadgeText}>ARCHIVED</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.habitSubtitle}>
                    {h.type.toUpperCase()}{' '}
                    {h.type === 'duration' ? `• Cap: ${h.targetMaxMinutes ?? 60}m` : ''}
                  </Text>
                </View>

                <View style={styles.itemActions}>
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => handleToggleArchive(h)}
                  >
                    <Text style={styles.actionButtonText}>
                      {h.archived ? 'UNARCHIVE' : 'ARCHIVE'}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDelete(h)}
                  >
                    <Text style={[styles.actionButtonText, styles.deleteButtonText]}>DELETE</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F4F5',
  },
  container: {
    padding: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 40,
  },
  sectionCard: {
    backgroundColor: '#FFFAF0',
    borderWidth: 2,
    borderColor: '#212723',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: '900',
    color: '#212723',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: '#52525B',
    marginBottom: 6,
    letterSpacing: 1,
  },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: '#212723',
    borderRadius: 6,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#212723',
    marginBottom: 16,
    backgroundColor: '#FFFAF0',
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: '#212723',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#FFFAF0',
  },
  typeButtonActive: {
    backgroundColor: '#212723',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#212723',
    textAlign: 'center',
  },
  typeButtonTextActive: {
    color: '#FFFAF0',
  },
  durationInputContainer: {
    marginBottom: 0,
  },
  submitButton: {
    height: 52,
    backgroundColor: '#212723',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonText: {
    color: '#FFFAF0',
    fontWeight: '800',
    fontSize: 15,
    letterSpacing: 1,
  },
  listSection: {
    marginTop: 8,
  },
  emptyNote: {
    color: '#71717A',
    fontStyle: 'italic',
    marginTop: 8,
  },
  habitItem: {
    backgroundColor: '#FFFAF0',
    borderWidth: 2,
    borderColor: '#212723',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  habitItemArchived: {
    backgroundColor: '#FAFAFA',
    borderColor: '#A1A1AA',
  },
  habitMeta: {
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  habitTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#212723',
    flex: 1,
  },
  archivedText: {
    color: '#71717A',
    textDecorationLine: 'line-through',
  },
  archiveBadge: {
    backgroundColor: '#E4E4E7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  archiveBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#52525B',
  },
  habitSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#71717A',
  },
  itemActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 40,
    borderWidth: 1.5,
    borderColor: '#212723',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFAF0',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#212723',
  },
  deleteButton: {
    borderColor: '#DC2626',
  },
  deleteButtonText: {
    color: '#DC2626',
  },
});
