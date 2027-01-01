-- Migração 0001: ativação do censo público e solicitações com múltiplos animais.
-- Executada depois de 0000_criar_base_censo_animais.sql pelo Drizzle Kit.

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


-- Migração funcional do Censo de Animais — Setor de Chácaras Lurdes Meireles
-- Execute depois de drizzle/migrations/0000_criar_base_censo_animais.sql.
-- Não insere moradores nem animais fictícios.

create table if not exists public.solicitacao_animais (
  id uuid primary key default gen_random_uuid(),
  solicitacao_id uuid not null references public.solicitacoes_publicas(id) on delete cascade,
  nome text not null,
  especie text not null check (especie in ('cao','gato','outro')),
  sexo text not null default 'desconhecido' check (sexo in ('macho','femea','desconhecido')),
  raca text,
  porte text,
  cor text,
  idade_estimada text,
  data_nascimento date,
  castrado boolean not null default false,
  microchip text,
  condicoes_especiais text,
  doencas_conhecidas text,
  alergias text,
  observacoes text,
  classificacao_vacinacao text not null default 'HISTORICO_DESCONHECIDO',
  foto_path text,
  created_at timestamptz not null default now()
);
create index if not exists solicitacao_animais_solicitacao_idx on public.solicitacao_animais(solicitacao_id);
alter table public.solicitacao_animais enable row level security;
drop policy if exists "Equipe lê animais da solicitação" on public.solicitacao_animais;
create policy "Equipe lê animais da solicitação" on public.solicitacao_animais
for select to authenticated using ((select public.is_staff((select auth.uid()))));
grant select on public.solicitacao_animais to authenticated;

alter table public.solicitacoes_publicas drop constraint if exists solicitacoes_publicas_status_check;
alter table public.solicitacoes_publicas add constraint solicitacoes_publicas_status_check check (status in ('pendente','aprovado','rejeitado','correcao_solicitada'));

