BEGIN;

-- Regime que o Cliente tinha quando a Ficha de alteração nasceu: é com ele que se sabe se a
-- Ficha troca o Regime (só nesse caso valem as providências do tipo "alteração").
ALTER TABLE public.fichas ADD COLUMN regime_anterior text;
ALTER TABLE public.fichas ADD CONSTRAINT fichas_regime_anterior_check CHECK (
    regime_anterior IS NULL OR regime_anterior IN ('simples_nacional', 'lucro_presumido', 'lucro_real', 'mei'));

UPDATE public.fichas f
   SET regime_anterior = a.dados -> 'empresa' ->> 'regime'
  FROM public.ficha_dados_do_cliente_antes a
 WHERE a.ficha_id = f.id AND f.tipo = 'alteracao';

-- Providências da troca de Regime: as do Regime novo (as que o catálogo já tem por Regime, agora
-- também para a alteração) e a alteração contratual como documento obrigatório.
UPDATE public.catalogo_de_providencias
   SET tipos = array_append(tipos, 'alteracao')
 WHERE chave IN ('procuracao_da_receita', 'codigo_do_simples', 'receita_estadual')
   AND NOT 'alteracao' = ANY (tipos);

INSERT INTO public.catalogo_de_providencias
    (chave, nome, tipos, regimes, obrigatoria, valor, documento, prazo_dias, prazo_base, acesso_a_portal, ordem)
VALUES
    ('alteracao_contratual', 'Alteração contratual', ARRAY['alteracao'], NULL,
     true, NULL, 'alteracoes_contratuais', NULL, NULL, false, 5);

CREATE OR REPLACE FUNCTION public.providencias_da_ficha_que_travam(p_ficha_id uuid) RETURNS text[]
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(array_agg(m ->> 'nome' order by (m ->> 'ordem')::integer), '{}')
    from public.fichas f
   cross join lateral jsonb_array_elements(coalesce(f.catalogo_de_providencias, '[]'::jsonb)) m
   cross join lateral (
     select coalesce((select p.dados ->> 'regime' from public.ficha_passos p
                       where p.ficha_id = f.id and p.passo = 'empresa'), '') as regime) r
   where f.id = p_ficha_id
     and (m ->> 'obrigatoria')::boolean
     and m -> 'tipos' ? f.tipo
     and (f.tipo <> 'alteracao' or (f.regime_anterior is not null and f.regime_anterior <> r.regime))
     and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? r.regime)
     and not exists (
       select 1 from public.ficha_providencias x
        where x.ficha_id = f.id and x.chave = m ->> 'chave'
          and x.estado in ('feito', 'nao_se_aplica'))
     and not exists (
       select 1 from public.ficha_documentos d
        where d.ficha_id = f.id and d.categoria = m ->> 'documento');
$$;

