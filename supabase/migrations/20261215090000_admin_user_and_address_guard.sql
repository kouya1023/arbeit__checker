-- 管理者の仕組みと、店舗の住所の保護。
--
-- 1. admin_user: 管理者の一覧。管理者の追加・削除は Supabase の SQL Editor からだけ行う。
--    （アプリの利用者は、自分の行を読めるだけ。自分を管理者にすることはできない）
-- 2. is_admin(): ログイン中のユーザーが管理者かどうか。画面の「管理画面」の表示判定に使う。
-- 3. store.adress の保護: すでに登録されている住所は、管理者だけが変更できる。
--    住所が空の店舗に、初めて住所を入れること（投稿時の自動入力）は、誰でもできる。
--
-- 管理者の登録例（SQL Editor で実行。メールアドレスは書き換える）:
--   insert into public.admin_user (user_id)
--   select id from auth.users where email = 'eXXXXXX@cs.u-ryukyu.ac.jp';

create table if not exists public.admin_user (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admin_user enable row level security;

drop policy if exists "read own admin row" on public.admin_user;
create policy "read own admin row"
  on public.admin_user
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- 書き込みのポリシーは作らない。念のため権限そのものも外し、読み取りだけを許可する。
revoke all on public.admin_user from anon, authenticated;
grant select on public.admin_user to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_user where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 登録済みの住所の変更を、管理者だけに制限する。
-- Supabase の管理画面・SQL Editor・service_role からの変更は、今までどおり可能。
create or replace function public.protect_store_address()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.adress is distinct from old.adress
     and coalesce(auth.role(), '') in ('anon', 'authenticated')
     and btrim(coalesce(old.adress, '')) <> ''
     and not public.is_admin() then
    raise exception '登録済みの住所は管理者だけが変更できます' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_store_address on public.store;
create trigger protect_store_address
before update of adress on public.store
for each row execute function public.protect_store_address();