alter table public.solicitacoes_publicas
  add column if not exists consentimento_lgpd boolean not null default false,
  add column if not exists consentimento_em timestamptz,
  add column if not exists rua_nome text,
  add column if not exists chacara_nome text,
  add column if not exists referencia text,
  add column if not exists confirmou_responsavel boolean not null default false,
  add column if not exists autoriza_nome_relatorio boolean not null default false,
  add column if not exists qtd_animais integer not null default 1;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('censo-anexos','censo-anexos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.submit_public_request(p_payload jsonb)
returns text language plpgsql security definer set search_path=public
as $$
declare
  v_protocol text;
  v_request_id uuid;
  v_animals jsonb;
  v_animal jsonb;
  v_first jsonb;
  v_phone text;
  v_rua_id uuid;
  v_chacara_id uuid;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if coalesce(p_payload->>'consentimento_lgpd','false') <> 'true' then raise exception 'É necessário aceitar o aviso de privacidade.'; end if;
  if length(regexp_replace(coalesce(p_payload->>'telefone',''), '[^0-9]','','g')) < 10 then raise exception 'Informe telefone válido com DDD.'; end if;
  if length(trim(coalesce(p_payload->>'responsavel_nome',''))) < 2 then raise exception 'Informe o nome do responsável.'; end if;
  if length(trim(coalesce(p_payload->>'chacara_identificacao',''))) < 1 then raise exception 'Informe a identificação da chácara.'; end if;
  if coalesce(p_payload->>'confirmou_responsavel','false') <> 'true' then raise exception 'Confirme que você é responsável ou autorizado.'; end if;
  v_animals := p_payload->'animais';
  if coalesce(jsonb_typeof(v_animals),'') <> 'array' then raise exception 'Informe a lista de animais.'; end if;
  if jsonb_array_length(v_animals) < 1 or jsonb_array_length(v_animals) > 30 then raise exception 'Cadastre de 1 a 30 animais.'; end if;
  v_first := v_animals->0;
  v_phone := trim(p_payload->>'telefone');
  v_rua_id := nullif(p_payload->>'rua_id','')::uuid;
  if v_rua_id is null and nullif(trim(p_payload->>'rua_nome'),'') is not null then
    select r.id into v_rua_id from public.ruas r join public.setores st on st.id=r.setor_id
    where st.nome='Setor de Chácaras Lurdes Meireles' and lower(r.nome)=lower(trim(p_payload->>'rua_nome')) and r.ativo limit 1;
  end if;
  v_chacara_id := nullif(p_payload->>'chacara_id','')::uuid;
  if v_rua_id is not null and not exists(select 1 from public.ruas where id=v_rua_id and ativo) then raise exception 'Rua inválida.'; end if;
  if v_chacara_id is not null and not exists(select 1 from public.chacaras where id=v_chacara_id and ativo) then raise exception 'Chácara inválida.'; end if;

  perform set_config('app.censo_consentimento_lgpd','true',true);
  perform set_config('app.censo_rua_nome',left(coalesce(p_payload->>'rua_nome',''),120),true);
  perform set_config('app.censo_chacara_nome',left(coalesce(p_payload->>'chacara_identificacao',''),120),true);

  insert into public.solicitacoes_publicas(
    nome_tutor,telefone_tutor,email_tutor,rua_id,chacara_id,numero,complemento,
    nome_animal,especie,sexo,raca,porte,cor,idade_estimada,castrado,observacoes,
    consentimento_lgpd,consentimento_em,rua_nome,chacara_nome,referencia,
    confirmou_responsavel,autoriza_nome_relatorio,qtd_animais
  ) values (
    left(trim(p_payload->>'responsavel_nome'),120),v_phone,nullif(trim(p_payload->>'email'),''),v_rua_id,v_chacara_id,
    nullif(trim(p_payload->>'numero'),''),nullif(trim(p_payload->>'endereco'), ''),
    left(trim(v_first->>'nome'),120),coalesce(v_first->>'especie','cao'),coalesce(v_first->>'sexo','desconhecido'),
    nullif(left(trim(v_first->>'raca'),120),''),nullif(left(trim(v_first->>'porte'),40),''),nullif(left(trim(v_first->>'cor'),80),''),
    nullif(left(trim(v_first->>'idade_aproximada'),60),''),coalesce((v_first->>'castrado')::boolean,false),
    nullif(left(trim(p_payload->>'observacoes_chacara'),2000),''),true,now(),
    left(coalesce(p_payload->>'rua_nome',''),120),left(coalesce(p_payload->>'chacara_identificacao',''),120),
    nullif(left(trim(p_payload->>'referencia'),300),''),true,
    coalesce((p_payload->>'autoriza_nome_relatorio')::boolean,false),jsonb_array_length(v_animals)
  ) returning id,protocolo into v_request_id,v_protocol;

  for v_animal in select value from jsonb_array_elements(v_animals) loop
    if length(trim(coalesce(v_animal->>'nome',''))) < 1 then raise exception 'Todo animal precisa de nome.'; end if;
    if coalesce(v_animal->>'especie','') not in ('cao','gato','outro') then raise exception 'Espécie inválida.'; end if;
    if coalesce(v_animal->>'sexo','desconhecido') not in ('macho','femea','desconhecido') then raise exception 'Sexo inválido.'; end if;
    insert into public.solicitacao_animais(
      solicitacao_id,nome,especie,sexo,raca,porte,cor,idade_estimada,castrado,microchip,
      condicoes_especiais,doencas_conhecidas,alergias,observacoes,classificacao_vacinacao,foto_path
    ) values (
      v_request_id,left(trim(v_animal->>'nome'),120),v_animal->>'especie',coalesce(v_animal->>'sexo','desconhecido'),
      nullif(left(trim(v_animal->>'raca'),120),''),nullif(left(trim(v_animal->>'porte'),40),''),
      nullif(left(trim(v_animal->>'cor'),80),''),nullif(left(trim(v_animal->>'idade_aproximada'),60),''),
      coalesce((v_animal->>'castrado')::boolean,false),nullif(left(trim(v_animal->>'microchip'),80),''),
      nullif(left(trim(v_animal->>'condicoes_especiais'),1000),''),nullif(left(trim(v_animal->>'doencas_conhecidas'),1000),''),
      nullif(left(trim(v_animal->>'alergias'),1000),''),nullif(left(trim(v_animal->>'observacoes'),2000),''),
      coalesce(v_animal->>'classificacao_vacinacao','HISTORICO_DESCONHECIDO'),
      nullif(v_animal->>'foto_path','')
    );
  end loop;
  return v_protocol;
end;
$$;
revoke all on function public.submit_public_request(jsonb) from public;
grant execute on function public.submit_public_request(jsonb) to anon,authenticated,service_role;

drop function if exists public.consultar_protocolo(text);
create function public.consultar_protocolo(p_protocolo text,p_ultimos4 text)
returns table(protocolo text,status text,created_at timestamptz,updated_at timestamptz,rua_nome text,chacara_nome text,qtd_animais integer,review_notes text)
language sql stable security definer set search_path=public
as $$
  select s.protocolo,s.status,s.created_at,s.updated_at,s.rua_nome,s.chacara_nome,s.qtd_animais,s.review_notes
  from public.solicitacoes_publicas s
  where s.protocolo=upper(trim(p_protocolo))
    and right(regexp_replace(coalesce(s.telefone_tutor,''),'[^0-9]','','g'),4)=right(regexp_replace(coalesce(p_ultimos4,''),'[^0-9]','','g'),4)
    and length(regexp_replace(coalesce(p_ultimos4,''),'[^0-9]','','g'))=4;
$$;
revoke all on function public.consultar_protocolo(text,text) from public;
grant execute on function public.consultar_protocolo(text,text) to anon,authenticated,service_role;

create or replace function public.review_public_request(p_request_id uuid,p_decisao text,p_review_notes text default '')
returns uuid language plpgsql security definer set search_path=public
as $$
declare
  v_request public.solicitacoes_publicas%rowtype;
  v_tutor_id uuid;
  v_animal_id uuid;
  v_chacara_id uuid;
  v_setor_id uuid;
  v_item record;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Apenas administradores podem revisar solicitações.'; end if;
  if p_decisao not in ('aprovar','rejeitar','correcao') then raise exception 'Decisão inválida.'; end if;
  select * into v_request from public.solicitacoes_publicas where id=p_request_id for update;
  if not found then raise exception 'Solicitação não encontrada.'; end if;
  if v_request.status <> 'pendente' then raise exception 'Esta solicitação já foi revisada.'; end if;
  if p_decisao='rejeitar' then
    update public.solicitacoes_publicas set status='rejeitado',reviewed_by=auth.uid(),reviewed_at=now(),review_notes=nullif(left(p_review_notes,2000),'') where id=p_request_id;
    return null;
  elsif p_decisao='correcao' then
    update public.solicitacoes_publicas set status='correcao_solicitada',reviewed_by=auth.uid(),reviewed_at=now(),review_notes=nullif(left(p_review_notes,2000),'') where id=p_request_id;
    return null;
  end if;
  v_chacara_id := v_request.chacara_id;
  if v_chacara_id is null and v_request.rua_id is not null and nullif(trim(v_request.chacara_nome),'') is not null then
    select setor_id into v_setor_id from public.ruas where id=v_request.rua_id;
    if v_setor_id is not null then
      insert into public.chacaras(setor_id,nome,codigo) values(v_setor_id,left(trim(v_request.chacara_nome),120),left(trim(v_request.numero),40))
      on conflict(setor_id,nome) do update set ativo=true returning id into v_chacara_id;
    end if;
  end if;
  insert into public.tutores(nome_completo,telefone,email,rua_id,chacara_id,numero,complemento,observacoes,created_by)
  values(v_request.nome_tutor,v_request.telefone_tutor,v_request.email_tutor,v_request.rua_id,v_chacara_id,v_request.numero,v_request.complemento,v_request.referencia,auth.uid())
  returning id into v_tutor_id;

  for v_item in select * from public.solicitacao_animais where solicitacao_id=p_request_id order by created_at loop
    insert into public.animais(nome,especie,sexo,raca,porte,cor,idade_estimada,castrado,microchip,tutor_id,rua_id,chacara_id,observacoes,foto_path,created_by)
    values(v_item.nome,v_item.especie,v_item.sexo,v_item.raca,v_item.porte,v_item.cor,v_item.idade_estimada,v_item.castrado,v_item.microchip,v_tutor_id,v_request.rua_id,v_chacara_id,v_item.observacoes,v_item.foto_path,auth.uid())
    returning id into v_animal_id;
    if v_item.foto_path is not null then
      insert into public.anexos(animal_id,storage_path,nome_arquivo,mime_type,created_by)
      values(v_animal_id,v_item.foto_path,split_part(v_item.foto_path,'/',-1),'image/jpeg',auth.uid()) on conflict(storage_path) do nothing;
    end if;
  end loop;
  update public.solicitacoes_publicas set status='aprovado',animal_id=v_animal_id,reviewed_by=auth.uid(),reviewed_at=now(),review_notes=nullif(left(p_review_notes,2000),'') where id=p_request_id;
  return v_animal_id;
end;
$$;
revoke all on function public.review_public_request(uuid,text,text) from public,anon;
grant execute on function public.review_public_request(uuid,text,text) to authenticated,service_role;

-- RLS: somente equipe consulta solicitações e anexos; consulta pública só pela RPC protegida.

