create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  birth date not null check (birth >= date '1900-01-01' and birth <= current_date),
  gender text check (gender in ('Masculino', 'Feminino', 'Outro')),
  height text,
  weight text,
  cep text not null check (cep ~ '^[0-9]{8}$'),
  street text not null check (length(trim(street)) between 1 and 180),
  number text not null check (length(trim(number)) between 1 and 24),
  neighborhood text not null check (length(trim(neighborhood)) between 1 and 120),
  city text not null check (length(trim(city)) between 1 and 120),
  state text not null check (state in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO')),
  completed_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
create policy "Read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Insert own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
