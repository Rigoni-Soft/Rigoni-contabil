BEGIN;

ALTER TABLE public.fichas
    ADD COLUMN preenchida_por uuid[] DEFAULT '{}' NOT NULL,
    ADD COLUMN delegado_id uuid;

UPDATE public.fichas f
   SET preenchida_por = array(
         select distinct quem
           from (select f.criada_por as quem
                 union all select p.atualizado_por from public.ficha_passos p where p.ficha_id = f.id
                 union all select d.enviado_por from public.ficha_documentos d where d.ficha_id = f.id) autores);

ALTER TABLE public.ficha_linha_do_tempo ADD COLUMN envolvido_nome text;
ALTER TABLE public.registros_auditoria ADD COLUMN envolvido uuid;

CREATE FUNCTION public.marcar_autor_da_ficha() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha uuid;
  v_autor uuid;
begin
  if tg_table_name = 'fichas' then
    new.preenchida_por := array[new.criada_por];
    return new;
  end if;
  v_ficha := new.ficha_id;
  v_autor := coalesce(to_jsonb(new) ->> 'atualizado_por', to_jsonb(new) ->> 'enviado_por')::uuid;
  update public.fichas
     set preenchida_por = preenchida_por || v_autor
   where id = v_ficha and not v_autor = any (preenchida_por);
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.marcar_autor_da_ficha() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER fichas_marcar_autor BEFORE INSERT ON public.fichas
    FOR EACH ROW EXECUTE FUNCTION public.marcar_autor_da_ficha();
CREATE TRIGGER ficha_passos_marcar_autor AFTER INSERT OR UPDATE ON public.ficha_passos
    FOR EACH ROW EXECUTE FUNCTION public.marcar_autor_da_ficha();
CREATE TRIGGER ficha_documentos_marcar_autor AFTER INSERT ON public.ficha_documentos
    FOR EACH ROW EXECUTE FUNCTION public.marcar_autor_da_ficha();

DROP FUNCTION public.registrar_transicao_da_ficha(uuid, text, text);
CREATE FUNCTION public.registrar_transicao_da_ficha(
    p_ficha_id uuid, p_evento text, p_motivo text DEFAULT NULL, p_envolvido uuid DEFAULT NULL)
    RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_linhas integer;
