BEGIN;


CREATE TABLE public.ficha_dados_do_cliente_antes (
    ficha_id uuid NOT NULL,
    dados jsonb NOT NULL,
    CONSTRAINT ficha_dados_do_cliente_antes_pkey PRIMARY KEY (ficha_id),
    CONSTRAINT ficha_dados_do_cliente_antes_ficha_fkey FOREIGN KEY (ficha_id)
        REFERENCES public.fichas(id) ON DELETE CASCADE
);
ALTER TABLE public.ficha_dados_do_cliente_antes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_dados_do_cliente_antes FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ficha_dados_do_cliente_antes TO service_role;

ALTER TABLE public.mudancas_de_cadastro DROP CONSTRAINT mudancas_de_cadastro_campo_check;
ALTER TABLE public.mudancas_de_cadastro ADD CONSTRAINT mudancas_de_cadastro_campo_check CHECK (campo IN (
    'empresa', 'cnpj', 'regime', 'email', 'contrato_social', 'alteracao_contratual',
    'nome_fantasia', 'porte', 'telefone', 'cep', 'logradouro', 'numero_do_endereco', 'complemento',
    'bairro', 'cidade', 'uf', 'atividades', 'socios', 'valores'));

CREATE OR REPLACE FUNCTION public.registrar_mudanca_do_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_antes jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_depois jsonb := to_jsonb(new);
  v_ficha uuid := nullif(current_setting('app.ficha_da_mudanca', true), '')::uuid;
begin
  if tg_op = 'UPDATE' or v_ficha is not null then
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    select new.id, campo, v_antes ->> campo, v_depois ->> campo, auth.uid(), v_ficha
      from unnest(array['empresa', 'cnpj', 'regime', 'email']) as campo
     where v_antes ->> campo is distinct from v_depois ->> campo;
  end if;

  if tg_op = 'UPDATE' then
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    select new.id, campo, v_antes ->> campo, v_depois ->> campo, auth.uid(), v_ficha
      from unnest(array['nome_fantasia', 'porte', 'telefone', 'cep', 'logradouro',
                        'numero_do_endereco', 'complemento', 'bairro', 'cidade', 'uf']) as campo
     where v_antes ->> campo is distinct from v_depois ->> campo;
  end if;

  if v_antes ->> 'contrato_social_caminho' is distinct from v_depois ->> 'contrato_social_caminho' then
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    values (
      new.id, 'contrato_social',
      case when v_antes ->> 'contrato_social_caminho' is not null then 'anexado' end,
      case when v_depois ->> 'contrato_social_caminho' is not null then 'anexado' end,
      auth.uid(), v_ficha
    );
  end if;
  return null;
end;
$$;

