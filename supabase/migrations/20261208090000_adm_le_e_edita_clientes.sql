BEGIN;

CREATE OR REPLACE FUNCTION public.pode_ver_cliente(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.acesso_liberado() and case
    when public.meu_papel() is null then false
    when public.meu_papel() = 'funcionario'
         and not public.setor_e_recepcao(public.meu_setor())
         and not public.sou_do_adm()
      then public.sou_responsavel_do_cliente(p_cliente_id)
    else true
  end;
$$;

CREATE OR REPLACE FUNCTION public.pode_editar_cadastro_operacional(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.sou_do_adm() or (public.acesso_liberado() and coalesce(case public.meu_papel()
    when 'admin' then true
    when 'lider_setor' then public.meu_setor() = 'simples_nacional'
    when 'funcionario' then
      public.meu_setor() = 'simples_nacional' and public.sou_responsavel_do_cliente(p_cliente_id)
    else false
  end, false));
$$;

CREATE OR REPLACE FUNCTION public.pode_gerir_parcelamento(p_cliente_id uuid, p_setor text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.sou_do_adm() or (public.acesso_liberado() and coalesce(case public.meu_papel()
    when 'admin' then true
    when 'lider_setor' then public.meu_setor() = p_setor
    when 'funcionario' then
      public.meu_setor() = p_setor and public.sou_responsavel_do_cliente_no_setor(p_cliente_id, p_setor)
    else false
  end, false));
$$;

CREATE OR REPLACE FUNCTION public.pode_gerir_contato(p_cliente_id uuid, p_dono text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.acesso_liberado() and case
    when public.meu_papel() = 'admin' or public.sou_do_adm() then true
    when p_dono is null then false
    else public.pode_gerir_parcelamento(p_cliente_id, p_dono)
  end;
$$;

CREATE OR REPLACE FUNCTION public.pode_ver_documentos_contratuais(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p_cliente_id is not null
    and public.pode_ver_cliente(p_cliente_id)
    and (public.meu_papel() = 'admin'
         or public.sou_do_adm()
         or public.meu_setor() in ('simples_nacional', 'rh'));
$$;

CREATE POLICY cliente_alteracoes_select_adm ON public.cliente_alteracoes_contratuais
    FOR SELECT TO authenticated USING (public.sou_do_adm());
CREATE POLICY cliente_alteracoes_insert_adm ON public.cliente_alteracoes_contratuais
    FOR INSERT TO authenticated WITH CHECK (public.sou_do_adm());

CREATE FUNCTION public.proteger_caminho_da_alteracao_contratual() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.arquivo_caminho !~ ('^' || new.cliente_id::text || '/alteracoes-contratuais/[^/]+$') then
    raise exception 'O arquivo da alteração contratual não pertence a este Cliente.' using errcode = '23514';
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.proteger_caminho_da_alteracao_contratual() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER cliente_alteracoes_proteger_caminho
    BEFORE INSERT OR UPDATE OF cliente_id, arquivo_caminho ON public.cliente_alteracoes_contratuais
    FOR EACH ROW EXECUTE FUNCTION public.proteger_caminho_da_alteracao_contratual();

CREATE POLICY documentos_clientes_insert_alteracao_adm ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'documentos-clientes'
                AND split_part(name, '/', 2) = 'alteracoes-contratuais'
                AND public.sou_do_adm());
CREATE POLICY documentos_clientes_delete_alteracao_orfa_adm ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'documentos-clientes'
           AND split_part(name, '/', 2) = 'alteracoes-contratuais'
           AND public.sou_do_adm()
           AND NOT EXISTS (SELECT 1 FROM public.cliente_alteracoes_contratuais a
                            WHERE a.arquivo_caminho = objects.name));

ALTER POLICY cliente_observacoes_setor_select ON public.cliente_observacoes_setor
    USING (public.meu_papel() = 'admin'
           OR public.sou_do_adm()
           OR (public.pode_ver_cliente(cliente_id) AND public.meu_setor() = setor));

ALTER POLICY cliente_responsaveis_select ON public.cliente_responsaveis
    USING (public.acesso_liberado() AND (
           public.meu_papel() = 'admin'
           OR public.sou_do_adm()
           OR (public.meu_papel() = 'lider_setor' AND public.meu_setor() = setor)
           OR responsavel_id = auth.uid()
           OR (setor = 'simples_nacional' AND public.pode_ver_cliente(cliente_id))));

ALTER POLICY cliente_responsaveis_insert ON public.cliente_responsaveis
    WITH CHECK (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
                AND public.meu_setor() = setor AND NOT public.sou_do_adm());
ALTER POLICY cliente_responsaveis_update ON public.cliente_responsaveis
    USING (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
           AND public.meu_setor() = setor AND NOT public.sou_do_adm())
    WITH CHECK (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
                AND public.meu_setor() = setor AND NOT public.sou_do_adm());
ALTER POLICY cliente_responsaveis_delete ON public.cliente_responsaveis
    USING (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
           AND public.meu_setor() = setor AND NOT public.sou_do_adm());

ALTER POLICY destinos_de_envio_select ON public.destinos_de_envio
    USING (public.meu_papel() = 'admin'
           OR public.sou_do_adm()
           OR (public.pode_ver_cliente(cliente_id) AND public.meu_setor() = setor));
ALTER POLICY destinos_de_envio_insert ON public.destinos_de_envio
    WITH CHECK (public.pode_gerir_parcelamento(cliente_id, setor) AND NOT public.sou_do_adm());
ALTER POLICY destinos_de_envio_update ON public.destinos_de_envio
    USING (public.pode_gerir_parcelamento(cliente_id, setor) AND NOT public.sou_do_adm())
    WITH CHECK (public.pode_gerir_parcelamento(cliente_id, setor) AND NOT public.sou_do_adm());
ALTER POLICY destinos_de_envio_delete ON public.destinos_de_envio
    USING (public.pode_gerir_parcelamento(cliente_id, setor) AND NOT public.sou_do_adm());

DO $$
declare
  v_oid oid := 'public.definir_tipos_de_envio_do_contato(uuid, uuid, text[], public.forma_envio)'::regprocedure;
  v_def text := pg_get_functiondef(v_oid);
  v_de text := 'if v_setor is null or public.meu_papel() = ''admin'' then';
begin
  if position(v_de in v_def) = 0 then
    raise exception 'Trecho não encontrado em definir_tipos_de_envio_do_contato';
  end if;
  execute replace(v_def, v_de,
    'if v_setor is null or public.meu_papel() = ''admin'' or public.sou_do_adm() then');
end $$;

COMMIT;
