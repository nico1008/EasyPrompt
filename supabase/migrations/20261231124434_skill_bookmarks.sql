-- Skill bookmarks are references. Keep the existing unique key and owner-only RLS.
alter table public.bookmarks drop constraint bookmarks_target_kind_check;
alter table public.bookmarks add constraint bookmarks_target_kind_check
  check (target_kind in ('catalog', 'example_prompt', 'user_template', 'user_prompt', 'catalog_workflow', 'user_workflow', 'skill'));
alter table public.bookmarks add constraint bookmarks_skill_key_check
  check (target_kind <> 'skill' or (
    char_length(target_key) between 1 and 120 and
    target_key ~ '^[A-Za-z0-9_-][A-Za-z0-9_.-]*(/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*$'
  ));

-- These public routes must not shadow a username.
alter table public.profiles add constraint profiles_catalog_routes_check
  check (username not in ('settings', 'skills', 'workflows'));

create or replace function public.username_available(p_username text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  with normalized as (
    select lower(trim(coalesce(p_username, ''))) as username
  )
  select username ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and char_length(username) between 3 and 30
    and username not in (
      'account', 'api', 'auth', 'build', 'forgot-password', 'how-it-works',
      'login', 'my', 'p', 'pricing', 'privacy', 'prompts', 'reset-password',
      's', 'settings', 'signup', 'skills', 'submit-template', 'templates',
      'terms', 'u', 'workflows'
    )
    and not exists (
      select 1 from public.profiles p where p.username = normalized.username
    )
  from normalized
$$;
