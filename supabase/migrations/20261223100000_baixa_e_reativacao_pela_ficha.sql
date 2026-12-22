BEGIN;

ALTER TABLE public.ficha_passos DROP CONSTRAINT ficha_passos_passo_check;
ALTER TABLE public.ficha_passos ADD CONSTRAINT ficha_passos_passo_check CHECK (passo IN (
    'empresa', 'endereco', 'atividade', 'imovel', 'contatos', 'socios', 'valores', 'documentos', 'baixa'));

ALTER TABLE public.mudancas_de_cadastro DROP CONSTRAINT mudancas_de_cadastro_campo_check;
ALTER TABLE public.mudancas_de_cadastro ADD CONSTRAINT mudancas_de_cadastro_campo_check CHECK (campo IN (
    'empresa', 'cnpj', 'regime', 'email', 'contrato_social', 'alteracao_contratual',
    'nome_fantasia', 'porte', 'telefone', 'cep', 'logradouro', 'numero_do_endereco', 'complemento',
    'bairro', 'cidade', 'uf', 'atividades', 'socios', 'valores', 'data_de_fim'));

-- O retrato do Cliente para a Ficha de alteração leva o fim da responsabilidade quando existe:
-- é o que a reativação limpa. Sem baixa a chave não aparece, e o "antes" das Fichas abertas fica igual.
CREATE OR REPLACE FUNCTION public.dados_da_ficha_do_cliente(p_cliente_id uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select jsonb_build_object(
    'empresa', jsonb_build_object(
      'razaoSocial', c.empresa, 'cnpj', c.cnpj, 'regime', c.regime::text, 'email', c.email,
      'nomeFantasia', c.nome_fantasia, 'porte', c.porte, 'telefone', c.telefone)
      || case when c.data_fim_responsabilidade is not null
              then jsonb_build_object('dataDeFim', c.data_fim_responsabilidade) else '{}'::jsonb end,
    'endereco', jsonb_build_object(
      'cep', c.cep, 'logradouro', c.logradouro, 'numero', c.numero_do_endereco,
      'complemento', c.complemento, 'bairro', c.bairro, 'cidade', c.cidade, 'uf', c.uf),
    'atividades', coalesce((
      select jsonb_agg(jsonb_build_object(
               'cnae', a.cnae, 'descricao', a.descricao, 'principal', a.principal,
               'anexos', to_jsonb(a.anexos), 'elegivelFatorR', a.elegivel_fator_r) order by a.cnae)
        from public.cliente_atividades a where a.cliente_id = c.id), '[]'::jsonb),
    'socios', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'tipo', s.tipo, 'nome', s.nome, 'identificacao', s.identificacao,
               'participacao', s.participacao, 'administrador', s.administrador) order by s.id)
        from public.cliente_socios s where s.cliente_id = c.id), '[]'::jsonb),
    'valores', (
      select jsonb_build_object(
               'despesasDeAbertura', v.despesas_de_abertura, 'honorariosMensais', v.honorarios_mensais,
               'balancoAnual', v.balanco_anual, 'irpjAnual', v.irpj_anual)
        from public.cliente_valores v where v.cliente_id = c.id))
  from public.clientes c where c.id = p_cliente_id;
$$;

-- Mínimos da Ficha de baixa: a data de fim e o motivo.
CREATE OR REPLACE FUNCTION public.faltam_os_minimos_da_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case f.tipo
    when 'abertura' then not exists (
           select 1 from public.ficha_passos p
            where p.ficha_id = f.id and p.passo = 'empresa'
              and btrim(coalesce(p.dados -> 'razaoSocial' ->> 0, '')) <> ''
              and btrim(coalesce(p.dados ->> 'data', '')) <> ''
              and coalesce(p.dados ->> 'regime', '') = any (enum_range(null::public.regime)::text[]))
    when 'baixa' then not exists (
           select 1 from public.ficha_passos p
            where p.ficha_id = f.id and p.passo = 'baixa'
              and coalesce(p.dados ->> 'dataDeFim', '') ~ '^\d{4}-\d{2}-\d{2}$'
              and btrim(coalesce(p.dados ->> 'motivo', '')) <> '')
    else false end
    from public.fichas f where f.id = p_ficha_id;
$$;

CREATE OR REPLACE FUNCTION public.faltam_os_obrigatorios_da_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case
    when f.tipo in ('abertura', 'transferencia') then (
           public.faltam_os_minimos_da_ficha(f.id)
           or not exists (
                select 1 from public.ficha_passos p
                 where p.ficha_id = f.id and p.passo = 'atividade'
                   and jsonb_path_exists(p.dados, '$.atividades[*] ? (@.principal == true)'))
           or not exists (
                select 1 from public.ficha_passos p
                 where p.ficha_id = f.id and p.passo = 'socios'
                   and jsonb_path_exists(p.dados, '$.socios[*]')))
    when f.tipo = 'baixa' then public.faltam_os_minimos_da_ficha(f.id)
    else false end
    from public.fichas f where f.id = p_ficha_id;
$$;

