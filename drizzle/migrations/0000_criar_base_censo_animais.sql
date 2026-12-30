create type public.app_role as enum ('admin', 'operador');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.setores (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  descricao text,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chacaras (
  id uuid primary key default gen_random_uuid(),
  setor_id uuid not null references public.setores(id) on delete restrict,
  nome text not null,
  codigo text,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (setor_id, nome)
);

create table public.ruas (
  id uuid primary key default gen_random_uuid(),
  setor_id uuid not null references public.setores(id) on delete restrict,
  nome text not null,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (setor_id, nome)
);

create table public.tutores (
  id uuid primary key default gen_random_uuid(),
  nome_completo text not null,
  telefone text,
  email text,
  documento text,
  rua_id uuid references public.ruas(id) on delete set null,
  chacara_id uuid references public.chacaras(id) on delete set null,
  numero text,
  complemento text,
  observacoes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.animais (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  especie text not null check (especie in ('cao', 'gato', 'outro')),
  sexo text not null default 'desconhecido' check (sexo in ('macho', 'femea', 'desconhecido')),
  raca text,
  porte text,
  cor text,
  data_nascimento date,
  idade_estimada text,
  castrado boolean not null default false,
  microchip text,
  tutor_id uuid references public.tutores(id) on delete set null,
  rua_id uuid references public.ruas(id) on delete set null,
  chacara_id uuid references public.chacaras(id) on delete set null,
  status text not null default 'ativo' check (status in ('ativo', 'inativo', 'falecido', 'transferido')),
  observacoes text,
  foto_path text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.registros_saude (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references public.animais(id) on delete cascade,
  tipo text not null check (tipo in ('vacinacao', 'saude')),
  titulo text not null,
  data_aplicacao date,
  proxima_dose date,
  veterinario text,
  observacoes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.gerar_protocolo()
returns text
language sql
volatile
set search_path = public
as $$
  select 'LM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20));
$$;

create table public.solicitacoes_publicas (
  id uuid primary key default gen_random_uuid(),
  protocolo text not null unique default public.gerar_protocolo(),
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'rejeitado')),
  nome_tutor text not null,
  telefone_tutor text,
  email_tutor text,
  documento_tutor text,
  rua_id uuid references public.ruas(id) on delete set null,
  chacara_id uuid references public.chacaras(id) on delete set null,
  numero text,
  complemento text,
  nome_animal text not null,
  especie text not null check (especie in ('cao', 'gato', 'outro')),
  sexo text not null default 'desconhecido' check (sexo in ('macho', 'femea', 'desconhecido')),
  raca text,
  porte text,
  cor text,
  idade_estimada text,
  castrado boolean not null default false,
  observacoes text,
  foto_path text,
  animal_id uuid references public.animais(id) on delete set null,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.anexos (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid references public.animais(id) on delete cascade,
  registro_saude_id uuid references public.registros_saude(id) on delete cascade,
  solicitacao_id uuid references public.solicitacoes_publicas(id) on delete cascade,
  storage_path text not null unique,
  nome_arquivo text not null,
  mime_type text,
  tamanho_bytes bigint,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint anexos_um_vinculo check (num_nonnulls(animal_id, registro_saude_id, solicitacao_id) = 1)
);

create table public.auditoria (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  acao text not null,
  entidade text not null,
  entidade_id text,
  dados_anteriores jsonb,
  dados_novos jsonb,
  created_at timestamptz not null default now()
);

create index chacaras_setor_id_idx on public.chacaras(setor_id);
create index ruas_setor_id_idx on public.ruas(setor_id);
create index tutores_rua_id_idx on public.tutores(rua_id);
create index tutores_chacara_id_idx on public.tutores(chacara_id);
create index tutores_created_by_idx on public.tutores(created_by);
create index animais_tutor_id_idx on public.animais(tutor_id);
create index animais_rua_id_idx on public.animais(rua_id);
create index animais_chacara_id_idx on public.animais(chacara_id);
create index animais_created_by_idx on public.animais(created_by);
create index animais_status_created_idx on public.animais(status, created_at desc);
create index registros_saude_animal_data_idx on public.registros_saude(animal_id, data_aplicacao desc);
create index registros_saude_created_by_idx on public.registros_saude(created_by);
create index solicitacoes_status_created_idx on public.solicitacoes_publicas(status, created_at desc);
create index solicitacoes_rua_id_idx on public.solicitacoes_publicas(rua_id);
create index solicitacoes_chacara_id_idx on public.solicitacoes_publicas(chacara_id);
create index solicitacoes_animal_id_idx on public.solicitacoes_publicas(animal_id);
create index solicitacoes_reviewed_by_idx on public.solicitacoes_publicas(reviewed_by);
create index anexos_animal_id_idx on public.anexos(animal_id);
create index anexos_registro_saude_id_idx on public.anexos(registro_saude_id);
create index anexos_solicitacao_id_idx on public.anexos(solicitacao_id);
create index anexos_created_by_idx on public.anexos(created_by);
create index auditoria_created_at_idx on public.auditoria(created_at desc);
create index auditoria_entidade_idx on public.auditoria(entidade, entidade_id);
create index auditoria_actor_id_idx on public.auditoria(actor_id);

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_roles to authenticated;
grant select, insert, update, delete on public.setores, public.chacaras, public.ruas to authenticated;
grant select, insert, update, delete on public.tutores, public.animais, public.registros_saude, public.anexos to authenticated;
grant select on public.solicitacoes_publicas to authenticated;
grant select on public.auditoria to authenticated;
grant all on public.profiles, public.user_roles, public.setores, public.chacaras, public.ruas, public.tutores, public.animais, public.registros_saude, public.solicitacoes_publicas, public.anexos, public.auditoria to service_role;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = _user_id
      and ur.role = _role
      and p.active
  );
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = _user_id
      and ur.role in ('admin', 'operador')
      and p.active
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.auditar_alteracao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_entity_id text;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old);
    v_entity_id := v_old ->> 'id';
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_entity_id := v_new ->> 'id';
  else
    v_new := to_jsonb(new);
    v_entity_id := v_new ->> 'id';
  end if;

  insert into public.auditoria (actor_id, acao, entidade, entidade_id, dados_anteriores, dados_novos)
  values (auth.uid(), lower(tg_op), tg_table_name, v_entity_id, v_old, v_new);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function public.submit_public_request(p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_protocolo text;
  v_nome_tutor text := trim(p_payload ->> 'nome_tutor');
  v_nome_animal text := trim(p_payload ->> 'nome_animal');
  v_email text := nullif(trim(p_payload ->> 'email_tutor'), '');
  v_especie text := p_payload ->> 'especie';
  v_sexo text := coalesce(p_payload ->> 'sexo', 'desconhecido');
  v_foto_path text := nullif(trim(p_payload ->> 'foto_path'), '');
  v_rua_id uuid;
  v_chacara_id uuid;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Dados inválidos.';
  end if;
  if v_nome_tutor is null or char_length(v_nome_tutor) < 2 or char_length(v_nome_tutor) > 120 then
    raise exception 'Informe um nome de responsável válido.';
  end if;
  if v_nome_animal is null or char_length(v_nome_animal) < 1 or char_length(v_nome_animal) > 120 then
    raise exception 'Informe um nome de animal válido.';
  end if;
  if v_email is not null and (char_length(v_email) > 255 or v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') then
    raise exception 'Informe um e-mail válido.';
  end if;
  if char_length(coalesce(p_payload ->> 'telefone_tutor', '')) > 30
     or char_length(coalesce(p_payload ->> 'documento_tutor', '')) > 30
     or char_length(coalesce(p_payload ->> 'raca', '')) > 120
     or char_length(coalesce(p_payload ->> 'porte', '')) > 40
     or char_length(coalesce(p_payload ->> 'cor', '')) > 80
     or char_length(coalesce(p_payload ->> 'idade_estimada', '')) > 60
     or char_length(coalesce(p_payload ->> 'observacoes', '')) > 2000
     or char_length(coalesce(p_payload ->> 'numero', '')) > 20
     or char_length(coalesce(p_payload ->> 'complemento', '')) > 160 then
    raise exception 'Um ou mais campos excedem o tamanho permitido.';
  end if;
  if v_especie not in ('cao', 'gato', 'outro') then
    raise exception 'Espécie inválida.';
  end if;
  if v_sexo not in ('macho', 'femea', 'desconhecido') then
    raise exception 'Sexo inválido.';
  end if;
  if v_foto_path is not null and (v_foto_path not like 'submissions/%' or position('..' in v_foto_path) > 0 or char_length(v_foto_path) > 500) then
    raise exception 'Caminho de imagem inválido.';
  end if;

  v_rua_id := nullif(p_payload ->> 'rua_id', '')::uuid;
  v_chacara_id := nullif(p_payload ->> 'chacara_id', '')::uuid;
  if v_rua_id is not null and not exists (select 1 from public.ruas where id = v_rua_id and ativo) then
    raise exception 'Rua não encontrada.';
  end if;
  if v_chacara_id is not null and not exists (select 1 from public.chacaras where id = v_chacara_id and ativo) then
    raise exception 'Chácara não encontrada.';
  end if;

  insert into public.solicitacoes_publicas (
    nome_tutor, telefone_tutor, email_tutor, documento_tutor, rua_id, chacara_id,
    numero, complemento, nome_animal, especie, sexo, raca, porte, cor,
    idade_estimada, castrado, observacoes, foto_path
  ) values (
    v_nome_tutor,
    nullif(trim(p_payload ->> 'telefone_tutor'), ''),
    v_email,
    nullif(trim(p_payload ->> 'documento_tutor'), ''),
    v_rua_id,
    v_chacara_id,
    nullif(trim(p_payload ->> 'numero'), ''),
    nullif(trim(p_payload ->> 'complemento'), ''),
    v_nome_animal,
    v_especie,
    v_sexo,
    nullif(trim(p_payload ->> 'raca'), ''),
    nullif(trim(p_payload ->> 'porte'), ''),
    nullif(trim(p_payload ->> 'cor'), ''),
    nullif(trim(p_payload ->> 'idade_estimada'), ''),
    coalesce((p_payload ->> 'castrado')::boolean, false),
    nullif(trim(p_payload ->> 'observacoes'), ''),
    v_foto_path
  ) returning protocolo into v_protocolo;

  return v_protocolo;
end;
$$;

create or replace function public.consultar_protocolo(p_protocolo text)
returns table (protocolo text, status text, created_at timestamptz, updated_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_protocolo is null or p_protocolo !~ '^LM-[A-F0-9]{20}$' then
    return;
  end if;
  return query
    select s.protocolo, s.status, s.created_at, s.updated_at
    from public.solicitacoes_publicas s
    where s.protocolo = p_protocolo;
end;
$$;

create or replace function public.review_public_request(p_request_id uuid, p_decisao text, p_review_notes text default '')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.solicitacoes_publicas%rowtype;
  v_tutor_id uuid;
  v_animal_id uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Apenas administradores podem revisar solicitações.';
  end if;
  if p_decisao not in ('aprovar', 'rejeitar') then
    raise exception 'Decisão inválida.';
  end if;
  if char_length(coalesce(p_review_notes, '')) > 2000 then
    raise exception 'A observação da revisão excede o limite.';
  end if;

  select * into v_request
  from public.solicitacoes_publicas
  where id = p_request_id
  for update;
  if not found then
    raise exception 'Solicitação não encontrada.';
  end if;
  if v_request.status <> 'pendente' then
    raise exception 'Esta solicitação já foi revisada.';
  end if;

  if p_decisao = 'rejeitar' then
    update public.solicitacoes_publicas
    set status = 'rejeitado', reviewed_by = auth.uid(), reviewed_at = now(), review_notes = nullif(p_review_notes, '')
    where id = p_request_id;
    return null;
  end if;

  insert into public.tutores (
    nome_completo, telefone, email, documento, rua_id, chacara_id,
    numero, complemento, created_by
  ) values (
    v_request.nome_tutor, v_request.telefone_tutor, v_request.email_tutor,
    v_request.documento_tutor, v_request.rua_id, v_request.chacara_id,
    v_request.numero, v_request.complemento, auth.uid()
  ) returning id into v_tutor_id;

  insert into public.animais (
    nome, especie, sexo, raca, porte, cor, idade_estimada, castrado,
    tutor_id, rua_id, chacara_id, observacoes, foto_path, created_by
  ) values (
    v_request.nome_animal, v_request.especie, v_request.sexo, v_request.raca,
    v_request.porte, v_request.cor, v_request.idade_estimada, v_request.castrado,
    v_tutor_id, v_request.rua_id, v_request.chacara_id, v_request.observacoes,
    v_request.foto_path, auth.uid()
  ) returning id into v_animal_id;

  if v_request.foto_path is not null then
    insert into public.anexos (animal_id, storage_path, nome_arquivo, created_by)
    values (v_animal_id, v_request.foto_path, split_part(v_request.foto_path, '/', -1), auth.uid())
    on conflict (storage_path) do nothing;
  end if;

  update public.solicitacoes_publicas
  set status = 'aprovado', animal_id = v_animal_id, reviewed_by = auth.uid(),
      reviewed_at = now(), review_notes = nullif(p_review_notes, '')
  where id = p_request_id;

  return v_animal_id;
end;
$$;

revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke all on function public.is_staff(uuid) from public, anon;
grant execute on function public.is_staff(uuid) to authenticated, service_role;
revoke all on function public.gerar_protocolo() from public, anon;
grant execute on function public.gerar_protocolo() to authenticated, service_role;
revoke all on function public.submit_public_request(jsonb) from public;
grant execute on function public.submit_public_request(jsonb) to anon, authenticated, service_role;
revoke all on function public.consultar_protocolo(text) from public;
grant execute on function public.consultar_protocolo(text) to anon, authenticated, service_role;
revoke all on function public.review_public_request(uuid, text, text) from public, anon;
grant execute on function public.review_public_request(uuid, text, text) to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.setores enable row level security;
alter table public.chacaras enable row level security;
alter table public.ruas enable row level security;
alter table public.tutores enable row level security;
alter table public.animais enable row level security;
alter table public.registros_saude enable row level security;
alter table public.solicitacoes_publicas enable row level security;
alter table public.anexos enable row level security;
alter table public.auditoria enable row level security;

create policy "Usuário lê próprio perfil e admin lê todos" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Usuário atualiza próprio perfil e admin atualiza todos" on public.profiles
for update to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Usuário lê próprios papéis e admin lê todos" on public.user_roles
for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin cria papéis" on public.user_roles
for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza papéis" on public.user_roles
for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin remove papéis" on public.user_roles
for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê setores" on public.setores for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Admin cria setores" on public.setores for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza setores" on public.setores for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin remove setores" on public.setores for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê chácaras" on public.chacaras for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Admin cria chácaras" on public.chacaras for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza chácaras" on public.chacaras for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin remove chácaras" on public.chacaras for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê ruas" on public.ruas for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Admin cria ruas" on public.ruas for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza ruas" on public.ruas for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin remove ruas" on public.ruas for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê tutores" on public.tutores for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Equipe cria tutores" on public.tutores for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "Equipe atualiza tutores" on public.tutores for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "Admin remove tutores" on public.tutores for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê animais" on public.animais for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Equipe cria animais" on public.animais for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "Equipe atualiza animais" on public.animais for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "Admin remove animais" on public.animais for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê saúde" on public.registros_saude for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Equipe cria saúde" on public.registros_saude for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "Equipe atualiza saúde" on public.registros_saude for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "Admin remove saúde" on public.registros_saude for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê solicitações" on public.solicitacoes_publicas for select to authenticated using ((select public.is_staff((select auth.uid()))));

create policy "Equipe lê anexos" on public.anexos for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "Equipe cria anexos" on public.anexos for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "Equipe atualiza anexos" on public.anexos for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "Admin remove anexos" on public.anexos for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin lê auditoria" on public.auditoria for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Equipe lê arquivos privados" on storage.objects
for select to authenticated
using (bucket_id = 'censo-anexos' and (select public.is_staff((select auth.uid()))));
create policy "Equipe envia arquivos privados" on storage.objects
for insert to authenticated
with check (bucket_id = 'censo-anexos' and (select public.is_staff((select auth.uid()))));
create policy "Equipe atualiza arquivos privados" on storage.objects
for update to authenticated
using (bucket_id = 'censo-anexos' and (select public.is_staff((select auth.uid()))))
with check (bucket_id = 'censo-anexos' and (select public.is_staff((select auth.uid()))));
create policy "Admin remove arquivos privados" on storage.objects
for delete to authenticated
using (bucket_id = 'censo-anexos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Visitante envia imagem da solicitação" on storage.objects
for insert to anon
with check (bucket_id = 'censo-anexos' and (storage.foldername(name))[1] = 'submissions');

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create trigger set_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_setores_updated_at before update on public.setores for each row execute function public.set_updated_at();
create trigger set_chacaras_updated_at before update on public.chacaras for each row execute function public.set_updated_at();
create trigger set_ruas_updated_at before update on public.ruas for each row execute function public.set_updated_at();
create trigger set_tutores_updated_at before update on public.tutores for each row execute function public.set_updated_at();
create trigger set_animais_updated_at before update on public.animais for each row execute function public.set_updated_at();
create trigger set_registros_saude_updated_at before update on public.registros_saude for each row execute function public.set_updated_at();
create trigger set_solicitacoes_updated_at before update on public.solicitacoes_publicas for each row execute function public.set_updated_at();

create trigger audit_profiles after insert or update or delete on public.profiles for each row execute function public.auditar_alteracao();
create trigger audit_user_roles after insert or update or delete on public.user_roles for each row execute function public.auditar_alteracao();
create trigger audit_setores after insert or update or delete on public.setores for each row execute function public.auditar_alteracao();
create trigger audit_chacaras after insert or update or delete on public.chacaras for each row execute function public.auditar_alteracao();
create trigger audit_ruas after insert or update or delete on public.ruas for each row execute function public.auditar_alteracao();
create trigger audit_tutores after insert or update or delete on public.tutores for each row execute function public.auditar_alteracao();
create trigger audit_animais after insert or update or delete on public.animais for each row execute function public.auditar_alteracao();
create trigger audit_registros_saude after insert or update or delete on public.registros_saude for each row execute function public.auditar_alteracao();
create trigger audit_solicitacoes after insert or update or delete on public.solicitacoes_publicas for each row execute function public.auditar_alteracao();
create trigger audit_anexos after insert or update or delete on public.anexos for each row execute function public.auditar_alteracao();
