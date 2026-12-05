-- KuNars v0.3. Run once in Supabase SQL Editor as project owner.
-- Additive migration; does not alter auth.users or existing authentication.
begin;
create table public.kn_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (char_length(btrim(display_name)) between 2 and 40),
 username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
 avatar text not null check (avatar in ('clinical','vitalis','neuro','scholar','research','academic','care','pulse','genesis','guardian')),
 created_at timestamptz not null default now(), username_changed_at timestamptz not null default now()
);
create table public.kn_roles (user_id uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('super_admin','admin','moderator','editor')));
create table public.kn_blocks (owner_id uuid references public.kn_profiles(id) on delete cascade, blocked_id uuid references public.kn_profiles(id) on delete cascade, primary key(owner_id,blocked_id), check(owner_id<>blocked_id));
create table public.kn_posts (id uuid primary key default gen_random_uuid(), author_id uuid not null references public.kn_profiles(id) on delete cascade default auth.uid(), body text not null check(char_length(btrim(body)) between 1 and 2000), category text not null check(category in ('General','Anatomy & Physiology','Study tips','Nursing fundamentals','Other subjects')), created_at timestamptz not null default now(), hidden boolean not null default false);
create table public.kn_comments (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.kn_posts(id) on delete cascade, author_id uuid not null references public.kn_profiles(id) on delete cascade default auth.uid(), body text not null check(char_length(btrim(body)) between 1 and 1000), created_at timestamptz not null default now(), hidden boolean not null default false);
create table public.kn_reactions (post_id uuid references public.kn_posts(id) on delete cascade, user_id uuid references public.kn_profiles(id) on delete cascade default auth.uid(), primary key(post_id,user_id));
create table public.kn_reports (id uuid primary key default gen_random_uuid(), reporter_id uuid not null references public.kn_profiles(id) on delete cascade default auth.uid(), post_id uuid references public.kn_posts(id) on delete cascade, comment_id uuid references public.kn_comments(id) on delete cascade, reason text not null check(reason in ('Harassment','Personal information','Spam','Unsafe or misleading content','Other')), created_at timestamptz not null default now(), resolved boolean not null default false, check(num_nonnulls(post_id,comment_id)=1));
create unique index kn_report_post_once on public.kn_reports(reporter_id,post_id) where post_id is not null;
create unique index kn_report_comment_once on public.kn_reports(reporter_id,comment_id) where comment_id is not null;
create table public.kn_about (id integer primary key check(id=1), title text not null check(char_length(title) between 1 and 100), description text not null check(char_length(description) between 1 and 3000), mission text not null check(char_length(mission) between 1 and 1500), vision text not null check(char_length(vision) between 1 and 1500), news text not null check(char_length(news)<=3000), updated_at timestamptz not null default now());
insert into public.kn_about(id,title,description,mission,vision,news) values(1,'About KuNars','KuNars is an independent educational platform dedicated to Filipino nursing students.','To make nursing education more accessible and collaborative.','A connected generation of knowledgeable, compassionate and competent Filipino nurses.','v0.3 — Student profiles, community and reading comfort.');
create table public.kn_audit (id bigint generated always as identity primary key, actor uuid not null, action text not null, target text not null, created_at timestamptz not null default now());
create index kn_posts_feed on public.kn_posts(created_at desc,id);
create index kn_posts_author on public.kn_posts(author_id,created_at desc);
create index kn_comments_post on public.kn_comments(post_id,created_at);
create index kn_comments_author on public.kn_comments(author_id);
create index kn_blocks_reverse on public.kn_blocks(blocked_id,owner_id);
create index kn_reports_queue on public.kn_reports(resolved,created_at);
-- Helpers use fixed search_path and only the authenticated caller's identity.
create function public.kn_my_role() returns text language sql stable security definer set search_path='' as $$ select coalesce((select role from public.kn_roles where user_id=auth.uid()),'student') $$;
create function public.kn_can_moderate() returns boolean language sql stable security definer set search_path='' as $$ select public.kn_my_role() in ('super_admin','admin','moderator') $$;
create function public.kn_can_admin() returns boolean language sql stable security definer set search_path='' as $$ select public.kn_my_role() in ('super_admin','admin') $$;
create function public.kn_visible(other_id uuid) returns boolean language sql stable security definer set search_path='' as $$ select auth.uid() is not null and not exists(select 1 from public.kn_blocks b where (b.owner_id=auth.uid() and b.blocked_id=other_id) or (b.blocked_id=auth.uid() and b.owner_id=other_id)) $$;
create function public.kn_post_visible(pid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.kn_posts p where p.id=pid and not p.hidden and public.kn_visible(p.author_id)) $$;
create function public.kn_comment_visible(cid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.kn_comments c where c.id=cid and not c.hidden and public.kn_visible(c.author_id) and public.kn_post_visible(c.post_id)) $$;
create function public.kn_save_profile(p_name text,p_username text,p_avatar text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); existing public.kn_profiles%rowtype; handle text:=lower(btrim(p_username));
begin
 if me is null then raise exception 'Sign in first'; end if;
 if handle in ('admin','administrator','kunars','support','moderator','super_admin','system','staff','official') then raise exception 'This username is reserved'; end if;
 perform pg_advisory_xact_lock(hashtextextended(me::text,0));
 select * into existing from public.kn_profiles where id=me;
 if not found then insert into public.kn_profiles(id,display_name,username,avatar) values(me,btrim(p_name),handle,p_avatar);
 else
  if existing.username<>handle and now()<existing.username_changed_at+interval '72 hours' then raise exception 'Username can only change every 3 days'; end if;
  update public.kn_profiles set display_name=btrim(p_name),username=handle,avatar=p_avatar,username_changed_at=case when existing.username<>handle then now() else existing.username_changed_at end where id=me;
 end if;