CREATE FUNCTION public.dados_da_ficha_do_cliente(p_cliente_id uuid) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select jsonb_build_object(
    'empresa', jsonb_build_object(
      'razaoSocial', c.empresa, 'cnpj', c.cnpj, 'regime', c.regime::text, 'email', c.email,
      'nomeFantasia', c.nome_fantasia, 'porte', c.porte, 'telefone', c.telefone),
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
REVOKE ALL ON FUNCTION public.dados_da_ficha_do_cliente(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dados_da_ficha_do_cliente(uuid) TO service_role;

CREATE FUNCTION public.ler_dados_da_ficha_do_cliente(p_cliente_id uuid) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_dados jsonb;
begin
  if not (public.pode_acao_da_ficha('ver_ficha') and public.pode_ver_cliente(p_cliente_id)) then
    raise exception 'sem permissão para ler os dados do Cliente' using errcode = '42501';
  end if;
  v_dados := public.dados_da_ficha_do_cliente(p_cliente_id);
  if v_dados is null then
    return null;
  end if;
  if not public.pode_acao_da_ficha('ver_valores_da_ficha') then
    v_dados := v_dados - 'valores';
  end if;
  return v_dados;
end;
$$;
REVOKE ALL ON FUNCTION public.ler_dados_da_ficha_do_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ler_dados_da_ficha_do_cliente(uuid) TO authenticated, service_role;

CREATE FUNCTION public.ficha_de_alteracao_em_conflito(p_ficha_id uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
begin
  if not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'sem permissão para ler a Ficha' using errcode = '42501';
  end if;
  select * into v_ficha from public.fichas where id = p_ficha_id and tipo = 'alteracao';
  if not found or v_ficha.cliente_id is null then
    raise exception 'Ficha de alteração não encontrada' using errcode = 'P0002';
  end if;
  if not public.pode_ver_cliente(v_ficha.cliente_id) then
    raise exception 'sem permissão para ler a Ficha' using errcode = '42501';
  end if;
  return public.dados_da_ficha_do_cliente(v_ficha.cliente_id) is distinct from (
    select a.dados from public.ficha_dados_do_cliente_antes a where a.ficha_id = p_ficha_id);
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_de_alteracao_em_conflito(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ficha_de_alteracao_em_conflito(uuid) TO authenticated, service_role;

CREATE FUNCTION public.criar_ficha_de_alteracao(p_id uuid, p_cliente_id uuid) RETURNS void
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

  insert into public.fichas (id, tipo, criada_por, catalogo_de_providencias, cliente_id)
  values (p_id, 'alteracao', auth.uid(), public.catalogo_de_providencias_em_json(), p_cliente_id);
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
REVOKE ALL ON FUNCTION public.criar_ficha_de_alteracao(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_ficha_de_alteracao(uuid, uuid) TO authenticated, service_role;

CREATE FUNCTION public.concluir_ficha_de_alteracao(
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
  v_travam := public.providencias_da_ficha_que_travam(p_ficha_id);
  if cardinality(v_travam) > 0 then
    raise exception 'faltam providências obrigatórias' using errcode = '23514',
      detail = array_to_string(v_travam, ', ');
  end if;

  select * into v_cliente from public.clientes where id = v_ficha.cliente_id for update;
  if not found then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  v_antes := public.dados_da_ficha_do_cliente(v_cliente.id);
  if v_antes is distinct from (
    select a.dados from public.ficha_dados_do_cliente_antes a where a.ficha_id = p_ficha_id) then
    raise exception 'o Cliente mudou desde que o formulário foi aberto' using errcode = 'PT409';
  end if;
  if (p_dados ->> 'regime') is distinct from v_cliente.regime::text then
    raise exception 'a troca de Regime tem fluxo próprio' using errcode = '23514';
  end if;
  select c.id into v_onde from public.clientes c where c.cnpj = v_cnpj and c.id <> v_cliente.id;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'cliente:' || v_onde;
  end if;

  perform set_config('app.ficha_da_mudanca', p_ficha_id::text, true);
  update public.clientes
     set empresa = btrim(p_dados ->> 'empresa'), cnpj = v_cnpj, email = p_dados ->> 'email',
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
REVOKE ALL ON FUNCTION public.concluir_ficha_de_alteracao(uuid, uuid, jsonb, jsonb)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.concluir_ficha_de_alteracao(uuid, uuid, jsonb, jsonb)
    TO service_role;

CREATE OR REPLACE FUNCTION public.editar_dados_do_cliente(
    p_cliente_id uuid, p_empresa text, p_cnpj text, p_email text,
    p_lido_empresa text, p_lido_cnpj text, p_lido_email text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_cliente public.clientes;
begin
  if not (public.sou_do_adm()
          or (public.acesso_liberado() and coalesce(public.meu_papel() = 'admin', false))) then
    raise exception 'Só o Admin e o ADM editam os dados do Cliente.' using errcode = '42501';
  end if;
  select * into v_cliente from public.clientes where id = p_cliente_id;
  if not found then
    raise exception 'Cliente não encontrado.' using errcode = 'P0002';
  end if;
  if btrim(coalesce(p_empresa, '')) is distinct from v_cliente.empresa
     or coalesce(p_cnpj, '') is distinct from v_cliente.cnpj
     or nullif(btrim(coalesce(p_email, '')), '') is distinct from v_cliente.email then
    raise exception 'Os dados da Ficha só mudam por Ficha de alteração.' using errcode = '55000';
  end if;
end;
$$;

COMMIT;
