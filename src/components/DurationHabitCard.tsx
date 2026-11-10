import React from 'react';
import { View, Text, Pressable, StyleSheet, DimensionValue } from 'react-native';

interface Props {
  title: string;
  currentMinutes: number;
  maxMinutes: number;
  onUpdate: (newMinutes: number) => void;
}

export function DurationHabitCard({ title, currentMinutes, maxMinutes, onUpdate }: Props) {
  const isOverCap = currentMinutes > maxMinutes;
  const fillPercentage: DimensionValue = `${Math.min((currentMinutes / Math.max(maxMinutes, 1)) * 100, 100)}%`;

  const adjust = (delta: number) => {
    const next = Math.max(0, currentMinutes + delta);
    onUpdate(next);
  };

  return (
    <View style={[styles.card, isOverCap && styles.cardExceeded]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.counter, isOverCap && styles.counterExceeded]}>
          {currentMinutes} / {maxMinutes} min
        </Text>
      </View>

      {/* Static high-contrast progress bar */}
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: fillPercentage },
            isOverCap ? styles.fillExceeded : styles.fillNormal,
          ]}
        />
      </View>

      {/* Large Stepper Controls */}
      <View style={styles.controls}>
        <Pressable style={styles.button} onPress={() => onUpdate(0)}>
          <Text style={styles.buttonText}>0m</Text>
        </Pressable>
        <Pressable style={styles.button} onPress={() => adjust(-15)}>
          <Text style={styles.buttonText}>-15m</Text>
        </Pressable>
        <Pressable style={styles.buttonPrimary} onPress={() => adjust(15)}>
          <Text style={styles.buttonPrimaryText}>+15m</Text>
        </Pressable>
        <Pressable style={styles.buttonPrimary} onPress={() => adjust(30)}>
          <Text style={styles.buttonPrimaryText}>+30m</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
    borderWidth: 2,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  cardExceeded: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
  },
  counter: {
    fontSize: 16,
    fontWeight: '800',
    color: '#000000',
    fontVariant: ['tabular-nums'],
  },
  counterExceeded: {
    color: '#DC2626',
  },
  track: {
    height: 12,
    backgroundColor: '#E4E4E7',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  fill: {
    height: '100%',
  },
  fillNormal: {
    backgroundColor: '#000000',
  },
  fillExceeded: {
    backgroundColor: '#DC2626',
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    height: 48,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
  },
  buttonPrimary: {
    flex: 1,
    height: 48,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  buttonPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
