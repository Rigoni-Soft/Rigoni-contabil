BEGIN;

ALTER TABLE public.fichas ADD COLUMN verificada_em timestamptz;

CREATE FUNCTION public.verificar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
begin
  v_ficha := public.ficha_para_transicao(p_ficha_id);
  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário verifica' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.verificada_em is not null then
    raise exception 'a Ficha já foi verificada' using errcode = '55000';
  end if;
  update public.fichas set verificada_em = now(), atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'verificada');
end;
$$;
REVOKE ALL ON FUNCTION public.verificar_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verificar_ficha(uuid) TO authenticated, service_role;

CREATE FUNCTION public.fichas_exigir_verificacao() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.estado = 'concluida' and new.verificada_em is null then
    raise exception 'a Ficha não foi verificada' using errcode = '55000';
  end if;
  if new.estado not in ('confirmada', 'concluida') then
    new.verificada_em := null;
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.fichas_exigir_verificacao() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER fichas_exigir_verificacao BEFORE UPDATE OF estado ON public.fichas
    FOR EACH ROW WHEN (new.estado IS DISTINCT FROM old.estado)
    EXECUTE FUNCTION public.fichas_exigir_verificacao();

CREATE OR REPLACE FUNCTION public.salvar_passo_da_ficha(p_ficha_id uuid, p_passo text, p_dados jsonb)
    RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
begin
  perform public.exigir_escrita_na_ficha(v_ficha);
  if p_passo = 'valores' and not public.pode_acao_da_ficha('ver_valores_da_ficha') then
    raise exception 'sem permissão para preencher a Ficha' using errcode = '42501';
  end if;
  if v_ficha.estado = 'confirmada' then
    if not public.pode_acao_da_ficha('concluir_ficha') then
      raise exception 'a Ficha confirmada é do Societário' using errcode = '55000';
    end if;
    if v_ficha.verificada_em is null then
      raise exception 'a Ficha não foi verificada' using errcode = '55000';
    end if;
  else
    if not public.pode_acao_da_ficha(public.acao_de_preencher_a_ficha(v_ficha.tipo)) then
      raise exception 'sem permissão para preencher a Ficha' using errcode = '42501';
    end if;
    perform public.exigir_estado_da_ficha(
      v_ficha.estado,
      case when public.meu_papel()::text = 'admin'
           then array['rascunho', 'devolvida', 'em_complemento_do_adm', 'enviada', 'aguardando_confirmacao']
           else array['rascunho', 'devolvida', 'em_complemento_do_adm', 'enviada'] end);
  end if;
  insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
  values (p_ficha_id, p_passo, p_dados, auth.uid())
  on conflict (ficha_id, passo)
  do update set dados = excluded.dados, atualizado_em = now(), atualizado_por = excluded.atualizado_por;
  update public.fichas set atualizada_em = now() where id = p_ficha_id;
end;
$$;

CREATE FUNCTION public.ficha_providencias_exigir_verificacao() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not exists (
    select 1 from public.fichas
     where id = new.ficha_id and estado = 'confirmada' and verificada_em is not null) then
    raise exception 'a Ficha não aceita providências agora' using errcode = '55000';
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_providencias_exigir_verificacao() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ficha_providencias_exigir_verificacao BEFORE INSERT OR UPDATE ON public.ficha_providencias
    FOR EACH ROW EXECUTE FUNCTION public.ficha_providencias_exigir_verificacao();

ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada', 'formulario_devolvido', 'formulario_confirmado'));
ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_cliente_do_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_cliente_do_tipo_check CHECK (
    cliente_id IS NOT NULL
    OR tipo IN ('resumo_de_atribuicao', 'resumo_de_retirada',
                'formulario_devolvido', 'formulario_confirmado'));

CREATE FUNCTION public.notificar_formulario_confirmado() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.notificacoes (destinatario_id, tipo, ficha_id, mensagem)
  select p.id, 'formulario_confirmado', f.id,
         case f.tipo
           when 'abertura' then 'Abertura de empresa'
           when 'transferencia' then 'Transferência'
           when 'alteracao' then 'Alteração'
           else 'Baixa'
         end || coalesce(': ' || nullif(btrim(e.dados -> 'razaoSocial' ->> 0), ''), '')
    from public.fichas f
    left join public.ficha_passos e on e.ficha_id = f.id and e.passo = 'empresa'
   cross join public.perfis p
   where f.id = new.ficha_id
     and p.desativado_em is null and p.id is distinct from new.ator_id
     and p.setor = 'societario' and p.papel <> 'admin';
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_formulario_confirmado() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_formulario_confirmado() TO service_role;

CREATE TRIGGER ficha_linha_do_tempo_notificar_confirmacao AFTER INSERT ON public.ficha_linha_do_tempo
    FOR EACH ROW WHEN (new.evento = 'confirmada')
    EXECUTE FUNCTION public.notificar_formulario_confirmado();

COMMIT;
