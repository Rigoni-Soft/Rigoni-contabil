BEGIN;

CREATE TABLE public.ficha_pedidos_de_cancelamento (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ficha_id uuid NOT NULL,
    pedido_por uuid NOT NULL,
    justificativa text NOT NULL,
    pedido_em timestamp with time zone DEFAULT now() NOT NULL,
    decisao text DEFAULT 'pendente' NOT NULL,
    decidido_por uuid,
    decidido_em timestamp with time zone,
    motivo_da_decisao text,
    CONSTRAINT ficha_pedidos_de_cancelamento_pkey PRIMARY KEY (id),
    CONSTRAINT ficha_pedidos_de_cancelamento_ficha_fkey FOREIGN KEY (ficha_id)
        REFERENCES public.fichas(id) ON DELETE CASCADE,
    CONSTRAINT ficha_pedidos_de_cancelamento_decisao_check CHECK (
        decisao IN ('pendente', 'anuido', 'negado')),
    CONSTRAINT ficha_pedidos_de_cancelamento_justificativa_check CHECK (
        btrim(justificativa) <> '' AND char_length(justificativa) <= 1000),
    CONSTRAINT ficha_pedidos_de_cancelamento_motivo_check CHECK (char_length(motivo_da_decisao) <= 1000),
    CONSTRAINT ficha_pedidos_de_cancelamento_decidido_check CHECK (
        (decisao = 'pendente') = (decidido_por IS NULL AND decidido_em IS NULL))
);
CREATE UNIQUE INDEX ficha_pedidos_de_cancelamento_um_pendente
    ON public.ficha_pedidos_de_cancelamento (ficha_id) WHERE decisao = 'pendente';
ALTER TABLE public.ficha_pedidos_de_cancelamento ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_pedidos_de_cancelamento FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ficha_pedidos_de_cancelamento TO authenticated;
GRANT ALL ON TABLE public.ficha_pedidos_de_cancelamento TO service_role;
CREATE POLICY ficha_pedidos_de_cancelamento_select ON public.ficha_pedidos_de_cancelamento
    FOR SELECT TO authenticated USING (public.pode_acao_da_ficha('ver_ficha'));