end $$;
-- Posting limits applied to normal API writes as well as the UI. Serialize per author.
create function public.kn_rate_limit() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if new.author_id<>auth.uid() or auth.uid() is null then raise exception 'Invalid author'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.author_id::text,1));
 if TG_TABLE_NAME='kn_posts' then select count(*) into n from public.kn_posts where author_id=new.author_id and created_at>now()-interval '1 minute'; if n>=3 then raise exception 'Please wait before posting again'; end if;
 else select count(*) into n from public.kn_comments where author_id=new.author_id and created_at>now()-interval '1 minute'; if n>=8 then raise exception 'Please wait before commenting again'; end if; end if;
 return new;
end $$;
create trigger kn_post_rate before insert on public.kn_posts for each row execute function public.kn_rate_limit();
create trigger kn_comment_rate before insert on public.kn_comments for each row execute function public.kn_rate_limit();
create function public.kn_publish_about(p_title text,p_description text,p_mission text,p_vision text,p_news text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not public.kn_can_admin() then raise exception 'Not authorized'; end if;
 update public.kn_about set title=btrim(p_title),description=btrim(p_description),mission=btrim(p_mission),vision=btrim(p_vision),news=btrim(p_news),updated_at=now() where id=1;
 insert into public.kn_audit(actor,action,target) values(auth.uid(),'publish_about','1'); end $$;
create function public.kn_moderate(p_kind text,p_id uuid,p_hide boolean) returns void language plpgsql security definer set search_path='' as $$ begin
 if not public.kn_can_moderate() then raise exception 'Not authorized'; end if;
 if p_kind='post' then update public.kn_posts set hidden=p_hide where id=p_id;
 elsif p_kind='comment' then update public.kn_comments set hidden=p_hide where id=p_id;
 else raise exception 'Invalid content type'; end if;
 if not found then raise exception 'Content not found'; end if;
 insert into public.kn_audit(actor,action,target) values(auth.uid(),case when p_hide then 'hide_' else 'restore_' end||p_kind,p_id::text); end $$;
create function public.kn_resolve_report(p_id uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 if not public.kn_can_moderate() then raise exception 'Not authorized'; end if;
 update public.kn_reports set resolved=true where id=p_id;
 insert into public.kn_audit(actor,action,target) values(auth.uid(),'resolve_report',p_id::text); end $$;
create function public.kn_set_role(p_user uuid,p_role text) returns void language plpgsql security definer set search_path='' as $$ begin
 if public.kn_my_role()<>'super_admin' then raise exception 'Not authorized'; end if;
 if p_user=auth.uid() then raise exception 'You cannot change your own role'; end if;
 perform pg_advisory_xact_lock(9371303);
 if not exists(select 1 from public.kn_profiles where id=p_user) then raise exception 'Profile not found'; end if;
 if p_role='student' then delete from public.kn_roles where user_id=p_user;
 elsif p_role in ('super_admin','admin','moderator','editor') then insert into public.kn_roles(user_id,role) values(p_user,p_role) on conflict(user_id) do update set role=excluded.role;
 else raise exception 'Invalid role'; end if;
 insert into public.kn_audit(actor,action,target) values(auth.uid(),'set_role:'||p_role,p_user::text); end $$;
-- Enable RLS and explicitly remove inherited API privileges.
do $$ declare t text; begin foreach t in array array['kn_profiles','kn_roles','kn_blocks','kn_posts','kn_comments','kn_reactions','kn_reports','kn_about','kn_audit'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from public, anon, authenticated',t); end loop; end $$;
grant select on public.kn_profiles,public.kn_roles,public.kn_blocks,public.kn_posts,public.kn_comments,public.kn_reactions,public.kn_reports,public.kn_about,public.kn_audit to authenticated;
grant insert(owner_id,blocked_id),delete on public.kn_blocks to authenticated;
grant insert(body,category),delete on public.kn_posts to authenticated;
grant insert(post_id,body),delete on public.kn_comments to authenticated;
grant insert(post_id),delete on public.kn_reactions to authenticated;
grant insert(post_id,comment_id,reason) on public.kn_reports to authenticated;
grant select on public.kn_about to anon;
create policy kn_profile_read on public.kn_profiles for select to authenticated using(id=auth.uid() or public.kn_visible(id));
create policy kn_roles_read on public.kn_roles for select to authenticated using(user_id=auth.uid() or public.kn_my_role()='super_admin');
create policy kn_blocks_read on public.kn_blocks for select to authenticated using(owner_id=auth.uid());
create policy kn_blocks_add on public.kn_blocks for insert to authenticated with check(owner_id=auth.uid());
create policy kn_blocks_remove on public.kn_blocks for delete to authenticated using(owner_id=auth.uid());
create policy kn_posts_read on public.kn_posts for select to authenticated using((not hidden and public.kn_visible(author_id)) or author_id=auth.uid() or public.kn_can_moderate());
create policy kn_posts_add on public.kn_posts for insert to authenticated with check(author_id=auth.uid() and not hidden);
create policy kn_posts_remove on public.kn_posts for delete to authenticated using(author_id=auth.uid());
create policy kn_comments_read on public.kn_comments for select to authenticated using((not hidden and public.kn_visible(author_id) and public.kn_post_visible(post_id)) or author_id=auth.uid() or public.kn_can_moderate());
create policy kn_comments_add on public.kn_comments for insert to authenticated with check(author_id=auth.uid() and not hidden and public.kn_post_visible(post_id));
create policy kn_comments_remove on public.kn_comments for delete to authenticated using(author_id=auth.uid());
create policy kn_reactions_read on public.kn_reactions for select to authenticated using(public.kn_post_visible(post_id) and public.kn_visible(user_id));
create policy kn_reactions_add on public.kn_reactions for insert to authenticated with check(user_id=auth.uid() and public.kn_post_visible(post_id));
create policy kn_reactions_remove on public.kn_reactions for delete to authenticated using(user_id=auth.uid());
create policy kn_reports_read on public.kn_reports for select to authenticated using(reporter_id=auth.uid() or public.kn_can_moderate());
create policy kn_reports_add on public.kn_reports for insert to authenticated with check(reporter_id=auth.uid() and not resolved and ((post_id is not null and public.kn_post_visible(post_id)) or (comment_id is not null and public.kn_comment_visible(comment_id))));
create policy kn_about_read on public.kn_about for select to anon,authenticated using(true);
create policy kn_audit_read on public.kn_audit for select to authenticated using(public.kn_can_admin());
-- New functions default to PUBLIC EXECUTE in PostgreSQL. Remove that default explicitly.
do $$ declare f record; begin for f in select p.oid::regprocedure as sig,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('kn_my_role','kn_can_moderate','kn_can_admin','kn_visible','kn_post_visible','kn_comment_visible','kn_save_profile','kn_rate_limit','kn_publish_about','kn_moderate','kn_resolve_report','kn_set_role') loop execute format('revoke all on function %s from public, anon, authenticated',f.sig); if f.proname<>'kn_rate_limit' then execute format('grant execute on function %s to authenticated',f.sig); end if; end loop; end $$;
commit;
