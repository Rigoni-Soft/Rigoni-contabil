BEGIN;


CREATE UNIQUE INDEX cliente_documentos_versao_unica ON public.cliente_documentos
    (cliente_id, categoria, coalesce(socio_ref, ''), coalesce(lower(rotulo), ''), versao);

CREATE FUNCTION public.pode_anexar_no_cliente(p_cliente_id uuid, p_categoria text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
    and p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj', 'alvara', 'e_bef',
                        'procuracoes', 'contrato_de_prestacao', 'receita_estadual',
                        'termo_de_deferimento', 'codigo_do_simples', 'ata_de_reuniao_de_diretoria',
                        'documento_de_mudanca_de_escritorio', 'rg_e_cpf', 'certidao_de_casamento',
                        'titulo_de_eleitor', 'comprovante_de_residencia', 'cnh', 'outros')
    and exists (select 1 from public.clientes c where c.id = p_cliente_id)
    and (public.meu_setor() = 'societario'
         or ((public.meu_papel()::text = 'admin' or public.meu_setor() = 'administrativo')
             and p_categoria in ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor',
                                 'comprovante_de_residencia', 'cnh', 'outros', 'contrato_social',
                                 'alteracoes_contratuais', 'cartao_cnpj',
                                 'documento_de_mudanca_de_escritorio')));
$$;
REVOKE ALL ON FUNCTION public.pode_anexar_no_cliente(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_anexar_no_cliente(uuid, text) TO authenticated, service_role;

CREATE FUNCTION public.pode_subir_no_cliente(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p_cliente_id is not null and public.pode_anexar_no_cliente(p_cliente_id, 'outros');
$$;
REVOKE ALL ON FUNCTION public.pode_subir_no_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_subir_no_cliente(uuid) TO authenticated, service_role;

CREATE FUNCTION public.documento_do_cliente_usa_caminho(p_caminho text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.cliente_documentos where caminho = p_caminho)
      or exists (select 1 from public.clientes where contrato_social_caminho = p_caminho)
      or exists (select 1 from public.cliente_alteracoes_contratuais where arquivo_caminho = p_caminho);
$$;
REVOKE ALL ON FUNCTION public.documento_do_cliente_usa_caminho(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.documento_do_cliente_usa_caminho(text) TO authenticated, service_role;

CREATE POLICY fichas_insert_no_cliente ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'fichas'
                AND name ~ '^[0-9a-f-]{36}/(alteracoes-contratuais/)?[0-9a-f-]{36}\.(pdf|doc|docx|jpg|png)$'
                AND public.pode_subir_no_cliente(public.ficha_do_caminho(name)));
CREATE POLICY fichas_delete_sem_registro_no_cliente ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'fichas' AND public.pode_subir_no_cliente(public.ficha_do_caminho(name))
           AND NOT public.documento_do_cliente_usa_caminho(name));

CREATE FUNCTION public.registrar_documento_do_cliente(
    p_id uuid, p_cliente_id uuid, p_categoria text, p_socio_ref text, p_rotulo text,
    p_caminho text, p_nome text, p_mime text, p_tamanho integer,
    p_numero integer DEFAULT NULL, p_data date DEFAULT NULL) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_versao integer;
  v_numero integer;
begin
  if not public.pode_anexar_no_cliente(p_cliente_id, p_categoria) then
    raise exception 'sem permissão para anexar este documento no Cliente' using errcode = '42501';
  end if;
  perform 1 from public.clientes where id = p_cliente_id for update;
  if p_categoria in ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor',
                     'comprovante_de_residencia', 'cnh') then
    if not exists (select 1 from public.cliente_socios
                    where cliente_id = p_cliente_id and id::text = p_socio_ref) then
      raise exception 'o sócio do documento não é do Cliente' using errcode = '23514';
    end if;
  elsif p_socio_ref is not null then
    raise exception 'só o documento de sócio leva o sócio' using errcode = '23514';
  end if;
  if public.ficha_do_caminho(p_caminho) is distinct from p_cliente_id
     or (p_categoria = 'alteracoes_contratuais')
        is distinct from (p_caminho ~ '^[0-9a-f-]{36}/alteracoes-contratuais/[^/]+$') then
    raise exception 'o caminho do arquivo não é do Cliente' using errcode = '23514';
  end if;  select coalesce(max(versao), 0) + 1 into v_versao
    from public.cliente_documentos
   where cliente_id = p_cliente_id and categoria = p_categoria
     and coalesce(socio_ref, '') = coalesce(p_socio_ref, '')
     and coalesce(lower(rotulo), '') = coalesce(lower(p_rotulo), '');
  insert into public.cliente_documentos
    (id, cliente_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por, enviado_em)
  values (p_id, p_cliente_id, p_categoria, p_socio_ref, p_rotulo, v_versao, p_caminho, p_nome,
          p_mime, p_tamanho, auth.uid(), now());

  if p_categoria = 'alteracoes_contratuais' then
    select coalesce(p_numero, coalesce(max(numero), 0) + 1) into v_numero
      from public.cliente_alteracoes_contratuais where cliente_id = p_cliente_id;
    insert into public.cliente_alteracoes_contratuais (id, cliente_id, numero, data, arquivo_caminho)
    values (gen_random_uuid(), p_cliente_id, v_numero,
            coalesce(p_data, (now() at time zone 'America/Sao_Paulo')::date), p_caminho);
  end if;
  return v_versao;
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_documento_do_cliente(
    uuid, uuid, text, text, text, text, text, text, integer, integer, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_documento_do_cliente(
    uuid, uuid, text, text, text, text, text, text, integer, integer, date)
    TO authenticated, service_role;

COMMIT;