CREATE FUNCTION public.criar_ficha_de_baixa(p_id uuid, p_cliente_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_cliente public.clientes;
begin
  if not public.pode_acao_da_ficha('criar_ficha_de_baixa') then
    raise exception 'sem permissão para criar Ficha de baixa' using errcode = '42501';
  end if;
  if not public.pode_ver_cliente(p_cliente_id) then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  select * into v_cliente from public.clientes where id = p_cliente_id;
  if not found then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  if v_cliente.data_fim_responsabilidade is not null then
    raise exception 'o Cliente já tem baixa' using errcode = '55000';
  end if;
  if exists (select 1 from public.fichas f
              where f.cliente_id = p_cliente_id and f.tipo = 'baixa'
                and f.estado not in ('concluida', 'cancelada')) then
    raise exception 'o Cliente já tem Ficha de baixa em andamento' using errcode = '55000';
  end if;

  insert into public.fichas (id, tipo, criada_por, catalogo_de_providencias, cliente_id)
  values (p_id, 'baixa', auth.uid(), public.catalogo_de_providencias_em_json(), p_cliente_id);
  -- A empresa vai só para a Ficha dizer de quem é a baixa (nome, CNPJ e Regime); não se edita.
  insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
  values (p_id, 'empresa',
          jsonb_build_object('razaoSocial', jsonb_build_array(v_cliente.empresa), 'cnpj', v_cliente.cnpj,
                             'regime', v_cliente.regime::text),
          auth.uid());
  perform public.registrar_transicao_da_ficha(p_id, 'criada');
end;
$$;
REVOKE ALL ON FUNCTION public.criar_ficha_de_baixa(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_ficha_de_baixa(uuid, uuid) TO authenticated, service_role;

CREATE FUNCTION public.concluir_ficha_de_baixa(
    p_ficha_id uuid, p_ator_id uuid, p_dados jsonb, p_passos jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_cliente public.clientes;
  v_fim date;
  v_travam text[];
begin
  perform set_config('request.jwt.claim.sub', p_ator_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_ator_id, 'role', 'authenticated')::text, true);
  v_ficha := public.ficha_para_transicao(p_ficha_id);

  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário conclui' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.tipo <> 'baixa' or v_ficha.cliente_id is null then
    raise exception 'a Ficha não é uma baixa de Cliente' using errcode = '55000';
  end if;
  if p_passos is distinct from (
    select coalesce(jsonb_object_agg(passo, dados), '{}'::jsonb)
      from public.ficha_passos where ficha_id = p_ficha_id) then
    raise exception 'a Ficha mudou desde a leitura' using errcode = 'PT409';
  end if;
  if public.faltam_os_minimos_da_ficha(p_ficha_id) then
    raise exception 'faltam a data de fim e o motivo' using errcode = '23514';
  end if;
  v_travam := public.providencias_da_ficha_que_travam(p_ficha_id);
  if cardinality(v_travam) > 0 then
    raise exception 'faltam providências obrigatórias' using errcode = '23514',
      detail = array_to_string(v_travam, ', ');
  end if;

  select * into v_cliente from public.clientes where id = v_ficha.cliente_id for update;
  if not found then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  if v_cliente.cnpj is distinct from (p_dados ->> 'cnpj') then
    raise exception 'o CNPJ não é o do Cliente' using errcode = '23514';
  end if;
  if v_cliente.data_fim_responsabilidade is not null then
    raise exception 'o Cliente já tem baixa' using errcode = '55000';
  end if;
  v_fim := (p_passos -> 'baixa' ->> 'dataDeFim')::date;
  if v_cliente.data_inicio_responsabilidade is not null and v_fim < v_cliente.data_inicio_responsabilidade then
    raise exception 'o fim da responsabilidade é anterior ao início' using errcode = '23514';
  end if;

  update public.clientes set data_fim_responsabilidade = v_fim where id = v_cliente.id;
  insert into public.mudancas_de_cadastro
    (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
  values (v_cliente.id, 'data_de_fim', null, v_fim::text, p_ator_id, p_ficha_id);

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
     and m -> 'tipos' ? 'baixa'
     and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? v_cliente.regime::text)
  on conflict (cliente_id, chave) do update
     set estado = excluded.estado, data = excluded.data, observacao = excluded.observacao,
         valor = excluded.valor, setor_do_acesso = excluded.setor_do_acesso,
         marcado_por = excluded.marcado_por, marcado_em = excluded.marcado_em;

  update public.fichas set estado = 'concluida', atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'concluida');
end;
$$;
REVOKE ALL ON FUNCTION public.concluir_ficha_de_baixa(uuid, uuid, jsonb, jsonb)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.concluir_ficha_de_baixa(uuid, uuid, jsonb, jsonb) TO service_role;

-- Reativação: a Ficha de alteração que limpa o fim da responsabilidade (também cancela baixa futura).
-- O fim só se limpa ou se mantém: pôr uma data é da Ficha de baixa. Quem já estava inativo volta sem
-- Responsável (o ADM atribui de novo).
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
  v_fim_novo text;
  v_troca boolean;
  v_reativa boolean;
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
  -- Só a chave `dataDeFim` do passo, presente e vazia, reativa: formulário que a perdeu (por exemplo
  -- um passo salvo por tela que não a conhece) mantém o fim como está.
  if (p_passos -> 'empresa') ? 'dataDeFim' then
    v_fim_novo := nullif(btrim(coalesce(p_passos -> 'empresa' ->> 'dataDeFim', '')), '');
  else
    v_fim_novo := v_cliente.data_fim_responsabilidade::text;
  end if;
  if v_fim_novo is not null and v_fim_novo is distinct from v_cliente.data_fim_responsabilidade::text then
    raise exception 'a baixa tem Ficha própria' using errcode = '23514';
  end if;
  v_reativa := v_cliente.data_fim_responsabilidade is not null and v_fim_novo is null;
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

  if v_reativa then
    update public.clientes set data_fim_responsabilidade = null where id = v_cliente.id;
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    values (v_cliente.id, 'data_de_fim', v_cliente.data_fim_responsabilidade::text, null,
            p_ator_id, p_ficha_id);
    if v_cliente.data_fim_responsabilidade < (now() at time zone 'America/Sao_Paulo')::date then
      delete from public.cliente_responsaveis where cliente_id = v_cliente.id;
    end if;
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

COMMIT;