CREATE OR REPLACE FUNCTION public.criar_ficha_de_alteracao(p_id uuid, p_cliente_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_dados jsonb;
  v_valores jsonb;
begin
  if not public.pode_acao_da_ficha('criar_ficha_de_alteracao') then
    raise exception 'sem permissão para criar Ficha de alteração' using errcode = '42501';
  end if;
  if not public.pode_ver_cliente(p_cliente_id) then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  v_dados := public.dados_da_ficha_do_cliente(p_cliente_id);
  if v_dados is null then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;

  insert into public.fichas
    (id, tipo, criada_por, catalogo_de_providencias, cliente_id, regime_anterior)
  values (p_id, 'alteracao', auth.uid(), public.catalogo_de_providencias_em_json(), p_cliente_id,
          v_dados -> 'empresa' ->> 'regime');
  insert into public.ficha_dados_do_cliente_antes (ficha_id, dados) values (p_id, v_dados);

  insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
  values
    (p_id, 'empresa',
     jsonb_set(v_dados -> 'empresa', '{razaoSocial}',
               jsonb_build_array(v_dados -> 'empresa' -> 'razaoSocial')),
     auth.uid()),
    (p_id, 'endereco', v_dados -> 'endereco', auth.uid()),
    (p_id, 'atividade', jsonb_build_object('atividades', v_dados -> 'atividades'), auth.uid()),
    (p_id, 'socios', jsonb_build_object('socios', v_dados -> 'socios'), auth.uid());

  v_valores := v_dados -> 'valores';
  if v_valores is not null and jsonb_typeof(v_valores) = 'object'
     and public.pode_acao_da_ficha('ver_valores_da_ficha') then
    insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
    values (p_id, 'valores', v_valores, auth.uid());
  end if;
  perform public.registrar_transicao_da_ficha(p_id, 'criada');
end;
$$;

CREATE OR REPLACE FUNCTION public.concluir_ficha_de_alteracao(
    p_ficha_id uuid, p_ator_id uuid, p_dados jsonb, p_passos jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_cliente public.clientes;
  v_antes jsonb;
  v_depois jsonb;
  v_endereco jsonb := coalesce(p_dados -> 'endereco', '{}'::jsonb);
  v_cnpj text := p_dados ->> 'cnpj';
  v_regime text := p_dados ->> 'regime';
  v_troca boolean;
  v_onde uuid;
  v_travam text[];
  v_campo text;
begin
  perform set_config('request.jwt.claim.sub', p_ator_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_ator_id, 'role', 'authenticated')::text, true);
  v_ficha := public.ficha_para_transicao(p_ficha_id);

  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário conclui' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.tipo <> 'alteracao' or v_ficha.cliente_id is null then
    raise exception 'a Ficha não é uma alteração de Cliente' using errcode = '55000';
  end if;
  if p_passos is distinct from (
    select coalesce(jsonb_object_agg(passo, dados), '{}'::jsonb)
      from public.ficha_passos where ficha_id = p_ficha_id) then
    raise exception 'a Ficha mudou desde a leitura' using errcode = 'PT409';
  end if;
  if coalesce(v_cnpj, '') !~ '^[0-9A-Z]{12}[0-9]{2}$' or btrim(coalesce(p_dados ->> 'empresa', '')) = '' then
    raise exception 'dados da empresa inválidos' using errcode = '23514';
  end if;
  if coalesce(v_regime, '') not in ('simples_nacional', 'lucro_presumido', 'lucro_real', 'mei') then
    raise exception 'Regime inválido' using errcode = '23514';
  end if;

  select * into v_cliente from public.clientes where id = v_ficha.cliente_id for update;
  if not found then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  v_troca := v_regime is distinct from v_cliente.regime::text;
  if v_troca then
    if not public.pode_acao_da_ficha('trocar_regime') then
      raise exception 'só o Societário troca o Regime' using errcode = '42501';
    end if;
    if not exists (select 1 from public.ficha_documentos d
                    where d.ficha_id = p_ficha_id and d.categoria = 'alteracoes_contratuais') then
      raise exception 'faltam providências obrigatórias' using errcode = '23514',
        detail = 'Alteração contratual';
    end if;
  end if;

  v_travam := public.providencias_da_ficha_que_travam(p_ficha_id);
  if cardinality(v_travam) > 0 then
    raise exception 'faltam providências obrigatórias' using errcode = '23514',
      detail = array_to_string(v_travam, ', ');
  end if;

  v_antes := public.dados_da_ficha_do_cliente(v_cliente.id);
  if v_antes is distinct from (
    select a.dados from public.ficha_dados_do_cliente_antes a where a.ficha_id = p_ficha_id) then
    raise exception 'o Cliente mudou desde que o formulário foi aberto' using errcode = 'PT409';
  end if;
  select c.id into v_onde from public.clientes c where c.cnpj = v_cnpj and c.id <> v_cliente.id;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'cliente:' || v_onde;
  end if;

  perform set_config('app.ficha_da_mudanca', p_ficha_id::text, true);
  update public.clientes
     set empresa = btrim(p_dados ->> 'empresa'), cnpj = v_cnpj, email = p_dados ->> 'email',
         regime = v_regime::public.regime,
         nome_fantasia = p_dados ->> 'nomeFantasia', porte = p_dados ->> 'porte',
         telefone = p_dados ->> 'telefone',
         cep = v_endereco ->> 'cep', logradouro = v_endereco ->> 'logradouro',
         numero_do_endereco = v_endereco ->> 'numero', complemento = v_endereco ->> 'complemento',
         bairro = v_endereco ->> 'bairro', cidade = v_endereco ->> 'cidade', uf = v_endereco ->> 'uf'
   where id = v_cliente.id;

  delete from public.cliente_socios s
   where s.cliente_id = v_cliente.id
     and s.id not in (select (i ->> 'id')::uuid
                        from jsonb_array_elements(coalesce(p_dados -> 'socios', '[]'::jsonb)) i);
  if exists (select 1 from public.cliente_socios s
              where s.cliente_id <> v_cliente.id
                and s.id in (select (i ->> 'id')::uuid
                               from jsonb_array_elements(coalesce(p_dados -> 'socios', '[]'::jsonb)) i)) then
    raise exception 'sócio de outro Cliente' using errcode = '23514';
  end if;
  insert into public.cliente_socios
    (id, cliente_id, tipo, nome, identificacao, participacao, administrador)
  select (i ->> 'id')::uuid, v_cliente.id, i ->> 'tipo', i ->> 'nome', i ->> 'identificacao',
         (i ->> 'participacao')::numeric, coalesce((i ->> 'administrador')::boolean, false)
    from jsonb_array_elements(coalesce(p_dados -> 'socios', '[]'::jsonb)) i
  on conflict (id) do update
     set tipo = excluded.tipo, nome = excluded.nome, identificacao = excluded.identificacao,
         participacao = excluded.participacao, administrador = excluded.administrador
   where cliente_socios.cliente_id = excluded.cliente_id;

  delete from public.cliente_atividades where cliente_id = v_cliente.id;
  insert into public.cliente_atividades
    (id, cliente_id, cnae, descricao, principal, anexos, elegivel_fator_r)
  select (i ->> 'id')::uuid, v_cliente.id, i ->> 'cnae', i ->> 'descricao',
         coalesce((i ->> 'principal')::boolean, false),
         coalesce(array(select jsonb_array_elements_text(i -> 'anexos')), '{}'),
         coalesce((i ->> 'elegivelFatorR')::boolean, false)
    from jsonb_array_elements(coalesce(p_dados -> 'atividades', '[]'::jsonb)) i;

  if p_dados -> 'valores' is not null and jsonb_typeof(p_dados -> 'valores') = 'object' then
    insert into public.cliente_valores
      (cliente_id, despesas_de_abertura, honorarios_mensais, balanco_anual, irpj_anual)
    values (v_cliente.id,
            (p_dados -> 'valores' ->> 'despesasDeAbertura')::numeric,
            (p_dados -> 'valores' ->> 'honorariosMensais')::numeric,
            (p_dados -> 'valores' ->> 'balancoAnual')::numeric,
            (p_dados -> 'valores' ->> 'irpjAnual')::numeric)
    on conflict (cliente_id) do update
       set despesas_de_abertura = excluded.despesas_de_abertura,
           honorarios_mensais = excluded.honorarios_mensais,
           balanco_anual = excluded.balanco_anual, irpj_anual = excluded.irpj_anual;
  end if;

  if v_troca then
    -- Entrar no Simples Nacional ou no MEI cria o cadastro operacional (se o Cliente já teve um,
    -- ele volta como estava: nada se apaga). Sair não toca nele: as leituras e os envios é que
    -- olham o Regime.
    if v_regime in ('simples_nacional', 'mei') then
      insert into public.cliente_cadastro_operacional_sn
        (cliente_id, forma_envio, documento_obrigatorio, das_status, observacoes_gerais)
      values (v_cliente.id, 'whatsapp', 'negativo', 'pendente', '')
      on conflict (cliente_id) do nothing;
    end if;

    insert into public.cliente_providencias
      (cliente_id, chave, nome, estado, data, observacao, valor, valor_tipo, documento,
       acesso_a_portal, setor_do_acesso, marcado_por, marcado_em)
    select v_cliente.id, m ->> 'chave', m ->> 'nome', coalesce(r.estado, 'a_fazer'), r.data,
           r.observacao, r.valor, m ->> 'valor', m ->> 'documento',
           (m ->> 'acessoAPortal')::boolean, r.setor_do_acesso, r.marcado_por, r.marcado_em
      from jsonb_array_elements(coalesce(v_ficha.catalogo_de_providencias, '[]'::jsonb)) m
      left join public.ficha_providencias r
        on r.ficha_id = p_ficha_id and r.chave = m ->> 'chave'
     where not (m ->> 'obrigatoria')::boolean
       and m -> 'tipos' ? 'alteracao'
       and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? v_regime)
    on conflict (cliente_id, chave) do nothing;
  end if;

  v_depois := public.dados_da_ficha_do_cliente(v_cliente.id);
  foreach v_campo in array array['atividades', 'socios', 'valores'] loop
    if v_antes -> v_campo is distinct from v_depois -> v_campo then
      insert into public.mudancas_de_cadastro
        (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
      values (v_cliente.id, v_campo, (v_antes -> v_campo)::text, (v_depois -> v_campo)::text,
              p_ator_id, p_ficha_id);
    end if;
  end loop;
  perform set_config('app.ficha_da_mudanca', '', true);

  update public.fichas set estado = 'concluida', atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'concluida');
