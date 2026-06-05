import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Item } from '../types';
import { colors } from '../theme/colors';
import { TagChip } from './TagChip';

type Props = {
  item: Item;
  onToggleFavorite: (id: number) => void;
  onEdit: (id: number) => void;
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function ItemCard({ item, onToggleFavorite, onEdit }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Pressable onPress={() => onToggleFavorite(item.id)} hitSlop={8}>
          <Ionicons
            name={item.isFavorite ? 'heart' : 'heart-outline'}
            size={24}
            color={item.isFavorite ? colors.favorite : colors.favoriteInactive}
          />
        </Pressable>

        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          {item.categories.length > 0 && (
            <View style={styles.tags}>
              {item.categories.map((cat) => (
                <TagChip key={cat.id} label={cat.name} color={cat.color} />
              ))}
            </View>
          )}
        </View>

        <Pressable onPress={() => onEdit(item.id)} hitSlop={8}>
          <Ionicons name="pencil-outline" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
        <View style={styles.statusRow}>
          {item.rating != null && (
            <Text style={styles.rating}>★ {item.rating}</Text>
          )}
          {item.isRead && <Text style={styles.readBadge}>Прочитано</Text>}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  date: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rating: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  readBadge: {
    fontSize: 11,
    color: colors.textSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});
