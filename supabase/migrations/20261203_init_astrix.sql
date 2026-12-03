-- ASTRIX Production Database Schema (Supabase PostgreSQL)
-- Run this in Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Products
create table if not exists public.products (
  id text primary key,
  sku text not null unique,
  name text not null,
  category text not null,
  category_label text not null,
  price bigint not null check (price >= 0),
  original_price bigint check (original_price is null or original_price >= 0),
  material text not null default 'Bạc 925',
  dual_material boolean not null default false,
  image text not null,
  hover_image text not null,
  sizes jsonb not null default '[]'::jsonb,
  default_size text not null default '',
  charm_supported boolean not null default false,
  badge text not null default 'Mới',
  gift_occasion text,
  short_desc text not null default '',
  craft_note text not null default '',
  set_items jsonb not null default '[]'::jsonb,
  stone_variants jsonb not null default '[]'::jsonb,
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  rating numeric(3,2) not null default 5.00,
  review_count integer not null default 0 check (review_count >= 0),
  updated_at timestamptz not null default now()
);

-- 2. Vouchers
create table if not exists public.vouchers (
  code text primary key,
  scope text not null default 'all',
  target_category text,
  target_product_ids jsonb not null default '[]'::jsonb,
  type text not null check (type in ('percent', 'fixed')),
  value bigint not null check (value >= 0),
  min_order bigint not null default 0 check (min_order >= 0),
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);

-- 3. Orders
create table if not exists public.orders (
  id text primary key,
  order_code bigint unique,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  gift_note text,
  payment_method text not null check (payment_method in ('COD', 'VietQR')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'expired', 'refunded')),
  payment_url text,
  qr_code text,
  items jsonb not null default '[]'::jsonb,
  subtotal bigint not null check (subtotal >= 0),
  discount bigint not null default 0 check (discount >= 0),
  voucher_code text,
  shipping_fee bigint not null default 0 check (shipping_fee >= 0),
  total bigint not null check (total >= 0),
  status text not null default 'pending' check (status in ('pending', 'crafting', 'shipped', 'delivering', 'delivered', 'cancelled'))
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_order_code on public.orders (order_code);

-- 4. Feedbacks (reviews, chat escalations, contact)
create table if not exists public.feedbacks (
  id text primary key,
  type text not null check (type in ('review', 'chat_escalation', 'contact')),
  product_id text,
  product_name text,
  customer_name text not null,
  contact text,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  message text not null,
  channel text not null default 'web' check (channel in ('web', 'zalo', 'messenger')),
  status text not null default 'open' check (status in ('open', 'replied', 'resolved', 'hidden')),
  admin_reply text,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedbacks_product on public.feedbacks (product_id, type);
create index if not exists idx_feedbacks_created on public.feedbacks (created_at desc);

-- 5. Store Settings (singleton row id = 'default')
create table if not exists public.store_settings (
  id text primary key default 'default',
  zalo_url text not null default 'https://zalo.me/0786398998',
  messenger_url text not null default 'https://m.me/astrix.jewelry',
  promo_banner text not null default '',
  hotline text not null default '0786 398 998',
  store_email text not null default 'hello@astrix.vn',
  updated_at timestamptz not null default now()
);

-- 6. Webhook Idempotency Log
create table if not exists public.processed_webhook_events (
  event_id text primary key,
  order_id text references public.orders(id) on delete set null,
  provider text not null default 'payos',
  status text not null default 'completed',
  payload jsonb,
  processed_at timestamptz not null default now()
);

-- 7. Distributed Rate Limiting
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 1,
  reset_at timestamptz not null
);

-- Enable Row-Level Security (RLS)
alter table public.products enable row level security;
alter table public.vouchers enable row level security;
alter table public.orders enable row level security;
alter table public.feedbacks enable row level security;
alter table public.store_settings enable row level security;
alter table public.processed_webhook_events enable row level security;
alter table public.rate_limits enable row level security;

-- Public read policies (products, active vouchers, public reviews, settings)
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (active = true);

drop policy if exists "Public read active vouchers" on public.vouchers;
create policy "Public read active vouchers" on public.vouchers
  for select using (active = true);

drop policy if exists "Public read visible reviews" on public.feedbacks;
create policy "Public read visible reviews" on public.feedbacks
  for select using (type = 'review' and status <> 'hidden');

drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings
  for select using (true);

drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders
  for select using (auth.uid() = user_id);

-- Atomic Stock Deduction + Order Insert RPC (prevents race conditions & overselling)
create or replace function public.create_order_atomic(
  p_order jsonb,
  p_stock_decrements jsonb -- [{ "id": "product-id", "qty": 1 }]
)
returns jsonb
language plpgsql
security definer
as $$
declare
  dec_item jsonb;
  v_prod_id text;
  v_qty integer;
  v_current_stock integer;
  v_active boolean;
begin
  -- Lock product rows in deterministic order to avoid deadlocks
  for dec_item in
    select * from jsonb_array_elements(p_stock_decrements)
    order by value->>'id'
  loop
    v_prod_id := dec_item->>'id';
    v_qty := (dec_item->>'qty')::integer;

    if v_qty <= 0 then
      raise exception 'Invalid quantity for product %', v_prod_id;
    end if;

    select stock, active into v_current_stock, v_active
    from public.products
    where id = v_prod_id
    for update;

    if not found then
      raise exception 'PRODUCT_NOT_FOUND:%', v_prod_id;
    end if;

    if not v_active then
      raise exception 'PRODUCT_INACTIVE:%', v_prod_id;
    end if;

    if v_current_stock < v_qty then
      raise exception 'OUT_OF_STOCK:%:%', v_prod_id, v_current_stock;
    end if;

    update public.products
    set stock = stock - v_qty,
        updated_at = now()
    where id = v_prod_id;
  end loop;

  insert into public.orders (
    id, order_code, user_id, created_at, updated_at,
    customer_name, phone, email, address, gift_note,
    payment_method, payment_status, payment_url, qr_code,
    items, subtotal, discount, voucher_code, shipping_fee, total, status
  ) values (
    p_order->>'id',
    nullif(p_order->>'orderCode', '')::bigint,
    nullif(p_order->>'userId', '')::uuid,
    coalesce((p_order->>'createdAt')::timestamptz, now()),
    now(),
    p_order->>'customerName',
    p_order->>'phone',
    nullif(p_order->>'email', ''),
    p_order->>'address',
    nullif(p_order->>'giftNote', ''),
    p_order->>'paymentMethod',
    coalesce(p_order->>'paymentStatus', 'unpaid'),
    nullif(p_order->>'paymentUrl', ''),
    nullif(p_order->>'qrCode', ''),
    coalesce(p_order->'items', '[]'::jsonb),
    (p_order->>'subtotal')::bigint,
    coalesce((p_order->>'discount')::bigint, 0),
    nullif(p_order->>'voucherCode', ''),
    coalesce((p_order->>'shippingFee')::bigint, 0),
    (p_order->>'total')::bigint,
    coalesce(p_order->>'status', 'pending')
  );

  return jsonb_build_object('ok', true, 'id', p_order->>'id');
end;
$$;
