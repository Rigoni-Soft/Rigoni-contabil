BEGIN;

-- Providências em aberto, uma linha por providência: as da Ficha confirmada (cópia do catálogo
-- filtrada por tipo e Regime, com prazo = data-base + dias) e as postergadas de Clientes (sem prazo).
-- Quem autoriza a leitura são as RPCs abaixo; a função não é concedida a ninguém.
CREATE FUNCTION public.providencias_em_aberto_base()
    RETURNS TABLE(origem text, ficha_id uuid, cliente_id uuid, tipo text, empresa text, cnpj text,
                  chave text, nome text, obrigatoria boolean, estado text, prazo date, ordem integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select 'ficha'::text, f.id, f.cliente_id, f.tipo,
         coalesce(nullif(btrim(coalesce(e.dados -> 'razaoSocial' ->> 0, e.dados ->> 'razaoSocial')), ''),
                  'Sem nome'),
         e.dados ->> 'cnpj',
         m ->> 'chave', m ->> 'nome', (m ->> 'obrigatoria')::boolean, coalesce(r.estado, 'a_fazer'),
         case when (m ->> 'prazoDias') is not null and b.base ~ '^\d{4}-\d{2}-\d{2}$'
              then b.base::date + (m ->> 'prazoDias')::integer end,
         (m ->> 'ordem')::integer
    from public.fichas f
    left join public.ficha_passos e on e.ficha_id = f.id and e.passo = 'empresa'
   cross join lateral (
     select case f.tipo when 'abertura' then e.dados ->> 'data'
                        when 'transferencia' then e.dados ->> 'dataDeInicio' end as base) b
   cross join lateral jsonb_array_elements(coalesce(f.catalogo_de_providencias, '[]'::jsonb)) m
    left join public.ficha_providencias r on r.ficha_id = f.id and r.chave = m ->> 'chave'
   where f.estado = 'confirmada'
     and m -> 'tipos' ? f.tipo
     and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? coalesce(e.dados ->> 'regime', ''))
     and (f.tipo <> 'alteracao'
          or (f.regime_anterior is not null and f.regime_anterior <> coalesce(e.dados ->> 'regime', '')))
     and coalesce(r.estado, 'a_fazer') not in ('feito', 'nao_se_aplica')
     and not exists (select 1 from public.ficha_documentos d
                      where d.ficha_id = f.id and d.categoria = m ->> 'documento')
  union all
  select 'cliente'::text, null::uuid, p.cliente_id, null::text, c.empresa, c.cnpj,
         p.chave, p.nome, false, p.estado, null::date, 0
    from public.cliente_providencias p
    join public.clientes c on c.id = p.cliente_id
   where p.estado not in ('feito', 'nao_se_aplica');
$$;
REVOKE ALL ON FUNCTION public.providencias_em_aberto_base() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.contagens_do_dashboard_do_societario() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'sem permissão para ler o dashboard' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'fichasParaConcluir', (select count(*) from public.fichas where estado = 'confirmada'),
    'providenciasVencidas', (select count(*) from public.providencias_em_aberto_base() b
                              where b.prazo < v_hoje),
    'vencemEm7Dias', (select count(*) from public.providencias_em_aberto_base() b
                       where b.prazo >= v_hoje and b.prazo <= v_hoje + 7));
end;
$$;
REVOKE ALL ON FUNCTION public.contagens_do_dashboard_do_societario() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contagens_do_dashboard_do_societario() TO authenticated, service_role;

-- Lista por empresa (uma linha por Ficha ou Cliente), das que vencem primeiro às sem prazo.
-- p_filtro: nulo (todas), 'vencidas' ou 'vencem_em_7_dias' (a lista traz só essas providências).
CREATE FUNCTION public.providencias_em_aberto_do_societario(p_filtro text, p_pagina integer, p_limite integer)
    RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_total integer;
  v_itens jsonb;
begin
  if not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'sem permissão para ler as providências' using errcode = '42501';
  end if;
  if p_filtro is not null and p_filtro not in ('vencidas', 'vencem_em_7_dias') then
    raise exception 'filtro inválido' using errcode = '22023';
  end if;
  if coalesce(p_pagina, 0) < 1 or coalesce(p_limite, 0) < 1 or p_limite > 50 then
    raise exception 'paginação inválida' using errcode = '22023';
  end if;

  with filtrada as (
    select b.* from public.providencias_em_aberto_base() b
     where case p_filtro
             when 'vencidas' then b.prazo < v_hoje
             when 'vencem_em_7_dias' then b.prazo >= v_hoje and b.prazo <= v_hoje + 7
             else true end),
  grupos as (
    select g.origem, g.ficha_id, g.cliente_id, g.tipo, g.empresa, g.cnpj,
           min(g.prazo) as proximo_prazo,
           count(*) filter (where g.prazo < v_hoje) as vencidas,
           jsonb_agg(jsonb_build_object(
             'chave', g.chave, 'nome', g.nome, 'obrigatoria', g.obrigatoria, 'estado', g.estado,
             'prazo', g.prazo, 'vencida', g.prazo < v_hoje) order by g.prazo nulls last, g.ordem)
             as providencias,
           g.origem || ':' || coalesce(g.ficha_id, g.cliente_id)::text as id
      from filtrada g
     group by g.origem, g.ficha_id, g.cliente_id, g.tipo, g.empresa, g.cnpj),
  pagina as (
    select * from grupos
     order by proximo_prazo nulls last, empresa, id
    offset (p_pagina - 1) * p_limite limit p_limite)
  select (select count(*) from grupos),
         coalesce((select jsonb_agg(jsonb_build_object(
                     'origem', p.origem, 'fichaId', p.ficha_id, 'clienteId', p.cliente_id,
                     'tipo', p.tipo, 'empresa', p.empresa, 'cnpj', p.cnpj, 'vencidas', p.vencidas,
                     'providencias', p.providencias)
                   order by p.proximo_prazo nulls last, p.empresa, p.id) from pagina p), '[]'::jsonb)
    into v_total, v_itens;

  return jsonb_build_object('total', v_total, 'pagina', p_pagina, 'itens', v_itens);
end;
$$;
REVOKE ALL ON FUNCTION public.providencias_em_aberto_do_societario(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.providencias_em_aberto_do_societario(text, integer, integer)
    TO authenticated, service_role;

COMMIT;
