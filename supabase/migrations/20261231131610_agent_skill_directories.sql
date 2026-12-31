-- Agent packages often live under .claude/skills, .agents/skills or .github/skills.
-- Permit an optional leading dot on a nested segment. Reject empty, . and .. segments.
alter table public.bookmarks drop constraint bookmarks_skill_key_check;
alter table public.bookmarks add constraint bookmarks_skill_key_check
  check (target_kind <> 'skill' or (
    char_length(target_key) between 1 and 120 and
    target_key ~ '^[A-Za-z0-9_-][A-Za-z0-9_.-]*(/[.]?[A-Za-z0-9_-][A-Za-z0-9_.-]*)*$'
  ));
