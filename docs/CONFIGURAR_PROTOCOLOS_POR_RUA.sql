-- Protocolo por rua (execução manual no SQL Editor do Supabase)
-- Este arquivo NÃO é uma migration automática: o repositório contém drizzle/migrations
-- e AGENTS.md determina que mudanças de schema sejam aplicadas pelo fluxo do banco.
-- Execute somente após conferir as tabelas/colunas reais no projeto conectado.

begin;

-- Sequência atômica independente por sigla. A PK + UPSERT serializa incrementos concorrentes.
create table if not exists public.protocolos_sequencia_rua (
  sigla text primary key check (sigla ~ '^[A-Z]{2}$'),
  ultimo_numero bigint not null default 0 check (ultimo_numero >= 0),
  updated_at timestamptz not null default now()
);

create or replace function public.gerar_protocolo_rua(p_sigla text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_sigla text := upper(trim(p_sigla));
  v_numero bigint;
begin
  if v_sigla is null or v_sigla !~ '^[A-Z]{2}$' then
    raise exception 'Sigla de rua inválida para gerar protocolo.';
  end if;

  insert into public.protocolos_sequencia_rua(sigla, ultimo_numero)
  values (v_sigla, 1)
  on conflict (sigla) do update
    set ultimo_numero = public.protocolos_sequencia_rua.ultimo_numero + 1,
        updated_at = now()
  returning ultimo_numero into v_numero;

  if v_numero > 999 then
    raise exception 'A sequência da rua % ultrapassou 999 protocolos; amplie o formato antes de continuar.', v_sigla;
  end if;

  return v_sigla || '-' || lpad(v_numero::text, 3, '0');
end;
$$;

-- Inicializa contadores sem alterar os protocolos antigos. Para cada sigla,
-- começa depois do maior protocolo já existente daquele padrão.
insert into public.protocolos_sequencia_rua(sigla, ultimo_numero)
select upper(substring(s.protocolo from '^([A-Z]{2})-[0-9]{3}$')),
       max(substring(s.protocolo from '^[A-Z]{2}-([0-9]{3})$')::bigint)
from public.solicitacoes_publicas s
where s.protocolo ~ '^[A-Z]{2}-[0-9]{3}$'
group by 1
on conflict (sigla) do update
set ultimo_numero = greatest(public.protocolos_sequencia_rua.ultimo_numero, excluded.ultimo_numero),
    updated_at = now();

-- Preserva também a identificação livre da chácara informada no formulário.
alter table public.solicitacoes_publicas
  add column if not exists chacara_identificacao text;

-- A RPC pública passa a resolver rua_nome enviado pelo formulário e gera o protocolo
-- antes de inserir. Mantém os campos legados esperados pelo frontend atual.
create or replace function public.submit_public_request(p_payload jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_protocolo text;
  v_nome_tutor text := trim(coalesce(p_payload ->> 'nome_tutor', p_payload ->> 'responsavel_nome', ''));
  v_nome_animal text := trim(coalesce(p_payload ->> 'nome_animal', ''));
  v_email text := nullif(trim(coalesce(p_payload ->> 'email_tutor', p_payload ->> 'email', '')), '');
  v_especie text := coalesce(p_payload ->> 'especie', 'cao');
  v_sexo text := coalesce(p_payload ->> 'sexo', 'desconhecido');
  v_rua_nome text := trim(coalesce(p_payload ->> 'rua_nome', ''));
  v_sigla text;
  v_rua_id uuid;
  v_chacara_id uuid;
  v_telefone text := nullif(trim(coalesce(p_payload ->> 'telefone_tutor', p_payload ->> 'telefone', '')), '');
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Dados inválidos.';
  end if;
  if char_length(v_nome_tutor) < 2 or char_length(v_nome_tutor) > 120 then
    raise exception 'Informe um nome de responsável válido.';
  end if;
  if char_length(v_nome_animal) < 1 or char_length(v_nome_animal) > 120 then
    raise exception 'Informe o nome do animal.';
  end if;
  if v_especie not in ('cao', 'gato', 'outro') then
    raise exception 'Espécie inválida.';
  end if;
  if v_sexo not in ('macho', 'femea', 'desconhecido') then
    raise exception 'Sexo inválido.';
  end if;
  if v_telefone is null or char_length(v_telefone) > 30 then
    raise exception 'Informe um telefone válido.';
  end if;

  v_sigla := case
    when lower(v_rua_nome) = lower('Rua Paraná') then 'PA'
    when lower(v_rua_nome) = lower('Rua Amapá') then 'AM'
    when lower(v_rua_nome) = lower('Rua Maranhão') then 'MA'
    when lower(v_rua_nome) = lower('Rua Minas Gerais') then 'MG'
    when lower(v_rua_nome) = lower('Rua Alagoas') then 'AL'
    when lower(v_rua_nome) = lower('Rua Brasil') then 'BR'
    when lower(v_rua_nome) = lower('Rua Amazonas') then 'AZ'
    when lower(v_rua_nome) = lower('Rua Mato Grosso') then 'MT'
    when lower(v_rua_nome) = lower('Rua Goiás') then 'GO'
    when lower(v_rua_nome) = lower('Rua Vitória') then 'VT'
    when lower(v_rua_nome) = lower('Rua Santa Luzia') then 'SL'
    else null
  end;
  if v_sigla is null then
    raise exception 'Rua não reconhecida. Selecione uma das ruas cadastradas.';
  end if;

  -- Se a rua existir na tabela, vincula a solicitação ao registro correspondente.
  select r.id into v_rua_id
  from public.ruas r
  where lower(trim(r.nome)) = lower(v_rua_nome) and r.ativo
  limit 1;

  v_chacara_id := nullif(p_payload ->> 'chacara_id', '')::uuid;
  if v_chacara_id is not null and not exists (
    select 1 from public.chacaras c where c.id = v_chacara_id and c.ativo
  ) then
    raise exception 'Chácara não encontrada.';
  end if;

  v_protocolo := public.gerar_protocolo_rua(v_sigla);

  insert into public.solicitacoes_publicas (
    protocolo, nome_tutor, telefone_tutor, email_tutor, rua_id, chacara_id,
    chacara_identificacao, numero, complemento, nome_animal, especie, sexo, raca, porte, cor,
    idade_estimada, castrado, observacoes, foto_path
  ) values (
    v_protocolo,
    v_nome_tutor,
    v_telefone,
    v_email,
    v_rua_id,
    v_chacara_id,
    nullif(trim(coalesce(p_payload ->> 'chacara_identificacao', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'numero', p_payload ->> 'endereco', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'complemento', '')), ''),
    v_nome_animal,
    v_especie,
    v_sexo,
    nullif(trim(coalesce(p_payload ->> 'raca', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'porte', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'cor', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'idade_estimada', '')), ''),
    coalesce((p_payload ->> 'castrado')::boolean, false),
    nullif(trim(coalesce(p_payload ->> 'observacoes', '')), ''),
    nullif(trim(coalesce(p_payload ->> 'foto_path', '')), '')
  );

  return v_protocolo;
end;
$$;

-- Assinatura usada pelo frontend: consultar_protocolo(p_protocolo, p_ultimos4).
-- Mantém a consulta antiga de um parâmetro para compatibilidade com registros LM-...
create or replace function public.consultar_protocolo(p_protocolo text, p_ultimos4 text)
returns table (protocolo text, status text, created_at timestamptz, updated_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_codigo text := upper(trim(coalesce(p_protocolo, '')));
  v_ultimos4 text := right(regexp_replace(coalesce(p_ultimos4, ''), '\\D', '', 'g'), 4);
begin
  if v_codigo !~ '^([A-Z]{2}-[0-9]{3}|LM-[A-F0-9]{20})$' or length(v_ultimos4) <> 4 then
    return;
  end if;

  return query
    select s.protocolo, s.status, s.created_at, s.updated_at
    from public.solicitacoes_publicas s
    where s.protocolo = v_codigo
      and right(regexp_replace(coalesce(s.telefone_tutor, ''), '\\D', '', 'g'), 4) = v_ultimos4;
end;
$$;

revoke all on function public.gerar_protocolo_rua(text) from public;
grant execute on function public.gerar_protocolo_rua(text) to service_role;
grant execute on function public.submit_public_request(jsonb) to anon, authenticated;
grant execute on function public.consultar_protocolo(text, text) to anon, authenticated;

commit;

-- Verificação após execução:
-- select sigla, ultimo_numero from public.protocolos_sequencia_rua order by sigla;
-- select public.gerar_protocolo_rua('PA'), public.gerar_protocolo_rua('AM');
