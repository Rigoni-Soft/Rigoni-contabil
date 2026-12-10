BEGIN;

CREATE TABLE public.fichas (
    id uuid NOT NULL,
    tipo text NOT NULL,
    estado text DEFAULT 'rascunho' NOT NULL,
    criada_por uuid NOT NULL,
    criada_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizada_em timestamp with time zone DEFAULT now() NOT NULL,
    enviada_em timestamp with time zone,
    catalogo_de_providencias jsonb,
    CONSTRAINT fichas_pkey PRIMARY KEY (id),
    CONSTRAINT fichas_tipo_check CHECK (tipo IN ('abertura', 'alteracao', 'baixa', 'transferencia')),
    CONSTRAINT fichas_estado_check CHECK (estado IN (
        'rascunho', 'enviada', 'em_complemento_do_adm', 'aguardando_confirmacao',
        'confirmada', 'concluida', 'devolvida', 'cancelada'))
);
CREATE INDEX fichas_tipo_estado_idx ON public.fichas (tipo, estado, criada_em DESC);

CREATE TABLE public.ficha_passos (
    ficha_id uuid NOT NULL,
    passo text NOT NULL,
    dados jsonb NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_por uuid NOT NULL,
    CONSTRAINT ficha_passos_pkey PRIMARY KEY (ficha_id, passo),
    CONSTRAINT ficha_passos_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE,
    CONSTRAINT ficha_passos_passo_check CHECK (passo IN (
        'empresa', 'endereco', 'atividade', 'imovel', 'contatos', 'socios', 'valores', 'documentos')),
    CONSTRAINT ficha_passos_dados_objeto CHECK (jsonb_typeof(dados) = 'object'),
    CONSTRAINT ficha_passos_dados_tamanho CHECK (pg_column_size(dados) <= 65536)
);

CREATE TABLE public.ficha_linha_do_tempo (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ficha_id uuid NOT NULL,
    evento text NOT NULL,
    ator_id uuid NOT NULL,
    ator_nome text NOT NULL,
    motivo text,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_linha_do_tempo_pkey PRIMARY KEY (id),
    CONSTRAINT ficha_linha_do_tempo_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE
);
CREATE INDEX ficha_linha_do_tempo_ficha_idx ON public.ficha_linha_do_tempo (ficha_id, criado_em);

ALTER TABLE public.fichas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ficha_passos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ficha_linha_do_tempo ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.fichas, public.ficha_passos, public.ficha_linha_do_tempo
    FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.fichas, public.ficha_passos, public.ficha_linha_do_tempo TO authenticated;
GRANT ALL ON TABLE public.fichas, public.ficha_passos, public.ficha_linha_do_tempo TO service_role;

CREATE POLICY fichas_select ON public.fichas FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha'));
CREATE POLICY ficha_passos_select ON public.ficha_passos FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha')
           AND (passo <> 'valores' OR public.pode_acao_da_ficha('ver_valores_da_ficha')));
CREATE POLICY ficha_linha_do_tempo_select ON public.ficha_linha_do_tempo FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha'));

CREATE FUNCTION public.registrar_transicao_da_ficha(p_ficha_id uuid, p_evento text, p_motivo text DEFAULT NULL)
    RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_linhas integer;
begin
  insert into public.ficha_linha_do_tempo (ficha_id, evento, ator_id, ator_nome, motivo)
  select p_ficha_id, p_evento, auth.uid(), perfis.nome, p_motivo
    from public.perfis where perfis.id = auth.uid();
  get diagnostics v_linhas = row_count;
  if v_linhas = 0 then
    raise exception 'sem Perfil para registrar a transição da Ficha' using errcode = '42501';
  end if;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.' || p_evento, p_ficha_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_transicao_da_ficha(uuid, text, text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.criar_ficha(p_id uuid, p_tipo text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_tipo not in ('abertura', 'alteracao', 'baixa', 'transferencia')
     or not public.pode_acao_da_ficha('criar_ficha_de_' || p_tipo) then
    raise exception 'sem permissão para criar Ficha de %', p_tipo using errcode = '42501';
  end if;
  insert into public.fichas (id, tipo, criada_por) values (p_id, p_tipo, auth.uid());
  perform public.registrar_transicao_da_ficha(p_id, 'criada');
end;
$$;

CREATE FUNCTION public.salvar_passo_da_ficha(p_ficha_id uuid, p_passo text, p_dados jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_estado text;
begin
  if not public.pode_acao_da_ficha('preencher_ficha')
     or (p_passo = 'valores' and not public.pode_acao_da_ficha('ver_valores_da_ficha')) then
    raise exception 'sem permissão para preencher a Ficha' using errcode = '42501';
  end if;
  select estado into v_estado from public.fichas where id = p_ficha_id for update;
  if not found then
    raise exception 'Ficha inexistente' using errcode = 'P0002';
  end if;
  if v_estado <> 'rascunho' then
    raise exception 'a Ficha não está em rascunho' using errcode = '55000';
  end if;
  insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
  values (p_ficha_id, p_passo, p_dados, auth.uid())
  on conflict (ficha_id, passo)
  do update set dados = excluded.dados, atualizado_em = now(), atualizado_por = excluded.atualizado_por;
  update public.fichas set atualizada_em = now() where id = p_ficha_id;
end;
$$;

CREATE FUNCTION public.enviar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_empresa jsonb;
begin
  if not public.pode_acao_da_ficha('preencher_ficha') then
    raise exception 'sem permissão para enviar a Ficha' using errcode = '42501';
  end if;
  select * into v_ficha from public.fichas where id = p_ficha_id for update;
  if not found then
    raise exception 'Ficha inexistente' using errcode = 'P0002';
  end if;
  if v_ficha.estado <> 'rascunho' then
    raise exception 'a Ficha não está em rascunho' using errcode = '55000';
  end if;
  if v_ficha.tipo = 'abertura' then
    select dados into v_empresa from public.ficha_passos where ficha_id = p_ficha_id and passo = 'empresa';
    if v_empresa is null
       or btrim(coalesce(v_empresa -> 'razaoSocial' ->> 0, '')) = ''
       or btrim(coalesce(v_empresa ->> 'data', '')) = ''
       or coalesce(v_empresa ->> 'regime', '') <> all (enum_range(null::public.regime)::text[]) then
      raise exception 'faltam o nome, a data e o Regime' using errcode = '23514';
    end if;
  end if;
  update public.fichas set estado = 'enviada', enviada_em = now(), atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'enviada');
end;
$$;

REVOKE ALL ON FUNCTION public.criar_ficha(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.salvar_passo_da_ficha(uuid, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.enviar_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_ficha(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.salvar_passo_da_ficha(uuid, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enviar_ficha(uuid) TO authenticated, service_role;

COMMIT;