CREATE FUNCTION public.ficha_passou_do_ponto_sem_volta_interno(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case f.tipo
    when 'abertura' then exists (
      select 1 from public.ficha_passos p
       where p.ficha_id = f.id and p.passo = 'empresa' and btrim(coalesce(p.dados ->> 'cnpj', '')) <> '')
    when 'transferencia' then exists (
      select 1
        from jsonb_array_elements(coalesce(f.catalogo_de_providencias, '[]'::jsonb)) m
        join public.ficha_providencias r on r.ficha_id = f.id and r.chave = m ->> 'chave'
       where (m ->> 'obrigatoria')::boolean and r.estado <> 'a_fazer')
    else false end
    from public.fichas f where f.id = p_ficha_id;
$$;
REVOKE ALL ON FUNCTION public.ficha_passou_do_ponto_sem_volta_interno(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.ficha_passou_do_ponto_sem_volta(p_ficha_id uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if auth.uid() is not null and not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'sem permissão sobre a Ficha' using errcode = '42501';
  end if;
  return coalesce(public.ficha_passou_do_ponto_sem_volta_interno(p_ficha_id), false);
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_passou_do_ponto_sem_volta(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ficha_passou_do_ponto_sem_volta(uuid) TO authenticated, service_role;

CREATE FUNCTION public.cancelar_ficha(p_ficha_id uuid, p_motivo text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_delegado boolean := coalesce(v_ficha.delegado_id = auth.uid(), false);
begin
  if not (public.pode_acao_da_ficha('cancelar_ficha')
          or public.pode_acao_da_ficha('confirmar_ficha', v_delegado)) then
    raise exception 'sem permissão para cancelar a Ficha' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(
    v_ficha.estado,
    array['rascunho', 'enviada', 'em_complemento_do_adm', 'aguardando_confirmacao', 'devolvida']);
  if v_motivo = '' or length(v_motivo) > 1000 then
    raise exception 'informe o motivo' using errcode = '23514';
  end if;
  update public.fichas
     set estado = 'cancelada', cancelada_em = now(), delegado_id = null, atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'cancelada', v_motivo);
end;
$$;
REVOKE ALL ON FUNCTION public.cancelar_ficha(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancelar_ficha(uuid, text) TO authenticated, service_role;

CREATE FUNCTION public.pedir_cancelamento_da_ficha(p_ficha_id uuid, p_justificativa text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_justificativa text := btrim(coalesce(p_justificativa, ''));
begin
  if not public.pode_acao_da_ficha('pedir_cancelamento_da_ficha') then
    raise exception 'sem permissão para pedir o cancelamento' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_justificativa = '' or length(v_justificativa) > 1000 then
    raise exception 'informe o motivo' using errcode = '23514';
  end if;
  if public.ficha_passou_do_ponto_sem_volta_interno(p_ficha_id) then
    raise exception 'a Ficha passou do ponto sem volta' using errcode = '55000';
  end if;
  if exists (select 1 from public.ficha_pedidos_de_cancelamento
              where ficha_id = p_ficha_id and decisao = 'pendente') then
    raise exception 'a Ficha já tem pedido de cancelamento' using errcode = '55000';
  end if;
  begin
    insert into public.ficha_pedidos_de_cancelamento (ficha_id, pedido_por, justificativa)
    values (p_ficha_id, auth.uid(), v_justificativa);
  exception when unique_violation then
    raise exception 'a Ficha já tem pedido de cancelamento' using errcode = '55000';
  end;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'cancelamento_pedido', v_justificativa);
end;
$$;
REVOKE ALL ON FUNCTION public.pedir_cancelamento_da_ficha(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pedir_cancelamento_da_ficha(uuid, text) TO authenticated, service_role;

CREATE FUNCTION public.decidir_cancelamento_da_ficha(p_ficha_id uuid, p_anuir boolean, p_motivo text)
    RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_pedido public.ficha_pedidos_de_cancelamento;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if not public.pode_acao_da_ficha('anuir_cancelamento_da_ficha') then
    raise exception 'só o Líder do Societário decide o cancelamento' using errcode = '42501';
  end if;
  select * into v_pedido from public.ficha_pedidos_de_cancelamento
   where ficha_id = p_ficha_id and decisao = 'pendente' for update;
  if not found then
    raise exception 'a Ficha não tem pedido de cancelamento' using errcode = '55000';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if length(coalesce(v_motivo, '')) > 1000 or (not p_anuir and v_motivo is null) then
    raise exception 'informe o motivo' using errcode = '23514';
  end if;
  if p_anuir and public.ficha_passou_do_ponto_sem_volta_interno(p_ficha_id) then
    raise exception 'a Ficha passou do ponto sem volta' using errcode = '55000';
  end if;

  update public.ficha_pedidos_de_cancelamento
     set decisao = case when p_anuir then 'anuido' else 'negado' end,
         decidido_por = auth.uid(), decidido_em = now(), motivo_da_decisao = v_motivo
   where id = v_pedido.id;
  perform public.registrar_transicao_da_ficha(
    p_ficha_id, case when p_anuir then 'cancelamento_anuido' else 'cancelamento_negado' end,
    v_motivo, v_pedido.pedido_por);
  if p_anuir then
    update public.fichas
       set estado = 'cancelada', cancelada_em = now(), delegado_id = null, atualizada_em = now()
     where id = p_ficha_id;
    perform public.registrar_transicao_da_ficha(p_ficha_id, 'cancelada', v_pedido.justificativa);
  end if;
end;
$$;
REVOKE ALL ON FUNCTION public.decidir_cancelamento_da_ficha(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decidir_cancelamento_da_ficha(uuid, boolean, text)
    TO authenticated, service_role;

CREATE FUNCTION public.fichas_exigir_pedido_de_cancelamento_decidido() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if exists (select 1 from public.ficha_pedidos_de_cancelamento
              where ficha_id = new.id and decisao = 'pendente') then
    raise exception 'a Ficha tem pedido de cancelamento por decidir' using errcode = '55000';
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.fichas_exigir_pedido_de_cancelamento_decidido()
    FROM PUBLIC, anon, authenticated;
CREATE TRIGGER fichas_exigir_pedido_de_cancelamento_decidido BEFORE UPDATE OF estado ON public.fichas
    FOR EACH ROW WHEN (new.estado = 'concluida' AND old.estado IS DISTINCT FROM 'concluida')
    EXECUTE FUNCTION public.fichas_exigir_pedido_de_cancelamento_decidido();

CREATE FUNCTION public.fichas_encerrar_pedido_de_cancelamento_pendente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_motivo constant text := 'A Ficha saiu de confirmada antes da decisão';
  v_pedido_por uuid;
begin
  update public.ficha_pedidos_de_cancelamento
     set decisao = 'negado', decidido_por = auth.uid(), decidido_em = now(),
         motivo_da_decisao = v_motivo
   where ficha_id = new.id and decisao = 'pendente'
  returning pedido_por into v_pedido_por;
  if found and exists (select 1 from public.perfis where id = auth.uid()) then
    perform public.registrar_transicao_da_ficha(new.id, 'cancelamento_negado', v_motivo, v_pedido_por);
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.fichas_encerrar_pedido_de_cancelamento_pendente()
    FROM PUBLIC, anon, authenticated;
CREATE TRIGGER fichas_encerrar_pedido_de_cancelamento_pendente AFTER UPDATE OF estado ON public.fichas
    FOR EACH ROW WHEN (old.estado = 'confirmada' AND new.estado NOT IN ('confirmada', 'concluida'))
    EXECUTE FUNCTION public.fichas_encerrar_pedido_de_cancelamento_pendente();

CREATE TABLE public.fichas_arquivos_a_apagar (
    ficha_id uuid NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fichas_arquivos_a_apagar_pkey PRIMARY KEY (ficha_id)
);
ALTER TABLE public.fichas_arquivos_a_apagar ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.fichas_arquivos_a_apagar FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.fichas_arquivos_a_apagar TO service_role;

CREATE FUNCTION public.fichas_canceladas_para_expurgo(p_limite integer DEFAULT 100)
    RETURNS TABLE(ficha_id uuid)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select f.id
    from public.fichas f
   where f.estado = 'cancelada' and f.cancelada_em <= now() - interval '90 days'
   order by f.cancelada_em
   limit greatest(p_limite, 1);
$$;
REVOKE ALL ON FUNCTION public.fichas_canceladas_para_expurgo(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fichas_canceladas_para_expurgo(integer) TO service_role;

CREATE FUNCTION public.expurgar_ficha_cancelada(p_ficha_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_quem uuid;
begin
  perform 1 from public.fichas
   where id = p_ficha_id and estado = 'cancelada' and cancelada_em <= now() - interval '90 days'
     for update;
  if not found then
    return false;
  end if;
  select coalesce(
           (select l.ator_id from public.ficha_linha_do_tempo l
             where l.ficha_id = p_ficha_id and l.evento = 'cancelada' and l.ator_id is not null
             order by l.criado_em desc limit 1),
           f.criada_por)
    into v_quem
    from public.fichas f where f.id = p_ficha_id;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  select gen_random_uuid(), p.id, p.setor, 'ficha.expurgada', p_ficha_id::text, 'sucesso'
    from public.perfis p
   where p.id = v_quem or (p.papel = 'admin' and p.desativado_em is null)
   order by coalesce(p.id = v_quem, false) desc, p.created_at
   limit 1;
  if not found then
    raise exception 'sem perfil para assinar a auditoria do expurgo' using errcode = '55000';
  end if;
  insert into public.fichas_arquivos_a_apagar (ficha_id) values (p_ficha_id)
    on conflict (ficha_id) do nothing;
  delete from public.fichas where id = p_ficha_id;
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.expurgar_ficha_cancelada(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expurgar_ficha_cancelada(uuid) TO service_role;

CREATE FUNCTION public.fichas_com_arquivos_a_apagar(p_limite integer DEFAULT 100)
    RETURNS TABLE(ficha_id uuid)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select a.ficha_id from public.fichas_arquivos_a_apagar a
   order by a.criado_em
   limit greatest(p_limite, 1);
$$;
REVOKE ALL ON FUNCTION public.fichas_com_arquivos_a_apagar(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fichas_com_arquivos_a_apagar(integer) TO service_role;

CREATE FUNCTION public.concluir_arquivos_da_ficha_apagados(p_ficha_id uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  delete from public.fichas_arquivos_a_apagar where ficha_id = p_ficha_id;
$$;
REVOKE ALL ON FUNCTION public.concluir_arquivos_da_ficha_apagados(uuid)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.concluir_arquivos_da_ficha_apagados(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.contagens_do_dashboard_do_societario() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not (public.pode_acao_da_ficha('ver_ficha')
          and (public.meu_papel() = 'admin' or public.meu_setor() = 'societario')) then
    raise exception 'sem permissão para ler o dashboard' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'fichasParaConcluir', (select count(*) from public.fichas where estado = 'confirmada'),
    'providenciasVencidas', (select count(*) from public.providencias_em_aberto_base() b
                              where b.prazo < v_hoje),
    'vencemEm7Dias', (select count(*) from public.providencias_em_aberto_base() b
                       where b.prazo >= v_hoje and b.prazo <= v_hoje + 7),
    'pedidosDeCancelamentoAAnuir', (
      select count(*) from public.ficha_pedidos_de_cancelamento p
        join public.fichas f on f.id = p.ficha_id
       where p.decisao = 'pendente' and f.estado = 'confirmada'));
end;
$$;

COMMIT;
