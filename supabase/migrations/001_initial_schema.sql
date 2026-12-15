-- ============================================================================
-- CUE3D POS — Initial Production Schema (Supabase / PostgreSQL)
-- Based on PRD-Billiard-3D-POS-FnB.md (Bab 5.3 & 6.2)
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

-- 1. Enums
do $$ begin
  create type staff_role as enum ('ADMIN', 'CASHIER', 'KITCHEN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type table_category as enum ('REGULER', 'VIP');
exception when duplicate_object then null; end $$;

do $$ begin
  create type table_status as enum ('AVAILABLE', 'BOOKED', 'PLAYING', 'MAINTENANCE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type billing_mode as enum ('OPEN_BILLING', 'PACKAGE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type session_status as enum ('OPEN', 'CLOSED', 'VOID');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'CANCELLED', 'NO_SHOW');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fnb_category as enum ('FOOD', 'DRINK', 'SNACK');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fnb_station as enum ('KITCHEN', 'BAR');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fnb_order_status as enum ('PENDING', 'PREPARING', 'SERVED', 'CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('CASH', 'QRIS_STATIC', 'TRANSFER');
exception when duplicate_object then null; end $$;

-- 2. Profiles (RBAC linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role staff_role not null default 'CASHIER',
  created_at timestamptz not null default now()
);

create or replace function public.current_staff_role()
returns staff_role
language sql
stable
security definer
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- 3. Billiard Tables (with 3D coordinates)
create table if not exists public.billiard_tables (
  id uuid primary key default gen_random_uuid(),
  code varchar(16) unique not null,
  name varchar(120) not null,
  category table_category not null default 'REGULER',
  hourly_rate integer not null check (hourly_rate >= 0),
  status table_status not null default 'AVAILABLE',
  pos_x double precision not null default 0,
  pos_z double precision not null default 0,
  rotation_y double precision not null default 0,
  is_active boolean not null default true,
  booked_note text,
  updated_at timestamptz not null default now()
);

-- 4. Bookings (with PostgreSQL Exclusion Constraint preventing slot overlap)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code varchar(32) unique not null,
  table_id uuid not null references public.billiard_tables(id) on delete restrict,
  customer_name varchar(120) not null,
  customer_phone varchar(32) not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  dp_proof_url text,
  dp_proof_note text,
  status booking_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  constraint bookings_valid_range check (end_time > start_time),
  constraint bookings_no_overlap exclude using gist (
    table_id with =,
    tstzrange(start_time, end_time, '[)') with &&
  ) where (status in ('PENDING', 'CONFIRMED'))
);

-- 5. Table Sessions (partial unique index prevents Double Open Table race condition)
create table if not exists public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.billiard_tables(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete set null,
  cashier_id uuid references public.profiles(id) on delete set null,
  customer_label text,
  billing_mode billing_mode not null default 'OPEN_BILLING',
  package_minutes integer check (package_minutes is null or package_minutes > 0),
  hourly_rate_snapshot integer not null check (hourly_rate_snapshot >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  qr_session_token uuid not null unique default gen_random_uuid(),
  status session_status not null default 'OPEN'
);

create unique index if not exists idx_one_open_session_per_table
  on public.table_sessions(table_id)
  where (status = 'OPEN');

-- 6. FnB Catalog & Orders
create table if not exists public.fnb_items (
  id uuid primary key default gen_random_uuid(),
  category fnb_category not null,
  name varchar(140) not null,
  price integer not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  station fnb_station not null default 'KITCHEN',
  created_at timestamptz not null default now()
);

create table if not exists public.fnb_orders (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.table_sessions(id) on delete cascade,
  ordered_by varchar(20) not null check (ordered_by in ('CUSTOMER_QR', 'STAFF')),
  status fnb_order_status not null default 'PENDING',
  idempotency_key varchar(64) unique,
  created_at timestamptz not null default now()
);

create table if not exists public.fnb_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.fnb_orders(id) on delete cascade,
  item_id uuid not null references public.fnb_items(id) on delete restrict,
  qty integer not null check (qty > 0),
  unit_price_snapshot integer not null check (unit_price_snapshot >= 0),
  notes text,
  status varchar(16) not null default 'ACTIVE' check (status in ('ACTIVE', 'CANCELLED'))
);

-- 7. Cashier Shifts & Transactions
create table if not exists public.cashier_shifts (
  id uuid primary key default gen_random_uuid(),
  cashier_id uuid references public.profiles(id) on delete set null,
  cashier_name text not null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  opening_cash integer not null default 0,
  closing_cash integer,
  status varchar(16) not null default 'OPEN' check (status in ('OPEN', 'CLOSED'))
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  invoice_no varchar(32) unique not null,
  session_id uuid not null references public.table_sessions(id) on delete restrict,
  shift_id uuid references public.cashier_shifts(id) on delete set null,
  table_subtotal integer not null default 0,
  fnb_subtotal integer not null default 0,
  tax_amount integer not null default 0,
  grand_total integer not null default 0,
  payment_method payment_method not null,
  cash_received integer not null default 0,
  change_amount integer not null default 0,
  paid_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.billiard_tables enable row level security;
alter table public.bookings enable row level security;
alter table public.table_sessions enable row level security;
alter table public.fnb_items enable row level security;
alter table public.fnb_orders enable row level security;
alter table public.fnb_order_items enable row level security;
alter table public.cashier_shifts enable row level security;
alter table public.transactions enable row level security;

-- Public read-only for 3D floor plan & FnB menu
create policy "public_read_tables" on public.billiard_tables
  for select using (is_active = true);

create policy "public_read_fnb_items" on public.fnb_items
  for select using (true);

-- Public can create booking requests
create policy "public_insert_bookings" on public.bookings
  for insert with check (status = 'PENDING');

-- Staff management policies
create policy "admin_all_tables" on public.billiard_tables
  for all using (public.current_staff_role() = 'ADMIN');

create policy "cashier_update_tables" on public.billiard_tables
  for update using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "staff_manage_bookings" on public.bookings
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "staff_manage_sessions" on public.table_sessions
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "admin_manage_fnb_items" on public.fnb_items
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "staff_manage_orders" on public.fnb_orders
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER', 'KITCHEN'));

create policy "staff_manage_order_items" on public.fnb_order_items
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER', 'KITCHEN'));

create policy "cashier_manage_shifts" on public.cashier_shifts
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "cashier_manage_transactions" on public.transactions
  for all using (public.current_staff_role() in ('ADMIN', 'CASHIER'));

create policy "users_read_own_profile" on public.profiles
  for select using (auth.uid() = id);

-- ============================================================================
-- SUPABASE REALTIME PUBLICATION
-- ============================================================================
alter publication supabase_realtime add table public.billiard_tables;
alter publication supabase_realtime add table public.table_sessions;
alter publication supabase_realtime add table public.fnb_orders;
alter publication supabase_realtime add table public.fnb_order_items;
alter publication supabase_realtime add table public.bookings;
