import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  label: string;
  color: string;
  selected?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

export function TagChip({ label, color, selected, onPress, onLongPress }: Props) {
  return (
    <Pressable
      style={[
        styles.chip,
        { backgroundColor: color },
        selected && styles.selected,
      ]}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selected: {
    borderColor: colors.text,
  },
  text: {
    fontSize: 12,
    color: colors.text,
  },
});
