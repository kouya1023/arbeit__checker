-- Likes on individual reviews. One row = one user liking one review.
-- The composite primary key guarantees a user can like a review only once.
create table if not exists public.review_like (
  review_id bigint not null references public.review (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

create index if not exists review_like_review_id_idx
  on public.review_like (review_id);

alter table public.review_like enable row level security;

-- Everyone can see the counts.
drop policy if exists "review_like_select" on public.review_like;
create policy "review_like_select"
  on public.review_like for select
  using (true);

-- Signed-in users (anonymous guests included) can only add/remove their own like.
drop policy if exists "review_like_insert" on public.review_like;
create policy "review_like_insert"
  on public.review_like for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "review_like_delete" on public.review_like;
create policy "review_like_delete"
  on public.review_like for delete
  to authenticated
  using (user_id = auth.uid());