begin
  insert into public.ficha_linha_do_tempo (ficha_id, evento, ator_id, ator_nome, motivo, envolvido_nome)
  select p_ficha_id, p_evento, auth.uid(), perfis.nome, p_motivo,
         (select outro.nome from public.perfis outro where outro.id = p_envolvido)
    from public.perfis where perfis.id = auth.uid();
  get diagnostics v_linhas = row_count;
  if v_linhas = 0 then
    raise exception 'sem Perfil para registrar a transição da Ficha' using errcode = '42501';
  end if;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, envolvido)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.' || p_evento, p_ficha_id::text,
          'sucesso', p_envolvido);
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_transicao_da_ficha(uuid, text, text, uuid)
    FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.ficha_para_transicao(p_ficha_id uuid) RETURNS public.fichas
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
begin
  if not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'sem permissão sobre a Ficha' using errcode = '42501';
  end if;
  select * into v_ficha from public.fichas where id = p_ficha_id for update;
  if not found then
    raise exception 'Ficha inexistente' using errcode = 'P0002';
  end if;
  return v_ficha;
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_para_transicao(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.exigir_estado_da_ficha(p_estado text, p_permitidos text[]) RETURNS void
    LANGUAGE plpgsql IMMUTABLE
    AS $$
begin
  if not p_estado = any (p_permitidos) then
    raise exception 'o estado da Ficha não permite esta ação' using errcode = '55000';
  end if;
end;
$$;
REVOKE ALL ON FUNCTION public.exigir_estado_da_ficha(text, text[]) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.acao_de_preencher_a_ficha(p_tipo text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
  select case when p_tipo in ('abertura', 'transferencia') then 'completar_ficha'
              else 'preencher_ficha' end;
$$;
REVOKE ALL ON FUNCTION public.acao_de_preencher_a_ficha(text) FROM PUBLIC, anon, authenticated;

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

CREATE FUNCTION public.faltam_os_minimos_da_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select f.tipo = 'abertura' and not exists (
           select 1 from public.ficha_passos p
            where p.ficha_id = f.id and p.passo = 'empresa'
              and btrim(coalesce(p.dados -> 'razaoSocial' ->> 0, '')) <> ''
              and btrim(coalesce(p.dados ->> 'data', '')) <> ''
              and coalesce(p.dados ->> 'regime', '') = any (enum_range(null::public.regime)::text[]))
    from public.fichas f where f.id = p_ficha_id;
$$;
REVOKE ALL ON FUNCTION public.faltam_os_minimos_da_ficha(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.enviar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_do_admin boolean := public.meu_papel()::text = 'admin';
begin
  if not public.pode_acao_da_ficha(public.acao_de_preencher_a_ficha(v_ficha.tipo)) then
    raise exception 'sem permissão para enviar a Ficha' using errcode = '42501';
  end if;
  perform public.exigir_escrita_na_ficha(v_ficha);
  perform public.exigir_estado_da_ficha(
    v_ficha.estado,
    case when v_do_admin then array['rascunho', 'devolvida', 'enviada']
         else array['rascunho', 'devolvida', 'em_complemento_do_adm', 'enviada'] end);
  if public.faltam_os_minimos_da_ficha(p_ficha_id) then
    raise exception 'faltam o nome, a data e o Regime' using errcode = '23514';
  end if;
  update public.fichas
     set estado = case when v_do_admin then 'em_complemento_do_adm' else 'aguardando_confirmacao' end,
         enviada_em = now(), atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(
    p_ficha_id, case when v_do_admin then 'enviada_ao_adm' else 'enviada' end);
end;
$$;

CREATE FUNCTION public.faltam_os_obrigatorios_da_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select f.tipo in ('abertura', 'transferencia') and (
           public.faltam_os_minimos_da_ficha(f.id)
           or not exists (
                select 1 from public.ficha_passos p
                 where p.ficha_id = f.id and p.passo = 'atividade'
                   and jsonb_path_exists(p.dados, '$.atividades[*] ? (@.principal == true)'))
           or not exists (
                select 1 from public.ficha_passos p
                 where p.ficha_id = f.id and p.passo = 'socios'
                   and jsonb_path_exists(p.dados, '$.socios[*]')))
    from public.fichas f where f.id = p_ficha_id;
$$;
REVOKE ALL ON FUNCTION public.faltam_os_obrigatorios_da_ficha(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.remover_documento_da_ficha(p_id uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_documento public.ficha_documentos;
begin
  select * into v_documento from public.ficha_documentos where id = p_id for update;
  if not found or not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'Documento inexistente' using errcode = 'P0002';
  end if;
  update public.fichas set atualizada_em = now() where id = v_documento.ficha_id;
  if not public.pode_anexar_na_ficha(v_documento.ficha_id, v_documento.categoria) then
    raise exception 'sem permissão para remover este documento da Ficha' using errcode = '42501';
  end if;
  if exists (select 1 from public.fichas f
              where f.id = v_documento.ficha_id and f.estado in ('confirmada', 'concluida'))
     or exists (select 1 from public.ficha_linha_do_tempo l
                 where l.ficha_id = v_documento.ficha_id and l.evento = 'confirmada') then
    raise exception 'depois da confirmação o documento só ganha nova versão' using errcode = '55000';
  end if;
  delete from public.ficha_documentos where id = p_id;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.documento_removido',
          v_documento.ficha_id::text, 'sucesso');
  return v_documento.caminho;
end;
$$;

CREATE FUNCTION public.confirmar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_do_admin boolean := public.meu_papel()::text = 'admin';
  v_delegado boolean := coalesce(v_ficha.delegado_id = auth.uid(), false);
begin
  if not public.pode_acao_da_ficha('confirmar_ficha', v_delegado) then
    raise exception 'só o Admin ou o delegado confirma' using errcode = '42501';
  end if;
  if not v_do_admin and auth.uid() = any (v_ficha.preenchida_por) then
    raise exception 'quem preencheu a Ficha não a confirma' using errcode = '42501';
  end if;
  if public.ficha_com_o_link_ativo(v_ficha.id, v_ficha.estado) then
    raise exception 'a Ficha está com o prospect' using errcode = '55000';
  end if;
  if not (v_ficha.estado = 'rascunho' and v_do_admin and v_ficha.criada_por = auth.uid()) then
    perform public.exigir_estado_da_ficha(v_ficha.estado, array['enviada', 'aguardando_confirmacao']);
  end if;
  if public.faltam_os_obrigatorios_da_ficha(p_ficha_id) then
    raise exception 'faltam campos obrigatórios' using errcode = '23514';
  end if;
  update public.fichas set estado = 'confirmada', atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(
    p_ficha_id, 'confirmada', null,
    case when v_delegado and not v_do_admin then (
      select l.ator_id from public.ficha_linha_do_tempo l
       where l.ficha_id = p_ficha_id and l.evento = 'delegada'
       order by l.criado_em desc limit 1) end);
end;
$$;

CREATE FUNCTION public.devolver_ficha(p_ficha_id uuid, p_motivo text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_delegado boolean := coalesce(v_ficha.delegado_id = auth.uid(), false);
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not (case when v_ficha.estado = 'confirmada' then public.pode_acao_da_ficha('concluir_ficha')
               else public.pode_acao_da_ficha('confirmar_ficha', v_delegado) end) then
    raise exception 'sem permissão para devolver a Ficha' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(
    v_ficha.estado, array['enviada', 'aguardando_confirmacao', 'confirmada']);
  if v_motivo = '' or length(v_motivo) > 1000 then
    raise exception 'informe o motivo' using errcode = '23514';
  end if;
  update public.fichas set estado = 'devolvida', delegado_id = null, atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'devolvida', v_motivo);
end;
$$;

CREATE FUNCTION public.lideres_para_delegacao(p_ficha_id uuid)
    RETURNS TABLE(id uuid, nome text, setor text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p.id, p.nome, p.setor
    from public.fichas f
    join public.perfis p
      on p.papel::text = 'lider_setor' and p.setor in ('administrativo', 'societario')
     and p.desativado_em is null and p.banido_em is null and p.senha_trocada_em is not null
     and not p.id = any (f.preenchida_por)
   where f.id = p_ficha_id and public.pode_acao_da_ficha('delegar_ficha')
   order by p.nome;
$$;

CREATE FUNCTION public.delegar_ficha(p_ficha_id uuid, p_lider_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
begin
  if not public.pode_acao_da_ficha('delegar_ficha') then
    raise exception 'só o Admin delega' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['enviada', 'aguardando_confirmacao']);
  if not exists (select 1 from public.lideres_para_delegacao(p_ficha_id) l where l.id = p_lider_id) then
    raise exception 'delegado inválido' using errcode = '23514';
  end if;
  update public.fichas set delegado_id = p_lider_id, atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'delegada', null, p_lider_id);
end;
$$;

CREATE FUNCTION public.revogar_delegacao_da_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
begin
  if not public.pode_acao_da_ficha('delegar_ficha') then
    raise exception 'só o Admin revoga a delegação' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['enviada', 'aguardando_confirmacao']);
  if v_ficha.delegado_id is null then
    raise exception 'a Ficha não tem delegação' using errcode = '55000';
  end if;
  update public.fichas set delegado_id = null, atualizada_em = now() where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(
    p_ficha_id, 'delegacao_revogada', null, v_ficha.delegado_id);
end;
$$;

REVOKE ALL ON FUNCTION public.confirmar_ficha(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.devolver_ficha(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.lideres_para_delegacao(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delegar_ficha(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revogar_delegacao_da_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirmar_ficha(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.devolver_ficha(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.lideres_para_delegacao(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delegar_ficha(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revogar_delegacao_da_ficha(uuid) TO authenticated, service_role;

COMMIT;
