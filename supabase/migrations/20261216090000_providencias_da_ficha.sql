BEGIN;

CREATE TABLE public.catalogo_de_providencias (
    chave text NOT NULL,
    nome text NOT NULL,
    tipos text[] NOT NULL,
    regimes text[],
    obrigatoria boolean NOT NULL,
    valor text,
    documento text,
    prazo_dias integer,
    prazo_base text,
    acesso_a_portal boolean DEFAULT false NOT NULL,
    ordem integer NOT NULL,
    CONSTRAINT catalogo_de_providencias_pkey PRIMARY KEY (chave),
    CONSTRAINT catalogo_de_providencias_nome_check CHECK (btrim(nome) <> ''),
    CONSTRAINT catalogo_de_providencias_tipos_check CHECK (
        cardinality(tipos) > 0
        AND tipos <@ ARRAY['abertura', 'alteracao', 'baixa', 'transferencia']),
    CONSTRAINT catalogo_de_providencias_regimes_check CHECK (
        regimes IS NULL OR (cardinality(regimes) > 0
        AND regimes <@ ARRAY['simples_nacional', 'lucro_presumido', 'lucro_real', 'mei'])),
    CONSTRAINT catalogo_de_providencias_valor_check CHECK (
        valor IS NULL OR valor IN ('protocolo', 'codigo_no_sistema_contabil')),
    CONSTRAINT catalogo_de_providencias_prazo_check CHECK (
        (prazo_dias IS NULL AND prazo_base IS NULL)
        OR (prazo_dias > 0 AND prazo_base = 'data_da_ficha'))
);

ALTER TABLE public.catalogo_de_providencias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.catalogo_de_providencias FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.catalogo_de_providencias TO authenticated;
GRANT ALL ON TABLE public.catalogo_de_providencias TO service_role;
CREATE POLICY catalogo_de_providencias_select ON public.catalogo_de_providencias
    FOR SELECT TO authenticated USING (public.pode_acao_da_ficha('ver_ficha'));

INSERT INTO public.catalogo_de_providencias
    (chave, nome, tipos, regimes, obrigatoria, valor, documento, prazo_dias, prazo_base, acesso_a_portal, ordem)
VALUES
    ('procuracao_do_escritorio', 'Procuração do escritório', ARRAY['abertura', 'transferencia'], NULL,
     true, NULL, 'procuracoes', NULL, NULL, false, 10),
    ('contrato_de_prestacao', 'Contrato de prestação de serviços', ARRAY['abertura', 'transferencia'], NULL,
     true, NULL, 'contrato_de_prestacao', NULL, NULL, false, 20),
    ('codigo_no_sistema_contabil', 'Código do Cliente no sistema contábil', ARRAY['abertura', 'transferencia'], NULL,
     true, 'codigo_no_sistema_contabil', NULL, NULL, NULL, false, 30),
    ('procuracao_da_receita', 'Procuração da Receita', ARRAY['abertura', 'transferencia'],
     ARRAY['lucro_presumido'], true, NULL, NULL, 30, 'data_da_ficha', false, 40),
    ('codigo_do_simples', 'Código do Simples Nacional', ARRAY['abertura', 'transferencia'],
     ARRAY['simples_nacional'], true, NULL, 'codigo_do_simples', 30, 'data_da_ficha', false, 50),
    ('receita_estadual', 'Receita Estadual', ARRAY['abertura', 'transferencia'],
     ARRAY['simples_nacional', 'lucro_presumido'], true, NULL, 'receita_estadual', NULL, NULL, false, 60),
    ('protocolo_da_abertura', 'Protocolo da abertura', ARRAY['abertura'], NULL,
     false, 'protocolo', NULL, NULL, NULL, false, 70),
    ('ponto_de_referencia', 'Declaração de ponto de referência', ARRAY['abertura', 'transferencia'], NULL,
     false, NULL, NULL, NULL, NULL, false, 80),
    ('vinculo_com_a_prefeitura', 'Vínculo com a prefeitura', ARRAY['abertura', 'transferencia'], NULL,
     false, 'protocolo', NULL, NULL, NULL, true, 90),
    ('bombeiros', 'Bombeiros', ARRAY['abertura', 'transferencia'], NULL,
     false, NULL, NULL, NULL, NULL, false, 100),
    ('vigilancia_sanitaria', 'Vigilância sanitária', ARRAY['abertura', 'transferencia'], NULL,
     false, NULL, NULL, NULL, NULL, false, 110),
    ('alvara', 'Alvará', ARRAY['abertura', 'transferencia'], NULL,
     false, NULL, 'alvara', NULL, NULL, false, 120),
    ('baixa_do_alvara', 'Baixa do alvará', ARRAY['baixa'], NULL,
     false, NULL, NULL, NULL, NULL, false, 130),
    ('baixa_na_receita_estadual', 'Baixa na Receita Estadual', ARRAY['baixa'], NULL,
     false, NULL, NULL, NULL, NULL, false, 140);

