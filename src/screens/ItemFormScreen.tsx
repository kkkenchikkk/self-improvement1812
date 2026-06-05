import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { TagChip } from '../components/TagChip';
import { useAuth } from '../context/AuthContext';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getItemById,
  saveItem,
  updateCategory,
} from '../database/db';
import { colors } from '../theme/colors';
import { Category, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ItemForm'>;

export function ItemFormScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const itemId = route.params?.itemId;

  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState('');
  const [link, setLink] = useState('');
  const [isRead, setIsRead] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editModal, setEditModal] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    if (!user) return;
    getCategories(user.id).then(setCategories);
  }, [user]);

  useEffect(() => {
    if (!itemId) return;
    getItemById(itemId).then((item) => {
      if (!item) return;
      setTitle(item.title);
      setComment(item.comment ?? '');
      setRating(item.rating != null ? String(item.rating) : '');
      setLink(item.link ?? '');
      setIsRead(item.isRead);
      setSelectedIds(item.categories.map((c) => c.id));
    });
  }, [itemId]);

  const toggleCategory = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddCategory = async () => {
    if (!user || !newCategoryName.trim()) return;
    const cat = await createCategory(user.id, newCategoryName);
    if (cat) {
      setCategories((prev) => [...prev, cat].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedIds((prev) => [...prev, cat.id]);
      setNewCategoryName('');
    } else {
      Alert.alert('Ошибка', 'Категория с таким именем уже существует');
    }
  };

  const handleEditCategory = async () => {
    if (!editModal || !editName.trim()) return;
    const ok = await updateCategory(editModal.id, editName);
    if (ok) {
      setCategories((prev) =>
        prev
          .map((c) => (c.id === editModal.id ? { ...c, name: editName.trim() } : c))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setEditModal(null);
    } else {
      Alert.alert('Ошибка', 'Не удалось переименовать категорию');
    }
  };

  const handleDeleteCategory = (cat: Category) => {
    Alert.alert('Удалить категорию?', `«${cat.name}» будет удалена`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(cat.id);
          setCategories((prev) => prev.filter((c) => c.id !== cat.id));
          setSelectedIds((prev) => prev.filter((id) => id !== cat.id));
        },
      },
    ]);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!title.trim()) {
      setTitleError('Укажите название');
      return;
    }
    setTitleError('');
    setSaving(true);

    const ratingNum = rating.trim() ? Number(rating) : null;
    const validRating =
      ratingNum != null && !Number.isNaN(ratingNum) && ratingNum >= 1 && ratingNum <= 5
        ? Math.round(ratingNum)
        : null;

    await saveItem(user.id, {
      id: itemId,
      title,
      comment,
      rating: validRating,
      link,
      isRead,
      categoryIds: selectedIds,
    });

    setSaving(false);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {itemId ? 'Редактирование' : 'Новый материал'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Input
            label="Название *"
            value={title}
            onChangeText={setTitle}
            error={titleError}
          />
          <Input
            label="Комментарий"
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={3}
            style={styles.multiline}
          />
          <Input
            label="Оценка (1–5)"
            value={rating}
            onChangeText={setRating}
            keyboardType="number-pad"
          />
          <Input
            label="Ссылка"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            keyboardType="url"
          />

          <Pressable style={styles.checkboxRow} onPress={() => setIsRead((v) => !v)}>
            <Ionicons
              name={isRead ? 'checkbox' : 'square-outline'}
              size={24}
              color={colors.text}
            />
            <Text style={styles.checkboxLabel}>Прочитано / просмотрено</Text>
          </Pressable>

          <Text style={styles.sectionTitle}>Категории</Text>
          <View style={styles.tags}>
            {categories.map((cat) => (
              <TagChip
                key={cat.id}
                label={cat.name}
                color={cat.color}
                selected={selectedIds.includes(cat.id)}
                onPress={() => toggleCategory(cat.id)}
                onLongPress={() => {
                  setEditModal(cat);
                  setEditName(cat.name);
                }}
              />
            ))}
          </View>
          <Text style={styles.hint}>Нажмите на тег для выбора, удерживайте для редактирования</Text>

          <View style={styles.addCategoryRow}>
            <TextInput
              style={styles.addCategoryInput}
              placeholder="Новая категория"
              placeholderTextColor={colors.textSecondary}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />
            <Pressable style={styles.addCategoryBtn} onPress={handleAddCategory}>
              <Ionicons name="add" size={22} color={colors.buttonText} />
            </Pressable>
          </View>

          <Button title="Сохранить" onPress={handleSave} loading={saving} style={styles.saveBtn} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={editModal != null} transparent animationType="fade">
        <View style={styles.editOverlay}>
          <View style={styles.editCard}>
            <Text style={styles.editTitle}>Редактировать категорию</Text>
            <TextInput
              style={styles.editInput}
              value={editName}
              onChangeText={setEditName}
            />
            <View style={styles.editActions}>
              <Pressable
                style={styles.deleteBtn}
                onPress={() => {
                  if (editModal) handleDeleteCategory(editModal);
                  setEditModal(null);
                }}
              >
                <Text style={styles.deleteText}>Удалить</Text>
              </Pressable>
              <View style={styles.editRight}>
                <Pressable onPress={() => setEditModal(null)}>
                  <Text style={styles.cancelText}>Отмена</Text>
                </Pressable>
                <Pressable onPress={handleEditCategory}>
                  <Text style={styles.saveText}>Сохранить</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  form: {
    padding: 16,
    paddingBottom: 40,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  checkboxLabel: {
    fontSize: 16,
    color: colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  hint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 12,
  },
  addCategoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  addCategoryInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.inputBackground,
  },
  addCategoryBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    marginTop: 8,
  },
  editOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    padding: 24,
  },
  editCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: colors.text,
  },
  editInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 16,
    color: colors.text,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deleteBtn: {
    padding: 4,
  },
  deleteText: {
    color: colors.error,
    fontSize: 15,
  },
  editRight: {
    flexDirection: 'row',
    gap: 16,
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  saveText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 15,
  },
});
