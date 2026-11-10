import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';

interface Props {
  title: string;
  completed: boolean;
  onToggle: () => void;
}

export function BinaryHabitCard({ title, completed, onToggle }: Props) {
  return (
    <Pressable
      onPress={onToggle}
      style={[styles.card, completed ? styles.cardDone : styles.cardPending]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: completed }}
    >
      <Text style={[styles.title, completed ? styles.textDone : styles.textPending]}>
        {title}
      </Text>
      <View style={[styles.indicator, completed ? styles.indicatorDone : styles.indicatorPending]}>
        <Text style={[styles.statusText, completed ? styles.textDone : styles.textPending]}>
          {completed ? 'DONE' : 'TODO'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    marginBottom: 12,
  },
  cardPending: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
  },
  cardDone: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    paddingRight: 12,
  },
  textPending: {
    color: '#000000',
  },
  textDone: {
    color: '#FFFFFF',
  },
  indicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  indicatorPending: {
    borderColor: '#000000',
  },
  indicatorDone: {
    borderColor: '#FFFFFF',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
