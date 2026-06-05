import * as SQLite from 'expo-sqlite';
import { Category, Item, SortOption, User } from '../types';
import { tagColors } from '../theme/colors';

const DEFAULT_CATEGORIES = [
  'литература',
  'естественные науки',
  'бизнес',
  'психология',
  'мотивация',
];

let db: SQLite.SQLiteDatabase | null = null;

export function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('education_tracker.db');
    await initDatabase(db);
  }
  return db;
}

async function initDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      login TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      comment TEXT,
      rating INTEGER,
      link TEXT,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS item_categories (
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      PRIMARY KEY (item_id, category_id)
    );
  `);
}

async function seedDefaultCategories(userId: number): Promise<void> {
  const database = await getDatabase();
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    await database.runAsync(
      'INSERT OR IGNORE INTO categories (user_id, name, color) VALUES (?, ?, ?)',
      [userId, DEFAULT_CATEGORIES[i], tagColors[i % tagColors.length]]
    );
  }
}

function mapCategory(row: {
  id: number;
  user_id: number;
  name: string;
  color: string;
}): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    color: row.color,
  };
}

export async function registerUser(
  login: string,
  password: string,
  name: string,
  email: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  const database = await getDatabase();
  try {
    const result = await database.runAsync(
      'INSERT INTO users (login, password, name, email) VALUES (?, ?, ?, ?)',
      [login.trim(), hashPassword(password), name.trim(), email.trim()]
    );
    const userId = result.lastInsertRowId;
    await seedDefaultCategories(userId);
    const user = await getUserById(userId);
    if (user) {
      await setSession(userId);
    }
    return { success: true, user: user ?? undefined };
  } catch {
    return { success: false, error: 'Пользователь с таким логином уже существует' };
  }
}

export async function loginUser(
  login: string,
  password: string
): Promise<{ success: boolean; error?: string; user?: User }> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{
    id: number;
    login: string;
    name: string;
    email: string;
    password: string;
  }>('SELECT id, login, name, email, password FROM users WHERE login = ?', [
    login.trim(),
  ]);

  if (!row || row.password !== hashPassword(password)) {
    return { success: false, error: 'Неверный логин или пароль' };
  }

  await setSession(row.id);
  return {
    success: true,
    user: { id: row.id, login: row.login, name: row.name, email: row.email },
  };
}

export async function logoutUser(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM session');
}

async function setSession(userId: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('INSERT OR REPLACE INTO session (id, user_id) VALUES (1, ?)', [
    userId,
  ]);
}

export async function getSessionUser(): Promise<User | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{
    id: number;
    login: string;
    name: string;
    email: string;
  }>(
    `SELECT u.id, u.login, u.name, u.email
     FROM session s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = 1`
  );
  return row ? { id: row.id, login: row.login, name: row.name, email: row.email } : null;
}

async function getUserById(id: number): Promise<User | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{
    id: number;
    login: string;
    name: string;
    email: string;
  }>('SELECT id, login, name, email FROM users WHERE id = ?', [id]);
  return row ? { id: row.id, login: row.login, name: row.name, email: row.email } : null;
}

export async function getCategories(userId: number): Promise<Category[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{
    id: number;
    user_id: number;
    name: string;
    color: string;
  }>('SELECT * FROM categories WHERE user_id = ? ORDER BY name', [userId]);
  return rows.map(mapCategory);
}

export async function createCategory(
  userId: number,
  name: string
): Promise<Category | null> {
  const database = await getDatabase();
  const trimmed = name.trim();
  if (!trimmed) return null;

  const existing = await database.getAllAsync<{ color: string }>(
    'SELECT color FROM categories WHERE user_id = ?',
    [userId]
  );
  const color = tagColors[existing.length % tagColors.length];

  try {
    const result = await database.runAsync(
      'INSERT INTO categories (user_id, name, color) VALUES (?, ?, ?)',
      [userId, trimmed, color]
    );
    return {
      id: result.lastInsertRowId,
      userId,
      name: trimmed,
      color,
    };
  } catch {
    return null;
  }
}

export async function updateCategory(id: number, name: string): Promise<boolean> {
  const database = await getDatabase();
  const trimmed = name.trim();
  if (!trimmed) return false;
  try {
    await database.runAsync('UPDATE categories SET name = ? WHERE id = ?', [
      trimmed,
      id,
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function deleteCategory(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}

async function getItemCategories(itemId: number): Promise<Category[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{
    id: number;
    user_id: number;
    name: string;
    color: string;
  }>(
    `SELECT c.* FROM categories c
     JOIN item_categories ic ON ic.category_id = c.id
     WHERE ic.item_id = ?
     ORDER BY c.name`,
    [itemId]
  );
  return rows.map(mapCategory);
}

function mapItem(
  row: {
    id: number;
    user_id: number;
    title: string;
    comment: string | null;
    rating: number | null;
    link: string | null;
    is_favorite: number;
    is_read: number;
    created_at: string;
  },
  categories: Category[]
): Item {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    comment: row.comment,
    rating: row.rating,
    link: row.link,
    isFavorite: row.is_favorite === 1,
    isRead: row.is_read === 1,
    createdAt: row.created_at,
    categories,
  };
}

export async function getItems(
  userId: number,
  options: {
    search?: string;
    sort: SortOption;
    favoritesOnly?: boolean;
  }
): Promise<Item[]> {
  const database = await getDatabase();
  let query = 'SELECT * FROM items WHERE user_id = ?';
  const params: (string | number)[] = [userId];

  if (options.favoritesOnly) {
    query += ' AND is_favorite = 1';
  }

  if (options.search?.trim()) {
    query += ' AND title LIKE ?';
    params.push(`%${options.search.trim()}%`);
  }

  switch (options.sort) {
    case 'rating':
      query += ' ORDER BY rating IS NULL, rating DESC, created_at DESC';
      break;
    case 'status':
      query += ' ORDER BY is_read ASC, created_at DESC';
      break;
    default:
      query += ' ORDER BY created_at DESC';
  }

  const rows = await database.getAllAsync<{
    id: number;
    user_id: number;
    title: string;
    comment: string | null;
    rating: number | null;
    link: string | null;
    is_favorite: number;
    is_read: number;
    created_at: string;
  }>(query, params);

  const items: Item[] = [];
  for (const row of rows) {
    const categories = await getItemCategories(row.id);
    items.push(mapItem(row, categories));
  }
  return items;
}

export async function getItemById(id: number): Promise<Item | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{
    id: number;
    user_id: number;
    title: string;
    comment: string | null;
    rating: number | null;
    link: string | null;
    is_favorite: number;
    is_read: number;
    created_at: string;
  }>('SELECT * FROM items WHERE id = ?', [id]);

  if (!row) return null;
  const categories = await getItemCategories(id);
  return mapItem(row, categories);
}

export async function saveItem(
  userId: number,
  data: {
    id?: number;
    title: string;
    comment?: string;
    rating?: number | null;
    link?: string;
    isRead: boolean;
    categoryIds: number[];
  }
): Promise<number | null> {
  const database = await getDatabase();
  const title = data.title.trim();
  if (!title) return null;

  const comment = data.comment?.trim() || null;
  const link = data.link?.trim() || null;
  const rating = data.rating ?? null;

  let itemId = data.id;

  if (itemId) {
    await database.runAsync(
      `UPDATE items SET title = ?, comment = ?, rating = ?, link = ?, is_read = ?
       WHERE id = ? AND user_id = ?`,
      [title, comment, rating, link, data.isRead ? 1 : 0, itemId, userId]
    );
  } else {
    const createdAt = new Date().toISOString();
    const result = await database.runAsync(
      `INSERT INTO items (user_id, title, comment, rating, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, title, comment, rating, link, data.isRead ? 1 : 0, createdAt]
    );
    itemId = result.lastInsertRowId;
  }

  await database.runAsync('DELETE FROM item_categories WHERE item_id = ?', [itemId]);
  for (const categoryId of data.categoryIds) {
    await database.runAsync(
      'INSERT INTO item_categories (item_id, category_id) VALUES (?, ?)',
      [itemId, categoryId]
    );
  }

  return itemId;
}

export async function toggleFavorite(itemId: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'UPDATE items SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?',
    [itemId]
  );
}
