import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../context/AuthContext';
import { getItems, toggleFavorite } from '../database/db';
import { colors } from '../theme/colors';
import { Item, RootStackParamList, SortOption } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const SORT_LABELS: Record<SortOption, string> = {
  date: 'По дате',
  rating: 'По оценке',
  status: 'По статусу',
};

export function HomeScreen({ navigation }: Props) {
  const { user, logout } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('date');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const loadItems = useCallback(async () => {
    if (!user) return;
    const data = await getItems(user.id, { search, sort, favoritesOnly });
    setItems(data);
  }, [user, search, sort, favoritesOnly]);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems])
  );

  const handleToggleFavorite = async (id: number) => {
    await toggleFavorite(id);
    loadItems();
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Мои материалы</Text>
        <Pressable style={styles.avatar} onPress={() => setProfileOpen(true)}>
          <Text style={styles.avatarText}>{initials}</Text>
        </Pressable>
      </View>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Поиск по названию"
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filters}>
        <Pressable style={styles.filterBtn} onPress={() => setSortOpen(true)}>
          <Text style={styles.filterText}>{SORT_LABELS[sort]}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.text} />
        </Pressable>

        <Pressable
          style={[styles.filterBtn, favoritesOnly && styles.filterActive]}
          onPress={() => setFavoritesOnly((v) => !v)}
        >
          <Ionicons
            name={favoritesOnly ? 'heart' : 'heart-outline'}
            size={16}
            color={favoritesOnly ? colors.favorite : colors.text}
          />
          <Text style={styles.filterText}>Избранные</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ItemCard
            item={item}
            onToggleFavorite={handleToggleFavorite}
            onEdit={(id) => navigation.navigate('ItemForm', { itemId: id })}
          />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {favoritesOnly ? 'Нет избранных материалов' : 'Добавьте первый материал'}
          </Text>
        }
      />

      <Pressable
        style={styles.fab}
        onPress={() => navigation.navigate('ItemForm', {})}
      >
        <Ionicons name="add" size={28} color={colors.buttonText} />
      </Pressable>

      <Modal visible={profileOpen} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setProfileOpen(false)}>
          <View style={styles.profileCard}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <Pressable
              style={styles.logoutBtn}
              onPress={async () => {
                setProfileOpen(false);
                await logout();
              }}
            >
              <Text style={styles.logoutText}>Выйти</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={sortOpen} transparent animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setSortOpen(false)}>
          <View style={styles.sortCard}>
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <Pressable
                key={key}
                style={styles.sortItem}
                onPress={() => {
                  setSort(key);
                  setSortOpen(false);
                }}
              >
                <Text style={[styles.sortText, sort === key && styles.sortTextActive]}>
                  {SORT_LABELS[key]}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.buttonText,
    fontWeight: '700',
    fontSize: 14,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.inputBackground,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 16,
    color: colors.text,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  filterActive: {
    borderColor: colors.favorite,
  },
  filterText: {
    fontSize: 13,
    color: colors.text,
  },
  list: {
    padding: 16,
    paddingBottom: 90,
  },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 40,
    fontSize: 15,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.button,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 16,
  },
  profileCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    minWidth: 220,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  logoutBtn: {
    backgroundColor: colors.button,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.buttonText,
    fontWeight: '600',
  },
  sortCard: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 8,
    minWidth: 180,
    alignSelf: 'flex-start',
    marginLeft: 16,
    marginTop: 120,
  },
  sortItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  sortText: {
    fontSize: 15,
    color: colors.text,
  },
  sortTextActive: {
    fontWeight: '700',
  },
});
