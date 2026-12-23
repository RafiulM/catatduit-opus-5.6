-- Built-in categories (user_id NULL). Keep in sync with DEFAULT_CATEGORIES in
-- packages/shared/src/categories.ts; the API tests compare the two.
INSERT INTO "categories" ("id", "name", "type", "icon", "color", "is_default") VALUES
  ('c0000000-0000-4000-8000-000000000001', 'Makan', 'expense', 'utensils', '#D0FF64', true),
  ('c0000000-0000-4000-8000-000000000002', 'Transport', 'expense', 'bike', '#67E2EB', true),
  ('c0000000-0000-4000-8000-000000000003', 'Belanja', 'expense', 'shopping-basket', '#FAB8FF', true),
  ('c0000000-0000-4000-8000-000000000004', 'Tagihan', 'expense', 'receipt-text', '#B0B0FF', true),
  ('c0000000-0000-4000-8000-000000000005', 'Hiburan', 'expense', 'popcorn', '#FFDD99', true),
  ('c0000000-0000-4000-8000-000000000006', 'Kesehatan', 'expense', 'heart-pulse', '#32AF97', true),
  ('c0000000-0000-4000-8000-000000000007', 'Rumah', 'expense', 'house', '#E69D74', true),
  ('c0000000-0000-4000-8000-000000000008', 'Lainnya', 'expense', 'shapes', '#C4CCCC', true),
  ('c0000000-0000-4000-8000-000000000011', 'Gaji', 'income', 'banknote', '#51E0CD', true),
  ('c0000000-0000-4000-8000-000000000012', 'Bonus', 'income', 'sparkles', '#A9EBA9', true),
  ('c0000000-0000-4000-8000-000000000013', 'Hadiah', 'income', 'gift', '#5DB3E1', true),
  ('c0000000-0000-4000-8000-000000000014', 'Lainnya', 'income', 'shapes', '#C4CCCC', true)
ON CONFLICT ("id") DO NOTHING;
