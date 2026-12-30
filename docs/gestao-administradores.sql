-- Gestão de equipe pelo painel administrativo.
-- Execute uma vez no SQL Editor do Lovable Cloud/Supabase após a migração base.

create or replace function public.admin_list_staff()
returns table(user_id uuid, email text, role text)
language sql stable security definer set search_path = public, auth
as $$
  select u.id, u.email::text, ur.role::text
  from public.user_roles ur
  join auth.users u on u.id = ur.user_id
  where public.has_role(auth.uid(), 'admin')
    and ur.role::text in ('admin','operador')
  order by lower(u.email);
$$;
revoke all on function public.admin_list_staff() from public, anon;
grant execute on function public.admin_list_staff() to authenticated;

create or replace function public.admin_manage_staff(p_email text, p_role text)
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user_id uuid;
  v_admin_count integer;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Apenas administradores podem gerenciar a equipe.';
  end if;
  if p_role not in ('admin','operador') then
    raise exception 'Permissão inválida.';
  end if;
  if length(trim(coalesce(p_email,''))) > 254 or position('@' in trim(coalesce(p_email,''))) < 2 then
    raise exception 'Informe um e-mail válido.';
  end if;
  select id into v_user_id from auth.users
    where lower(email) = lower(trim(p_email)) limit 1;
  if v_user_id is null then
    raise exception 'Esta conta ainda não existe. Peça à pessoa para realizar o primeiro cadastro e tente novamente.';
  end if;
  insert into public.user_roles(user_id, role)
  values(v_user_id, p_role::public.app_role)
  on conflict(user_id, role) do nothing;
end;
$$;
revoke all on function public.admin_manage_staff(text,text) from public, anon;
grant execute on function public.admin_manage_staff(text,text) to authenticated;
