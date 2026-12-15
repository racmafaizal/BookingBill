-- ============================================================================
-- CUE3D POS — Initial Venue Seed Data (10 Billiard Tables + 12 FnB Menu Items)
-- Run in Supabase SQL Editor after 001_initial_schema.sql
-- ============================================================================

insert into public.billiard_tables (code, name, category, hourly_rate, status, pos_x, pos_z, rotation_y)
values
  ('T01', 'Meja 01 · Main Hall', 'REGULER', 45000, 'AVAILABLE', -6.0, -5.5, 0),
  ('T02', 'Meja 02 · Main Hall', 'REGULER', 45000, 'AVAILABLE', -6.0, -1.8, 0),
  ('T03', 'Meja 03 · Main Hall', 'REGULER', 45000, 'AVAILABLE', -6.0,  1.9, 0),
  ('T04', 'Meja 04 · Main Hall', 'REGULER', 45000, 'AVAILABLE', -6.0,  5.6, 0),
  ('T05', 'Meja 05 · Center',    'REGULER', 50000, 'AVAILABLE',  0.0, -5.5, 0),
  ('T06', 'Meja 06 · Center',    'REGULER', 50000, 'AVAILABLE',  0.0, -1.8, 0),
  ('T07', 'Meja 07 · Center',    'REGULER', 50000, 'AVAILABLE',  0.0,  1.9, 0),
  ('T08', 'Meja 08 · Center',    'REGULER', 50000, 'AVAILABLE',  0.0,  5.6, 0),
  ('T09', 'VIP 01 · Private Lounge', 'VIP', 75000, 'AVAILABLE',  6.4, -3.2, 90),
  ('T10', 'VIP 02 · Private Lounge', 'VIP', 75000, 'AVAILABLE',  6.4,  3.2, 90)
on conflict (code) do nothing;

insert into public.fnb_items (category, name, price, is_available, station)
values
  ('DRINK', 'Es Teh Manis Jumbo', 12000, true, 'BAR'),
  ('DRINK', 'Kopi Susu Gula Aren', 24000, true, 'BAR'),
  ('DRINK', 'Americano Iced', 22000, true, 'BAR'),
  ('DRINK', 'Lemon Tea Mint', 18000, true, 'BAR'),
  ('DRINK', 'Air Mineral 600ml', 8000, true, 'BAR'),
  ('SNACK', 'French Fries Truffle', 28000, true, 'KITCHEN'),
  ('SNACK', 'Mix Platter Lounge', 48000, true, 'KITCHEN'),
  ('SNACK', 'Chicken Wings BBQ (6pcs)', 38000, true, 'KITCHEN'),
  ('FOOD',  'Nasi Goreng Spesial Cue', 35000, true, 'KITCHEN'),
  ('FOOD',  'Rice Bowl Chicken Salted Egg', 36000, true, 'KITCHEN'),
  ('FOOD',  'Mie Goreng Tek-Tek', 30000, true, 'KITCHEN'),
  ('SNACK', 'Nachos Cheese Beef', 42000, false, 'KITCHEN');
