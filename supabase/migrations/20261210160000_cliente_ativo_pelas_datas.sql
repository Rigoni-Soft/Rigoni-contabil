BEGIN;

CREATE FUNCTION public.situacao_do_cliente(p_inicio date, p_fim date) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select case
    when p_fim is not null and p_fim < (now() at time zone 'America/Sao_Paulo')::date then 'encerrado'
    when p_inicio is not null and p_inicio > (now() at time zone 'America/Sao_Paulo')::date then 'a_iniciar'
    else 'ativo'
  end;
$$;

CREATE FUNCTION public.situacao(c public.clientes) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select public.situacao_do_cliente(c.data_inicio_responsabilidade, c.data_fim_responsabilidade);
$$;

CREATE OR REPLACE VIEW public.clientes_basico WITH (security_invoker='false') AS
 SELECT id,
    empresa,
    cnpj,
    regime,
    email,
    public.situacao_do_cliente(data_inicio_responsabilidade, data_fim_responsabilidade) AS situacao,
    data_inicio_responsabilidade,
    data_fim_responsabilidade
   FROM public.clientes
  WHERE public.pode_ver_cliente(id);

REVOKE ALL ON FUNCTION public.situacao_do_cliente(date, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.situacao(public.clientes) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.situacao_do_cliente(date, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.situacao(public.clientes) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.clientes_para_envio_base() RETURNS TABLE(cliente_id uuid, empresa text, documento_obrigatorio public.documento_obrigatorio_status, das_status public.das_status, data_envio_das date)
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select c.id, c.empresa, o.documento_obrigatorio, o.das_status, o.data_envio_das
  from public.cliente_cadastro_operacional_sn o
  join public.clientes c on c.id = o.cliente_id
  where public.situacao(c) = 'ativo';
$$;

CREATE OR REPLACE FUNCTION public.clientes_com_parcelamento_pgfn(p_apos uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 500) RETURNS TABLE(cliente_id uuid, empresa text, pendencias jsonb)
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select c.id, c.empresa, public.pendencias_guia_pgfn(c.id)
    from public.clientes c
   where (p_apos is null or c.id > p_apos)
     and public.situacao(c) = 'ativo'
     and (
       exists (
         select 1 from public.cliente_parcelamentos p
          where p.cliente_id = c.id and p.origem = 'pgfn'
            and p.situacao = 'em_aberto' and p.parcelas_restantes > 0
       )
       or exists (
         select 1 from public.alertas_setor a
          where a.cliente_id = c.id and a.origem = 'lembrete_pgfn' and a.resolvido_em is null
       )
     )
   order by c.id
   limit p_limite;
$$;

CREATE OR REPLACE FUNCTION public.clientes_sem_responsavel(p_setor text) RETURNS SETOF public.clientes
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select c.*
    from public.clientes c
   where exists (
           select 1 from public.setores s
            where s.slug = p_setor and s.ativo and not s.recepcao
              and s.slug not in ('administrativo', 'societario')
         )
     and public.situacao(c) <> 'encerrado'
     and (p_setor <> 'simples_nacional' or c.regime in ('simples_nacional', 'mei'))
     and not exists (
           select 1 from public.cliente_responsaveis r
            where r.cliente_id = c.id and r.setor = p_setor
         );
$$;

CREATE OR REPLACE FUNCTION public.identificar_contato_por_telefone(p_telefone text) RETURNS TABLE(cliente_id uuid, nome text, empresa text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select distinct on (c.id) c.id, ct.nome, c.empresa
  from public.cliente_contatos ct
  join public.clientes c on c.id = ct.cliente_id
  where public.chave_telefone(p_telefone) is not null
    and public.chave_telefone(ct.telefone) = public.chave_telefone(p_telefone)
    and public.situacao(c) <> 'encerrado'
  order by c.id, ct.criado_em, ct.id;
$$;

COMMIT;
