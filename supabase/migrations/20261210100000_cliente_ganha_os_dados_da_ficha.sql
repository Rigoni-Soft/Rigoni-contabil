BEGIN;

ALTER TABLE public.clientes
    ADD COLUMN nome_fantasia text,
    ADD COLUMN porte text,
    ADD COLUMN telefone text,
    ADD COLUMN cep text,
    ADD COLUMN logradouro text,
    ADD COLUMN numero_do_endereco text,
    ADD COLUMN complemento text,
    ADD COLUMN bairro text,
    ADD COLUMN cidade text,
    ADD COLUMN uf text,
    ADD COLUMN origem text,
    ADD COLUMN escritorio_antigo text,
    ADD COLUMN data_inicio_responsabilidade date,
    ADD COLUMN data_fim_responsabilidade date,
    ADD COLUMN protocolo text,
    ADD COLUMN codigo_no_sistema_contabil text,
    ADD CONSTRAINT clientes_origem_check CHECK (origem IS NULL OR origem IN ('abertura', 'transferencia')),
    ADD CONSTRAINT clientes_cep_check CHECK (cep IS NULL OR cep ~ '^[0-9]{8}$'),
    ADD CONSTRAINT clientes_uf_check CHECK (uf IS NULL OR uf ~ '^[A-Z]{2}$'),
    ADD CONSTRAINT clientes_responsabilidade_check CHECK (
        data_fim_responsabilidade IS NULL OR data_inicio_responsabilidade IS NULL
        OR data_fim_responsabilidade >= data_inicio_responsabilidade);

CREATE TABLE public.cliente_socios (
    id uuid NOT NULL,
    cliente_id uuid NOT NULL,
    tipo text NOT NULL,
    nome text NOT NULL,
    identificacao text,
    participacao numeric(5, 2),
    administrador boolean DEFAULT false NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cliente_socios_pkey PRIMARY KEY (id),
    CONSTRAINT cliente_socios_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT cliente_socios_tipo_check CHECK (tipo IN ('pf', 'pj')),
    CONSTRAINT cliente_socios_identificacao_check CHECK (
        identificacao IS NULL
        OR (tipo = 'pf' AND identificacao ~ '^[0-9]{11}$')
        OR (tipo = 'pj' AND identificacao ~ '^[0-9]{14}$')),
    CONSTRAINT cliente_socios_participacao_check CHECK (participacao IS NULL OR participacao BETWEEN 0 AND 100)
);
CREATE INDEX cliente_socios_cliente_idx ON public.cliente_socios (cliente_id);

CREATE TABLE public.cliente_atividades (
    id uuid NOT NULL,
    cliente_id uuid NOT NULL,
    cnae text NOT NULL,
    descricao text NOT NULL,
    principal boolean DEFAULT false NOT NULL,
    anexos text[] DEFAULT '{}' NOT NULL,
    elegivel_fator_r boolean DEFAULT false NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cliente_atividades_pkey PRIMARY KEY (id),
    CONSTRAINT cliente_atividades_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT cliente_atividades_cnae_check CHECK (cnae ~ '^[0-9]{7}$'),
    CONSTRAINT cliente_atividades_cnae_unico UNIQUE (cliente_id, cnae)
);
CREATE UNIQUE INDEX cliente_atividades_uma_principal
    ON public.cliente_atividades (cliente_id) WHERE principal;

CREATE TABLE public.cliente_valores (
    cliente_id uuid NOT NULL,
    despesas_de_abertura numeric(14, 2),
    honorarios_mensais numeric(14, 2),
    balanco_anual numeric(14, 2),
    irpj_anual numeric(14, 2),
    CONSTRAINT cliente_valores_pkey PRIMARY KEY (cliente_id),
    CONSTRAINT cliente_valores_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT cliente_valores_nao_negativos CHECK (
        coalesce(despesas_de_abertura, 0) >= 0 AND coalesce(honorarios_mensais, 0) >= 0
        AND coalesce(balanco_anual, 0) >= 0 AND coalesce(irpj_anual, 0) >= 0)
);

ALTER TABLE public.cliente_socios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_atividades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cliente_valores ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.cliente_socios, public.cliente_atividades, public.cliente_valores
    FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.cliente_socios, public.cliente_atividades, public.cliente_valores
    TO authenticated;
GRANT ALL ON TABLE public.cliente_socios, public.cliente_atividades, public.cliente_valores
    TO service_role;

