-- Execute uma única vez no SQL Editor do Supabase/Lovable Cloud, após a migração base.
-- Este arquivo não contém senhas nem chaves. Não publique dados de moradores.

-- 0) Usuários comuns não podem alterar o próprio status active.
drop policy if exists "Usuário atualiza próprio perfil e admin atualiza todos" on public.profiles;
create policy "Somente admin atualiza perfis" on public.profiles
for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

-- 1) Bucket privado para imagens (o portal público atual não envia fotos ainda).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('censo-anexos', 'censo-anexos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- 2) Registrar o consentimento LGPD no banco, e não confiar apenas no checkbox do navegador.
alter table public.solicitacoes_publicas
  add column if not exists consentimento_lgpd boolean not null default false,
  add column if not exists consentimento_em timestamptz,
  add column if not exists rua_nome text,
  add column if not exists chacara_nome text;

create or replace function public.validar_consentimento_lgpd()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(current_setting('app.censo_consentimento_lgpd', true), 'false') <> 'true' then
    raise exception 'É necessário aceitar o aviso de privacidade.';
  end if;
  new.consentimento_lgpd := true;
  new.consentimento_em := now();
  new.rua_nome := nullif(current_setting('app.censo_rua_nome', true), '');
  new.chacara_nome := nullif(current_setting('app.censo_chacara_nome', true), '');
  return new;
end;
$$;

drop trigger if exists exigir_consentimento_lgpd on public.solicitacoes_publicas;
create trigger exigir_consentimento_lgpd
before insert on public.solicitacoes_publicas
for each row execute function public.validar_consentimento_lgpd();

-- A função original é mantida como implementação interna; a nova função valida consentimento e telefone.
do $ begin
  if to_regprocedure('public.submit_public_request_interna(jsonb)') is null then
    execute 'alter function public.submit_public_request(jsonb) rename to submit_public_request_interna';
  end if;
end $;
revoke all on function public.submit_public_request_interna(jsonb) from public, anon, authenticated;

create or replace function public.submit_public_request(p_payload jsonb)
returns text language plpgsql security definer set search_path = public
as $$
begin
  if coalesce(p_payload ->> 'consentimento_lgpd', 'false') <> 'true' then
    raise exception 'É necessário aceitar o aviso de privacidade.';
  end if;
  if length(regexp_replace(coalesce(p_payload ->> 'telefone_tutor',''), '[^0-9]', '', 'g')) < 10 then
    raise exception 'Informe um telefone válido com DDD.';
  end if;
  perform set_config('app.censo_consentimento_lgpd', 'true', true);
  perform set_config('app.censo_rua_nome', left(coalesce(p_payload ->> 'rua_nome',''), 120), true);
  perform set_config('app.censo_chacara_nome', left(coalesce(p_payload ->> 'chacara_nome',''), 120), true);
  return public.submit_public_request_interna(p_payload);
end;
$$;
revoke all on function public.submit_public_request(jsonb) from public;
grant execute on function public.submit_public_request(jsonb) to anon, authenticated, service_role;

-- 3) Criar o setor e as 11 ruas iniciais. Não cria moradores nem animais fictícios.
do $$
declare
  v_setor_id uuid;
  v_rua text;
  v_ruas text[] := array[
    'Rua Paraná','Rua Amapá','Rua Maranhão','Rua Minas Gerais','Rua Alagoas',
    'Rua Brasil','Rua Amazonas','Rua Mato Grosso','Rua Goiás','Rua Vitória','Rua Santa Luzia'
  ];
begin
  insert into public.setores (nome, descricao)
  values ('Setor de Chácaras Lurdes Meireles', 'Valparaíso de Goiás - GO')
  on conflict (nome) do update set descricao = excluded.descricao
  returning id into v_setor_id;

  foreach v_rua in array v_ruas loop
    insert into public.ruas (setor_id, nome)
    values (v_setor_id, v_rua)
    on conflict (setor_id, nome) do nothing;
  end loop;
end;
$$;

-- 4) Primeiro administrador: crie a conta em Authentication > Users e então execute
-- a instrução abaixo substituindo o e-mail pelo endereço exato da pessoa responsável.
-- Não atribua o papel admin a uma conta que não controle.
-- insert into public.user_roles (user_id, role)
-- select id, 'admin'::public.app_role
-- from auth.users
-- where lower(email) = lower('iasyst.site@gmail.com')
-- on conflict (user_id, role) do nothing;
