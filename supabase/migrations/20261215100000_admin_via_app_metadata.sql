-- 管理者の判定を、admin_user テーブルから auth.users の app_metadata に切り替える。
--
-- ログイン情報（JWT）の app_metadata.role が 'admin' のユーザーを管理者とする。
-- app_metadata は利用者本人が書き換えられない（user_metadata とは違う）ので、
-- 自分で自分を管理者にすることはできない。付与は SQL Editor かダッシュボードからだけ行う。
--
-- 注意: JWT に載るため、付与・剥奪が反映されるのは次のトークン更新（最大1時間後）か、
--       再ログインしたとき。
--
-- 管理者の付与（SQL Editor で実行。メールアドレスは書き換える）:
--   update auth.users
--   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--   where email = 'eXXXXXX@cs.u-ryukyu.ac.jp';
--
-- 管理者の剥奪:
--   update auth.users
--   set raw_app_meta_data = raw_app_meta_data - 'role'
--   where email = 'eXXXXXX@cs.u-ryukyu.ac.jp';

-- is_admin() の中身だけを置き換える。
-- アプリ（rpc("is_admin")）と、住所の保護トリガー（protect_store_address）は、この関数を呼んでいるので、
-- どちらも自動的に新しい判定になる。
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 使わなくなった admin_user テーブルの削除（任意）。
-- is_admin() はもうこのテーブルを見ない。中身（旧管理者の一覧）が不要なら、次の行を有効にして実行する。
-- drop table if exists public.admin_user;