CREATE FUNCTION public.catalogo_de_providencias_em_json() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'chave', c.chave, 'nome', c.nome, 'tipos', to_jsonb(c.tipos),
      'regimes', to_jsonb(c.regimes), 'obrigatoria', c.obrigatoria, 'valor', c.valor,
      'documento', c.documento, 'prazoDias', c.prazo_dias, 'prazoBase', c.prazo_base,
      'acessoAPortal', c.acesso_a_portal, 'ordem', c.ordem) order by c.ordem), '[]'::jsonb)
    from public.catalogo_de_providencias c;
$$;
REVOKE ALL ON FUNCTION public.catalogo_de_providencias_em_json() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.catalogo_de_providencias_em_json() TO service_role;

UPDATE public.fichas
   SET catalogo_de_providencias = public.catalogo_de_providencias_em_json()
 WHERE catalogo_de_providencias IS NULL AND estado NOT IN ('concluida', 'cancelada');

CREATE OR REPLACE FUNCTION public.criar_ficha(p_id uuid, p_tipo text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_tipo not in ('abertura', 'alteracao', 'baixa', 'transferencia')
     or not public.pode_acao_da_ficha('criar_ficha_de_' || p_tipo) then
    raise exception 'sem permissão para criar Ficha de %', p_tipo using errcode = '42501';
  end if;
  insert into public.fichas (id, tipo, criada_por, catalogo_de_providencias)
  values (p_id, p_tipo, auth.uid(), public.catalogo_de_providencias_em_json());
  perform public.registrar_transicao_da_ficha(p_id, 'criada');
end;
$$;

CREATE TABLE public.ficha_providencias (
    ficha_id uuid NOT NULL,
    chave text NOT NULL,
    estado text NOT NULL,
    data date,
    observacao text,
    valor text,
    setor_do_acesso text,
    marcado_por uuid NOT NULL,
    marcado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_providencias_pkey PRIMARY KEY (ficha_id, chave),
    CONSTRAINT ficha_providencias_ficha_fkey FOREIGN KEY (ficha_id)
        REFERENCES public.fichas(id) ON DELETE CASCADE,
    CONSTRAINT ficha_providencias_setor_fkey FOREIGN KEY (setor_do_acesso)
        REFERENCES public.setores(slug),
    CONSTRAINT ficha_providencias_estado_check CHECK (
        estado IN ('a_fazer', 'feito', 'falta_assinar', 'nao_se_aplica')),
    CONSTRAINT ficha_providencias_observacao_check CHECK (char_length(observacao) <= 500),
    CONSTRAINT ficha_providencias_valor_check CHECK (char_length(valor) <= 100)
);

CREATE TABLE public.cliente_providencias (
    cliente_id uuid NOT NULL,
    chave text NOT NULL,
    nome text NOT NULL,
    estado text NOT NULL,
    data date,
    observacao text,
    valor text,
    valor_tipo text,
    documento text,
    acesso_a_portal boolean DEFAULT false NOT NULL,
    setor_do_acesso text,
    marcado_por uuid,
    marcado_em timestamp with time zone,
    CONSTRAINT cliente_providencias_pkey PRIMARY KEY (cliente_id, chave),
    CONSTRAINT cliente_providencias_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT cliente_providencias_setor_fkey FOREIGN KEY (setor_do_acesso)
        REFERENCES public.setores(slug),
    CONSTRAINT cliente_providencias_estado_check CHECK (
        estado IN ('a_fazer', 'feito', 'falta_assinar', 'nao_se_aplica')),
    CONSTRAINT cliente_providencias_valor_tipo_check CHECK (
        valor_tipo IS NULL OR valor_tipo IN ('protocolo', 'codigo_no_sistema_contabil')),
    CONSTRAINT cliente_providencias_observacao_check CHECK (char_length(observacao) <= 500),
    CONSTRAINT cliente_providencias_valor_check CHECK (char_length(valor) <= 100)
);

ALTER TABLE public.ficha_providencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_providencias ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_providencias, public.cliente_providencias
    FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ficha_providencias, public.cliente_providencias TO authenticated;
GRANT ALL ON TABLE public.ficha_providencias, public.cliente_providencias TO service_role;
CREATE POLICY ficha_providencias_select ON public.ficha_providencias
    FOR SELECT TO authenticated USING (public.pode_acao_da_ficha('marcar_providencia'));
CREATE POLICY cliente_providencias_select ON public.cliente_providencias
    FOR SELECT TO authenticated USING (public.pode_acao_da_ficha('marcar_providencia'));

CREATE FUNCTION public.exigir_marca_valida_de_providencia(
    p_valor_tipo text, p_acesso_a_portal boolean, p_estado text, p_valor text, p_setor text)
    RETURNS void
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public'
    AS $$
begin
  if p_estado is null or p_estado not in ('a_fazer', 'feito', 'falta_assinar', 'nao_se_aplica') then
    raise exception 'estado da providência inválido' using errcode = '23514';
  end if;
  if p_valor is not null and p_valor_tipo is null then
    raise exception 'a providência não guarda valor' using errcode = '23514';
  end if;
  if p_setor is not null and not p_acesso_a_portal then
    raise exception 'só a providência de acesso a portal guarda o Setor' using errcode = '23514';
  end if;
  if p_setor is not null and not exists (select 1 from public.setores where slug = p_setor) then
    raise exception 'Setor inexistente' using errcode = '23514';
  end if;
end;
$$;
REVOKE ALL ON FUNCTION public.exigir_marca_valida_de_providencia(text, boolean, text, text, text)
    FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.marcar_providencia_da_ficha(
    p_ficha_id uuid, p_chave text, p_estado text, p_data date, p_observacao text, p_valor text,
    p_setor_do_acesso text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_modelo jsonb;
begin
  if not public.pode_acao_da_ficha('marcar_providencia') then
    raise exception 'só o Societário marca providências' using errcode = '42501';
  end if;
  select * into v_ficha from public.fichas where id = p_ficha_id for update;
  if not found then
    raise exception 'Ficha inexistente' using errcode = 'P0002';
  end if;
  if v_ficha.estado in ('concluida', 'cancelada') then
    raise exception 'a Ficha não aceita mais providências' using errcode = '55000';
  end if;
  select m into v_modelo
    from jsonb_array_elements(coalesce(v_ficha.catalogo_de_providencias, '[]'::jsonb)) m
   where m ->> 'chave' = p_chave;
  if v_modelo is null then
    raise exception 'providência inexistente na Ficha' using errcode = 'P0002';
  end if;
  perform public.exigir_marca_valida_de_providencia(
    v_modelo ->> 'valor', (v_modelo ->> 'acessoAPortal')::boolean, p_estado,
    nullif(btrim(p_valor), ''), p_setor_do_acesso);

  insert into public.ficha_providencias
    (ficha_id, chave, estado, data, observacao, valor, setor_do_acesso, marcado_por)
  values (p_ficha_id, p_chave, p_estado, p_data, nullif(btrim(p_observacao), ''),
          nullif(btrim(p_valor), ''), p_setor_do_acesso, auth.uid())
  on conflict (ficha_id, chave) do update
     set estado = excluded.estado, data = excluded.data, observacao = excluded.observacao,
         valor = excluded.valor, setor_do_acesso = excluded.setor_do_acesso,
         marcado_por = excluded.marcado_por, marcado_em = now();
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.providencia_marcada',
          p_ficha_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.marcar_providencia_da_ficha(uuid, text, text, date, text, text, text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_providencia_da_ficha(uuid, text, text, date, text, text, text)
    TO authenticated, service_role;

CREATE FUNCTION public.marcar_providencia_do_cliente(
    p_cliente_id uuid, p_chave text, p_estado text, p_data date, p_observacao text, p_valor text,
    p_setor_do_acesso text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_linha public.cliente_providencias;
  v_valor text := nullif(btrim(p_valor), '');
begin
  if not public.pode_acao_da_ficha('marcar_providencia') then
    raise exception 'só o Societário marca providências' using errcode = '42501';
  end if;
  select * into v_linha from public.cliente_providencias
   where cliente_id = p_cliente_id and chave = p_chave for update;
  if not found then
    raise exception 'providência inexistente no Cliente' using errcode = 'P0002';
  end if;
  perform public.exigir_marca_valida_de_providencia(
    v_linha.valor_tipo, v_linha.acesso_a_portal, p_estado, v_valor, p_setor_do_acesso);

  update public.cliente_providencias
     set estado = p_estado, data = p_data, observacao = nullif(btrim(p_observacao), ''),
         valor = v_valor, setor_do_acesso = p_setor_do_acesso, marcado_por = auth.uid(),
         marcado_em = now()
   where cliente_id = p_cliente_id and chave = p_chave;
  if v_valor is not null and p_estado <> 'nao_se_aplica' then
    if v_linha.valor_tipo = 'protocolo' then
      update public.clientes set protocolo = v_valor where id = p_cliente_id;
    elsif v_linha.valor_tipo = 'codigo_no_sistema_contabil' then
      update public.clientes set codigo_no_sistema_contabil = v_valor where id = p_cliente_id;
    end if;
  end if;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'cliente.providencia_marcada',
          p_cliente_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.marcar_providencia_do_cliente(uuid, text, text, date, text, text, text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_providencia_do_cliente(uuid, text, text, date, text, text, text)
    TO authenticated, service_role;

CREATE FUNCTION public.providencias_da_ficha_que_travam(p_ficha_id uuid) RETURNS text[]
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(array_agg(m ->> 'nome' order by (m ->> 'ordem')::integer), '{}')
    from public.fichas f
   cross join lateral jsonb_array_elements(coalesce(f.catalogo_de_providencias, '[]'::jsonb)) m
   where f.id = p_ficha_id
     and (m ->> 'obrigatoria')::boolean
     and m -> 'tipos' ? f.tipo
     and (m -> 'regimes' = 'null'::jsonb
          or m -> 'regimes' ? coalesce((select p.dados ->> 'regime' from public.ficha_passos p
                                         where p.ficha_id = f.id and p.passo = 'empresa'), ''))
     and not exists (
       select 1 from public.ficha_providencias r
        where r.ficha_id = f.id and r.chave = m ->> 'chave'
          and r.estado in ('feito', 'nao_se_aplica'))
     and not exists (
       select 1 from public.ficha_documentos d
        where d.ficha_id = f.id and d.categoria = m ->> 'documento');
$$;
REVOKE ALL ON FUNCTION public.providencias_da_ficha_que_travam(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.providencias_da_ficha_que_travam(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.concluir_ficha_de_abertura(
    p_ficha_id uuid, p_ator_id uuid, p_cliente_id uuid, p_dados jsonb, p_passos jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_cnpj text := p_dados ->> 'cnpj';
  v_socios jsonb := coalesce(p_dados -> 'socios', '[]'::jsonb);
  v_onde uuid;
  v_travam text[];
  v_regime text;
begin
  perform set_config('request.jwt.claim.sub', p_ator_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_ator_id, 'role', 'authenticated')::text, true);
  v_ficha := public.ficha_para_transicao(p_ficha_id);

  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário conclui' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.tipo <> 'abertura' then
    raise exception 'o tipo da Ficha ainda não se conclui' using errcode = '55000';
  end if;
  if p_passos is distinct from (
    select coalesce(jsonb_object_agg(passo, dados), '{}'::jsonb)
      from public.ficha_passos where ficha_id = p_ficha_id) then
    raise exception 'a Ficha mudou desde a leitura' using errcode = 'PT409';
  end if;
  if coalesce(v_cnpj, '') !~ '^[0-9A-Z]{12}[0-9]{2}$' then
    raise exception 'CNPJ inválido' using errcode = '23514';
  end if;
  if public.faltam_os_obrigatorios_da_ficha(p_ficha_id) then
    raise exception 'faltam campos obrigatórios' using errcode = '23514';
  end if;
  v_travam := public.providencias_da_ficha_que_travam(p_ficha_id);
  if cardinality(v_travam) > 0 then
    raise exception 'faltam providências obrigatórias' using errcode = '23514',
      detail = array_to_string(v_travam, ', ');
  end if;

  select c.id into v_onde from public.clientes c where c.cnpj = v_cnpj;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'cliente:' || v_onde;
  end if;
  select f.id into v_onde
    from public.fichas f
    join public.ficha_passos p on p.ficha_id = f.id and p.passo = 'empresa'
   where f.id <> p_ficha_id and f.estado not in ('concluida', 'cancelada')
     and upper(regexp_replace(coalesce(p.dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g')) = v_cnpj
   limit 1;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'ficha:' || v_onde;
  end if;

  perform set_config('app.ficha_da_mudanca', p_ficha_id::text, true);
  perform public.gravar_cliente_da_ficha(p_cliente_id, p_dados || jsonb_build_object(
    'contratoSocialCaminho', (
      select d.caminho from public.ficha_documentos d
       where d.ficha_id = p_ficha_id and d.categoria = 'contrato_social'
       order by d.versao desc limit 1)));
  perform set_config('app.ficha_da_mudanca', '', true);

  insert into public.cliente_contatos (id, cliente_id, nome, telefone, email, dono_setor)
  select gen_random_uuid(), p_cliente_id, item ->> 'nome', item ->> 'telefone', item ->> 'email',
         'administrativo'
    from jsonb_array_elements(coalesce(p_dados -> 'contatos', '[]'::jsonb)) as item;

  insert into public.cliente_documentos
    (id, cliente_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por, enviado_em)
  select gen_random_uuid(), p_cliente_id, d.categoria,
         (select s ->> 'id' from jsonb_array_elements(v_socios) s where s ->> 'ref' = d.socio_ref limit 1),
         d.rotulo, d.versao, d.caminho, d.nome_do_arquivo, d.tipo_mime, d.tamanho_em_bytes,
         d.enviado_por, d.enviado_em
    from public.ficha_documentos d
   where d.ficha_id = p_ficha_id;

  v_regime := coalesce(p_passos -> 'empresa' ->> 'regime', '');
  insert into public.cliente_providencias
    (cliente_id, chave, nome, estado, data, observacao, valor, valor_tipo, documento,
     acesso_a_portal, setor_do_acesso, marcado_por, marcado_em)
  select p_cliente_id, m ->> 'chave', m ->> 'nome', coalesce(r.estado, 'a_fazer'), r.data,
         r.observacao, r.valor, m ->> 'valor', m ->> 'documento',
         (m ->> 'acessoAPortal')::boolean, r.setor_do_acesso, r.marcado_por, r.marcado_em
    from jsonb_array_elements(coalesce(v_ficha.catalogo_de_providencias, '[]'::jsonb)) m
    left join public.ficha_providencias r
      on r.ficha_id = p_ficha_id and r.chave = m ->> 'chave'
   where not (m ->> 'obrigatoria')::boolean
     and m -> 'tipos' ? v_ficha.tipo
     and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? v_regime);

  update public.clientes c
     set protocolo = coalesce((
           select r.valor from public.ficha_providencias r
            where r.ficha_id = p_ficha_id and r.valor is not null
              and r.estado <> 'nao_se_aplica'
              and r.chave in (select m ->> 'chave'
                                from jsonb_array_elements(v_ficha.catalogo_de_providencias) m
                               where m ->> 'valor' = 'protocolo')
            order by r.marcado_em desc limit 1), c.protocolo),
         codigo_no_sistema_contabil = coalesce((
           select r.valor from public.ficha_providencias r
            where r.ficha_id = p_ficha_id and r.valor is not null
              and r.estado <> 'nao_se_aplica'
              and r.chave in (select m ->> 'chave'
                                from jsonb_array_elements(v_ficha.catalogo_de_providencias) m
                               where m ->> 'valor' = 'codigo_no_sistema_contabil')
            order by r.marcado_em desc limit 1), c.codigo_no_sistema_contabil)
   where c.id = p_cliente_id;

  update public.ficha_passos
     set dados = dados || jsonb_build_object('cnpj', v_cnpj), atualizado_por = auth.uid(),
         atualizado_em = now()
   where ficha_id = p_ficha_id and passo = 'empresa';
  update public.fichas set estado = 'concluida', cliente_id = p_cliente_id, atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'concluida');
end;
$$;

COMMIT;
