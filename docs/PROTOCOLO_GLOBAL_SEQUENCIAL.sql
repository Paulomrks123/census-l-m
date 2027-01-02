-- Protocolo global sequencial por rua
-- Repositório: Paulomrks123/census-l-m
-- Execute no SQL Editor do Supabase do projeto correto, depois de conferir backup.
-- Não altera protocolos existentes. Cada novo cadastro recebe SIGLA-NNN.
-- A numeração é GLOBAL (não reinicia por rua) e o UPSERT atômico evita duplicação
-- em cadastros simultâneos. Exclusões não fazem o contador voltar.

begin;

-- Um único contador global para todas as ruas.
create table if not exists public.protocolo_global_contador (
  id boolean primary key default true check (id = true),
  ultimo_numero bigint not null default 0 check (ultimo_numero >= 0),
  updated_at timestamptz not null default now()
);

-- Inicializa depois do maior número já utilizado e, no mínimo, depois da
-- quantidade atual de solicitações. Não reescreve nenhum protocolo legado.
insert into public.protocolo_global_contador(id, ultimo_numero)
select true,
  greatest(
    coalesce(max(nullif(regexp_replace(protocolo, '^.*-([0-9]+)$', '\\1'), protocolo)::bigint), 0),
    count(*)
  )
from public.solicitacoes_publicas
on conflict (id) do update
set ultimo_numero = greatest(
      public.protocolo_global_contador.ultimo_numero,
      excluded.ultimo_numero
    ),
    updated_at = now();

create or replace function public.gerar_protocolo_global(p_rua_nome text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_nome text;
  v_palavras text[];
  v_sigla text;
  v_numero bigint;
begin
  v_nome := lower(trim(coalesce(p_rua_nome, '')));
  -- Remove prefixos comuns e normaliza acentos sem depender de extensão externa.
  v_nome := regexp_replace(v_nome, '^(rua|avenida|av\.?|travessa|estrada)\s+', '', 'i');
  v_nome := translate(v_nome,
    'áàâãäéèêëíìîïóòôõöúùûüçñ',
    'aaaaaeeeeiiiiooooouuuucn'
  );
  v_palavras := array(
    select palavra
    from unnest(regexp_split_to_array(v_nome, '[^a-z0-9]+')) as palavra
    where palavra <> ''
      and palavra not in ('da','das','de','do','dos','e')
  );

  if coalesce(array_length(v_palavras, 1), 0) = 0 then
    raise exception 'Não foi possível formar a sigla da rua informada.';
  elsif array_length(v_palavras, 1) = 1 then
    v_sigla := upper(left(v_palavras[1], 3));
  elsif array_length(v_palavras, 1) = 2 then
    v_sigla := upper(left(v_palavras[1], 1) || left(v_palavras[2], 2));
  else
    v_sigla := upper(
      left(v_palavras[1], 1) ||
      left(v_palavras[2], 1) ||
      left(v_palavras[3], 1)
    );
  end if;

  if length(v_sigla) < 3 then
    raise exception 'A sigla gerada para a rua "%" precisa ter três letras.', p_rua_nome;
  end if;

  insert into public.protocolo_global_contador(id, ultimo_numero)
  values (true, 1)
  on conflict (id) do update
    set ultimo_numero = public.protocolo_global_contador.ultimo_numero + 1,
        updated_at = now()
  returning ultimo_numero into v_numero;

  if v_numero > 999 then
    raise exception 'A sequência global ultrapassou 999. Amplie o formato antes de continuar.';
  end if;

  return v_sigla || '-' || lpad(v_numero::text, 3, '0');
end;
$$;

-- Gera protocolo apenas para novos registros que ainda recebem o protocolo
-- legado automático LM-...; protocolos explicitamente informados são preservados.
create or replace function public.atribuir_protocolo_global()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rua_nome text;
begin
  if new.protocolo is null or new.protocolo like 'LM-%' then
    v_rua_nome := nullif(trim(coalesce(new.rua_nome, '')), '');

    if v_rua_nome is null and new.rua_id is not null then
      select r.nome into v_rua_nome
      from public.ruas r
      where r.id = new.rua_id;
    end if;

    if v_rua_nome is null then
      raise exception 'Selecione uma rua para gerar o protocolo.';
    end if;

    new.protocolo := public.gerar_protocolo_global(v_rua_nome);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_atribuir_protocolo_global on public.solicitacoes_publicas;
create trigger trg_atribuir_protocolo_global
before insert on public.solicitacoes_publicas
for each row execute function public.atribuir_protocolo_global();

revoke all on function public.gerar_protocolo_global(text) from public, anon, authenticated;
revoke all on function public.atribuir_protocolo_global() from public, anon, authenticated;

commit;

-- Exemplos esperados para cadastros sucessivos:
-- Rua das Flores  -> FLO-001
-- Rua São José    -> SJO-002
-- Rua das Flores  -> FLO-003
--
-- Verificar contador:
-- select * from public.protocolo_global_contador;
--
-- IMPORTANTE:
-- Este script deve ser executado no Supabase correto. O commit no GitHub
-- documenta a mudança, mas não executa SQL no banco de produção.
