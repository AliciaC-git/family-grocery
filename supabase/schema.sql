-- Run this whole file once in Supabase Dashboard > SQL Editor

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  quantity text,            -- spec the price refers to, e.g. "30s", "1kg"
  notes text,
  image_path text,
  created_at timestamptz default now()
);

create table if not exists price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  price numeric(10,2) not null,
  quantity text,
  recorded_at date not null default current_date,
  source text not null default 'manual',   -- 'manual' | 'purchase'
  trip_item_id uuid unique,
  created_at timestamptz default now()
);

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quantity text,
  category text,
  notes text,
  added_by text,
  checked boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists trips (
  id uuid primary key default gen_random_uuid(),
  trip_date date not null default current_date,
  created_at timestamptz default now()
);

create table if not exists trip_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips(id) on delete cascade,
  name text not null,
  category text,
  quantity text,
  price numeric(10,2),
  notes text,
  added_by text,
  created_at timestamptz default now()
);

alter table price_history add constraint price_history_trip_item_fk
  foreign key (trip_item_id) references trip_items(id) on delete cascade;

-- Row level security: any logged-in user has full access, anonymous has none
do $$
declare t text;
begin
  foreach t in array array['products','price_history','shopping_items','trips','trip_items'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "auth all" on %I', t);
    execute format('create policy "auth all" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Realtime
alter publication supabase_realtime add table shopping_items, products, price_history;

-- Storage bucket for product photos
insert into storage.buckets (id, name, public) values ('product-images','product-images', true)
  on conflict (id) do nothing;

drop policy if exists "auth read images" on storage.objects;
drop policy if exists "auth write images" on storage.objects;
create policy "auth read images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images');
create policy "auth write images" on storage.objects for all to authenticated
  using (bucket_id = 'product-images') with check (bucket_id = 'product-images');