CREATE POLICY cliente_socios_select ON public.cliente_socios FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha') AND public.pode_ver_cliente(cliente_id));
CREATE POLICY cliente_atividades_select ON public.cliente_atividades FOR SELECT TO authenticated
    USING (public.pode_ver_atividade_do_cliente(cliente_id));
CREATE POLICY cliente_valores_select ON public.cliente_valores FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_valores_da_ficha') AND public.pode_ver_cliente(cliente_id));

CREATE FUNCTION public.gravar_cliente_da_ficha(p_id uuid, p_dados jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_regime public.regime := (p_dados ->> 'regime')::public.regime;
  v_endereco jsonb := coalesce(p_dados -> 'endereco', '{}'::jsonb);
  v_valores jsonb := p_dados -> 'valores';
begin
  if not public.pode_acao_da_ficha('criar_cliente_pela_ficha') then
    raise exception 'sem permissão para criar Cliente pela Ficha' using errcode = '42501';
  end if;

  insert into public.clientes (
    id, empresa, cnpj, regime, contrato_social_caminho, email,
    nome_fantasia, porte, telefone,
    cep, logradouro, numero_do_endereco, complemento, bairro, cidade, uf,
    origem, escritorio_antigo, data_inicio_responsabilidade, data_fim_responsabilidade,
    protocolo, codigo_no_sistema_contabil
  ) values (
    p_id, p_dados ->> 'empresa', p_dados ->> 'cnpj', v_regime,
    p_dados ->> 'contratoSocialCaminho', p_dados ->> 'email',
    p_dados ->> 'nomeFantasia', p_dados ->> 'porte', p_dados ->> 'telefone',
    v_endereco ->> 'cep', v_endereco ->> 'logradouro', v_endereco ->> 'numero',
    v_endereco ->> 'complemento', v_endereco ->> 'bairro', v_endereco ->> 'cidade',
    v_endereco ->> 'uf',
    p_dados ->> 'origem', p_dados ->> 'escritorioAntigo',
    (p_dados ->> 'dataInicioResponsabilidade')::date,
    (p_dados ->> 'dataFimResponsabilidade')::date,
    p_dados ->> 'protocolo', p_dados ->> 'codigoNoSistemaContabil'
  );

  insert into public.cliente_alteracoes_contratuais (id, cliente_id, numero, data, arquivo_caminho)
  select (item ->> 'id')::uuid, p_id, (item ->> 'numero')::integer, (item ->> 'data')::date,
         item ->> 'arquivoCaminho'
    from jsonb_array_elements(coalesce(p_dados -> 'alteracoes', '[]'::jsonb)) as item;

  insert into public.cliente_socios (id, cliente_id, tipo, nome, identificacao, participacao, administrador)
  select (item ->> 'id')::uuid, p_id, item ->> 'tipo', item ->> 'nome', item ->> 'identificacao',
         (item ->> 'participacao')::numeric, coalesce((item ->> 'administrador')::boolean, false)
    from jsonb_array_elements(coalesce(p_dados -> 'socios', '[]'::jsonb)) as item;

  insert into public.cliente_atividades (id, cliente_id, cnae, descricao, principal, anexos, elegivel_fator_r)
  select (item ->> 'id')::uuid, p_id, item ->> 'cnae', item ->> 'descricao',
         coalesce((item ->> 'principal')::boolean, false),
         coalesce(array(select jsonb_array_elements_text(item -> 'anexos')), '{}'),
         coalesce((item ->> 'elegivelFatorR')::boolean, false)
    from jsonb_array_elements(coalesce(p_dados -> 'atividades', '[]'::jsonb)) as item;

  if v_valores is not null and v_valores <> 'null'::jsonb then
    insert into public.cliente_valores
      (cliente_id, despesas_de_abertura, honorarios_mensais, balanco_anual, irpj_anual)
    values (
      p_id, (v_valores ->> 'despesasDeAbertura')::numeric, (v_valores ->> 'honorariosMensais')::numeric,
      (v_valores ->> 'balancoAnual')::numeric, (v_valores ->> 'irpjAnual')::numeric
    );
  end if;

  if v_regime in ('mei', 'simples_nacional') then
    insert into public.cliente_cadastro_operacional_sn
      (cliente_id, forma_envio, documento_obrigatorio, das_status, observacoes_gerais)
    values (p_id, 'whatsapp', 'negativo', 'pendente', '');
  end if;
end;
$$;

REVOKE ALL ON FUNCTION public.gravar_cliente_da_ficha(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gravar_cliente_da_ficha(uuid, jsonb) TO authenticated, service_role;

COMMIT;
