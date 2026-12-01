-- Page appearance is the page's (Allan, 2026-12-01), Notion's way: the font
-- (default, serif, mono), Small text, Full width and Lock editing were kept
-- per browser, so teammates and public links never saw them. Allan took the
-- recommended answers: Lock editing is shared too; a choice someone already
-- made carries over once (the browser saves it to a page that has none);
-- these don't move the Edited stamp or make a history version; exports stay
-- as they are.
--
-- 1. pages.appearance: null (the defaults) or
--      { font: default | serif | mono, small: bool, wide: bool, locked: bool }
--    every key optional; page_appearance_ok checks it.
-- 2. Changing it needs edit rights (guard_page_edit). pages_touch and the
--    history snapshot don't look at it, so neither moves.
-- 3. Public pages get it (get_published_page's page.appearance).

alter table public.pages add column if not exists appearance jsonb;

create or replace function public.page_appearance_ok(p jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p is null
      or (jsonb_typeof(p) = 'object'
          and (select count(*) from jsonb_object_keys(p) k
                where k not in ('font', 'small', 'wide', 'locked')) = 0
          and (p -> 'font' is null or (p ->> 'font') in ('default', 'serif', 'mono'))
          and (p -> 'small' is null or jsonb_typeof(p -> 'small') = 'boolean')
          and (p -> 'wide' is null or jsonb_typeof(p -> 'wide') = 'boolean')
          and (p -> 'locked' is null or jsonb_typeof(p -> 'locked') = 'boolean'));
$$;

alter table public.pages
  add constraint pages_appearance_shape check (public.page_appearance_ok(appearance));

-- Changing how the page looks needs edit rights, like its cover or title.
create or replace function public.guard_page_edit()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  -- System work (no signed-in person) isn't a person editing.
  if auth.uid() is null then
    return new;
  end if;
  -- Only content and state changes need edit rights.
  if (old.title, old.blocks, old.props, old.icon, old.cover, old.appearance,
      old.deleted_at, old.archived_at, old.template_at)
     is not distinct from
     (new.title, new.blocks, new.props, new.icon, new.cover, new.appearance,
      new.deleted_at, new.archived_at, new.template_at)
     and (new.parent_id is not distinct from old.parent_id or new.parent_id is null) then
    return new;
  end if;
  if not public.can_edit_page_row(old) then
    raise exception 'You can view this page but not edit it.' using errcode = '42501';
  end if;
  return new;
end $function$;

-- What a visitor sees: the page at p_page (the published page itself when
-- null) if this link shows it, else null.
create or replace function public.get_published_page(p_token text, p_page uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  l public.page_public_links;
  target uuid;
  pg public.pages;
  path jsonb;
  kids jsonb;
  mentioned jsonb;
  emoji jsonb;
  ws_name text;
  stale int;
  shown uuid[] := '{}';
  related uuid[] := '{}';
  dbs jsonb := '[]'::jsonb;
  missing jsonb := '[]'::jsonb;
  people jsonb;
  d uuid;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{32}$' then
    return null;
  end if;
  select * into l from public.page_public_links where token = p_token and revoked_at is null;
  if l.page_id is null then
    return null;
  end if;
  select name, stale_days into ws_name, stale
    from public.workspaces where id = l.workspace_id and public_links;
  if ws_name is null then
    return null;
  end if;
  target := coalesce(p_page, l.page_id);
  if not public.public_path_ok(l.page_id, l.include_children, target) then
    return null;
  end if;
  select * into pg from public.pages where id = target;

  -- From the published page down to this one.
  with recursive up as (
    select p.id, p.parent_id, p.title, p.icon, 0 as depth from public.pages p where p.id = target
    union all
    select q.id, q.parent_id, q.title, q.icon, u.depth + 1
      from public.pages q join up u on q.id = u.parent_id
     where u.depth < 50 and u.id <> l.page_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'icon', icon) order by depth desc), '[]'::jsonb)
    into path from up;

  -- Its sub-pages this link shows (not a database's rows, which its views
  -- list, nor databases placed on the page, which show in place).
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'icon', c.icon, 'is_database', c.is_database)
                            order by c.position nulls last, c.created_at), '[]'::jsonb)
    into kids
    from public.pages c
   where l.include_children
     and c.parent_id = target
     and c.database_id is null
     and c.deleted_at is null and c.archived_at is null and c.template_at is null
     and c.access_type::text = 'workspace'
     and not (c.is_database and public.public_places(target, c.id));

  -- The pages it mentions that this link shows (others read "Private page").
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'icon', m.icon)), '[]'::jsonb)
    into mentioned
    from public.pages m
   where m.id in (
           select public.safe_uuid(x[1])
             from regexp_matches(coalesce(pg.blocks::text, ''), 'page:([0-9a-f-]{36})', 'g') as x)
     and public.public_path_ok(l.page_id, l.include_children, m.id);

  -- The workspace's custom emoji it uses.
  select coalesce(jsonb_agg(jsonb_build_object('name', e.name, 'path', e.path)), '[]'::jsonb)
    into emoji
    from public.custom_emoji e
   where e.workspace_id = l.workspace_id
     and (coalesce(pg.blocks::text, '') || ' ' || coalesce(pg.icon, '')) like '%:' || e.name || ':%';

  -- The databases it shows: the views placed in it, the database itself,
  -- and the database a row belongs to (its properties).
  for d in
    select distinct x.id from (
      select public.safe_uuid(v #>> '{}') as id
        from jsonb_path_query(coalesce(pg.blocks, '[]'::jsonb),
                              'lax $.** ? (@.type == "view").view.database_id') as v
      union select case when pg.is_database then pg.id end
      union select pg.database_id
    ) x
    where x.id is not null
  loop
    if public.public_db_ok(l.page_id, l.include_children, d) then
      shown := shown || d;
      dbs := dbs || jsonb_build_array(public.public_database_json(
        d, 'here',
        l.include_children and public.public_path_ok(l.page_id, l.include_children, d),
        d = pg.id));
    elsif public.database_is_public(d) then
      shown := shown || d;
      dbs := dbs || jsonb_build_array(public.public_database_json(d, 'elsewhere', false, false));
    elsif exists (select 1 from public.pages where id = d and workspace_id = l.workspace_id) then
      missing := missing || to_jsonb(d::text);
    end if;
  end loop;

  -- Databases their relations point at, when public, so relations read
  -- titles and rollups have values (one level; rows never open from here).
  select coalesce(array_agg(distinct t.id), '{}') into related
    from (
      select public.safe_uuid(coalesce(
               pd.config ->> 'database_id',
               (select near.database_id::text from public.property_defs near
                 where near.key = pd.config ->> 'of' and near.workspace_id = pd.workspace_id))) as id
        from public.property_defs pd
       where pd.database_id = any(shown) and pd.archived_at is null and pd.type::text = 'relation'
    ) t
   where t.id is not null and not (t.id = any(shown));
  foreach d in array related loop
    if public.database_is_public(d) then
      dbs := dbs || jsonb_build_array(public.public_database_json(d, 'related', false, false));
    end if;
  end loop;

  -- The people the shown values name, by name only.
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', pr.id, 'name', pr.full_name, 'tint', pr.avatar_tint, 'ink', pr.avatar_ink)), '[]'::jsonb)
    into people
    from public.profiles pr
   where pr.id in (
           select public.safe_uuid(u)
             from jsonb_array_elements(dbs || jsonb_build_array(jsonb_build_object(
                    -- The opened page's own values (a row's property strip).
                    'properties', coalesce((select x -> 'properties' from jsonb_array_elements(dbs) x
                                             where x ->> 'id' = pg.database_id::text limit 1), '[]'::jsonb),
                    'rows', jsonb_build_array(jsonb_build_object(
                      'created_by', pg.created_by, 'edited_by', pg.edited_by,
                      'verified_by', pg.verified_by, 'props', pg.props))))) db,
                  jsonb_array_elements(db -> 'rows') r,
                  lateral (
                    select r ->> 'created_by' as u
                    union all select r ->> 'edited_by'
                    union all select r ->> 'verified_by'
                    union all
                    select case jsonb_typeof(r -> 'props' -> (p ->> 'key'))
                             when 'string' then r -> 'props' ->> (p ->> 'key') end
                      from jsonb_array_elements(db -> 'properties') p
                     where p ->> 'type' = 'person'
                    union all
                    select e #>> '{}'
                      from jsonb_array_elements(db -> 'properties') p,
                           jsonb_array_elements(case jsonb_typeof(r -> 'props' -> (p ->> 'key'))
                                                  when 'array' then r -> 'props' -> (p ->> 'key')
                                                  else '[]'::jsonb end) e
                     where p ->> 'type' = 'person'
                  ) ids
            where u is not null);

  return jsonb_build_object(
    'workspace', ws_name,
    'root', l.page_id,
    'page', jsonb_build_object(
      'id', pg.id,
      'title', pg.title,
      'icon', pg.icon,
      'blocks', coalesce(pg.blocks, '[]'::jsonb),
      'is_database', pg.is_database,
      'database_id', pg.database_id,
      'props', coalesce(pg.props, '{}'::jsonb),
      'row_number', pg.row_number,
      'created_at', pg.created_at,
      'created_by', pg.created_by,
      'edited_at', pg.edited_at,
      'edited_by', pg.edited_by,
      'verified_at', pg.verified_at,
      'verified_by', pg.verified_by,
      'cover', pg.cover,
      'appearance', pg.appearance),
    'path', path,
    'children', kids,
    'mentioned', mentioned,
    'emoji', emoji,
    'databases', dbs,
    'unavailable', missing,
    'people', people,
    'stale_days', coalesce(stale, 30));
end $$;

revoke all on function public.get_published_page(text, uuid) from public;
grant execute on function public.get_published_page(text, uuid) to anon, authenticated;
