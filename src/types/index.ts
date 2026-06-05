export type User = {
  id: number;
  login: string;
  name: string;
  email: string;
};

export type Category = {
  id: number;
  userId: number;
  name: string;
  color: string;
};

export type Item = {
  id: number;
  userId: number;
  title: string;
  comment: string | null;
  rating: number | null;
  link: string | null;
  isFavorite: boolean;
  isRead: boolean;
  createdAt: string;
  categories: Category[];
};

export type SortOption = 'date' | 'rating' | 'status';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home: undefined;
  ItemForm: { itemId?: number };
};
