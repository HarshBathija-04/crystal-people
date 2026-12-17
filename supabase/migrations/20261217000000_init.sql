create extension if not exists vector with schema extensions;

create table public.people (
  id   text primary key,
  name text not null,
  job  text not null,
  role text not null check (role in ('manager', 'employee'))
);

-- One row per employee per month. Saving the same month again updates the row.
create table public.reviews (
  id          bigint generated always as identity primary key,
  employee_id text not null references public.people (id),
  month       date not null check (extract(day from month) = 1),
  quality     smallint not null check (quality between 1 and 5),
  attendance  smallint not null check (attendance between 1 and 5),
  teamwork    smallint not null check (teamwork between 1 and 5),
  comment     text not null check (char_length(comment) between 20 and 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (employee_id, month)
);

-- Search index. One comment covers three topics, so each sentence gets its own vector.
create table public.sentences (
  review_id bigint not null references public.reviews (id) on delete cascade,
  text      text not null,
  embedding extensions.vector(384) not null -- gte-small
);
create index on public.sentences (review_id);

-- Only the Next.js server (secret key) reads or writes. RLS with no policies
-- means a leaked publishable key sees nothing.
alter table public.people  enable row level security;
alter table public.reviews enable row level security;
alter table public.sentences enable row level security;
revoke all on public.people, public.reviews, public.sentences from anon, authenticated;
grant select on public.people to service_role;
grant select, insert, update on public.reviews to service_role;
grant select, insert, delete on public.sentences to service_role;

-- Nearest past sentences by meaning. The employee filter is applied here, in SQL,
-- so one employee's question can never retrieve another employee's review.
-- No vector index: 20 people make about 1,000 sentences a year, and an exact scan is instant.
create function public.match_sentences(
  query   extensions.vector(384),
  k       int,
  only_id text default null,
  skip_id text default null
)
returns table (id bigint, employee_id text, month date, quality smallint,
               attendance smallint, teamwork smallint, comment text, sentence text)
language sql stable
set search_path = public, extensions
as $$
  select r.id, r.employee_id, r.month, r.quality, r.attendance, r.teamwork, r.comment, s.text
  from sentences s join reviews r on r.id = s.review_id
  where (only_id is null or r.employee_id = only_id)
    and (skip_id is null or r.employee_id <> skip_id)
  order by s.embedding <=> query, r.month desc
  limit k;
$$;
revoke execute on function public.match_sentences from public, anon, authenticated;
grant execute on function public.match_sentences to service_role;