end;
$$;

-- O cadastro operacional do Simples Nacional só aparece e só gera envio para Cliente de Regime
-- Simples Nacional ou MEI; o de quem saiu do Regime fica guardado e escondido.
CREATE FUNCTION public.cliente_e_do_simples_ou_mei(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.clientes where id = p_cliente_id and regime in ('simples_nacional', 'mei'));
$$;
REVOKE ALL ON FUNCTION public.cliente_e_do_simples_ou_mei(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cliente_e_do_simples_ou_mei(uuid) TO authenticated, service_role;

DROP POLICY cliente_cadastro_operacional_select_qualquer_perfil ON public.cliente_cadastro_operacional_sn;
CREATE POLICY cliente_cadastro_operacional_select_qualquer_perfil
    ON public.cliente_cadastro_operacional_sn FOR SELECT TO authenticated
    USING (public.pode_ver_cliente(cliente_id) AND public.cliente_e_do_simples_ou_mei(cliente_id));

CREATE OR REPLACE FUNCTION public.clientes_para_envio_base() RETURNS TABLE(cliente_id uuid, empresa text, documento_obrigatorio public.documento_obrigatorio_status, das_status public.das_status, data_envio_das date)
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select c.id, c.empresa, o.documento_obrigatorio, o.das_status, o.data_envio_das
  from public.cliente_cadastro_operacional_sn o
  join public.clientes c on c.id = o.cliente_id
  where public.situacao(c) = 'ativo' and c.regime in ('simples_nacional', 'mei');
$$;

CREATE OR REPLACE FUNCTION public.notificar_nova_alteracao() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if exists (select 1 from public.cliente_cadastro_operacional_sn where cliente_id = new.cliente_id)
     and public.cliente_e_do_simples_ou_mei(new.cliente_id) then
    perform public.notificar('nova_alteracao', new.cliente_id, 'simples_nacional', new.id, new.numero);
  end if;
  return null;
end;
$$;

COMMIT;
