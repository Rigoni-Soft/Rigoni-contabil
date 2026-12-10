BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('fichas', 'fichas', false, 10485760,
        '{application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png}')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE public.ficha_documentos (
    id uuid NOT NULL,
    ficha_id uuid NOT NULL,
    categoria text NOT NULL,
    socio_ref text,
    rotulo text,
    versao integer NOT NULL,
    caminho text NOT NULL,
    nome_do_arquivo text NOT NULL,
    tipo_mime text NOT NULL,
    tamanho_em_bytes integer NOT NULL,
    enviado_por uuid NOT NULL,
    enviado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_documentos_pkey PRIMARY KEY (id),
    CONSTRAINT ficha_documentos_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE,
    CONSTRAINT ficha_documentos_caminho_unico UNIQUE (caminho),
    CONSTRAINT ficha_documentos_categoria_check CHECK (categoria IN (
        'contrato_social', 'alteracoes_contratuais', 'cartao_cnpj', 'alvara', 'e_bef', 'procuracoes',
        'contrato_de_prestacao', 'receita_estadual', 'termo_de_deferimento', 'codigo_do_simples',
        'ata_de_reuniao_de_diretoria', 'documento_de_mudanca_de_escritorio',
        'rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor', 'comprovante_de_residencia', 'cnh',
        'outros')),
    CONSTRAINT ficha_documentos_socio_check CHECK (
        (categoria IN ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor', 'comprovante_de_residencia', 'cnh'))
        = (socio_ref IS NOT NULL AND btrim(socio_ref) <> '' AND length(socio_ref) <= 64)),
    CONSTRAINT ficha_documentos_rotulo_check CHECK (
        (categoria = 'outros') = (rotulo IS NOT NULL AND btrim(rotulo) <> '' AND length(rotulo) <= 80)),
    CONSTRAINT ficha_documentos_tamanho_check CHECK (tamanho_em_bytes BETWEEN 1 AND 10485760),
    CONSTRAINT ficha_documentos_mime_check CHECK (tipo_mime IN (
        'application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg', 'image/png')),
    CONSTRAINT ficha_documentos_versao_check CHECK (versao >= 1)
);
CREATE UNIQUE INDEX ficha_documentos_versao_unica ON public.ficha_documentos
    (ficha_id, categoria, coalesce(socio_ref, ''), coalesce(lower(rotulo), ''), versao);
CREATE INDEX ficha_documentos_ficha_idx ON public.ficha_documentos (ficha_id, enviado_em);

ALTER TABLE public.ficha_documentos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_documentos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ficha_documentos TO authenticated;
GRANT ALL ON TABLE public.ficha_documentos TO service_role;
CREATE POLICY ficha_documentos_select ON public.ficha_documentos FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha'));

CREATE FUNCTION public.pode_anexar_na_ficha(p_ficha_id uuid, p_categoria text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
    and exists (
      select 1 from public.fichas f
       where f.id = p_ficha_id
         and f.estado <> 'cancelada'
         and (public.meu_setor() = 'societario'
              or ((public.meu_papel()::text = 'admin' or public.meu_setor() = 'administrativo')
                  and (p_categoria in ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor',
                                       'comprovante_de_residencia', 'cnh', 'outros')
                       or (p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj',
                                           'documento_de_mudanca_de_escritorio')
                           and f.tipo <> 'abertura')))));
$$;
REVOKE ALL ON FUNCTION public.pode_anexar_na_ficha(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_anexar_na_ficha(uuid, text) TO authenticated, service_role;

CREATE FUNCTION public.ficha_do_caminho(p_caminho text) RETURNS uuid
    LANGUAGE sql IMMUTABLE
    AS $$
  select case when p_caminho ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
              then split_part(p_caminho, '/', 1)::uuid end;
$$;
REVOKE ALL ON FUNCTION public.ficha_do_caminho(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ficha_do_caminho(text) TO authenticated, service_role;

CREATE FUNCTION public.pode_subir_na_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p_ficha_id is not null
    and public.pode_anexar_na_ficha(p_ficha_id, 'outros');
$$;
REVOKE ALL ON FUNCTION public.pode_subir_na_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_subir_na_ficha(uuid) TO authenticated, service_role;

CREATE FUNCTION public.documento_da_ficha_usa_caminho(p_caminho text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.ficha_documentos where caminho = p_caminho);
$$;
REVOKE ALL ON FUNCTION public.documento_da_ficha_usa_caminho(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.documento_da_ficha_usa_caminho(text) TO authenticated, service_role;

CREATE POLICY fichas_insert ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'fichas'
                AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|doc|docx|jpg|png)$'
                AND public.pode_subir_na_ficha(public.ficha_do_caminho(name)));
CREATE POLICY fichas_select ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'fichas' AND public.pode_acao_da_ficha('ver_ficha')
           AND public.ficha_do_caminho(name) IS NOT NULL);
CREATE POLICY fichas_delete_sem_registro ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'fichas' AND public.pode_subir_na_ficha(public.ficha_do_caminho(name))
           AND NOT public.documento_da_ficha_usa_caminho(name));

CREATE FUNCTION public.registrar_documento_da_ficha(
    p_id uuid, p_ficha_id uuid, p_categoria text, p_socio_ref text, p_rotulo text,
    p_caminho text, p_nome text, p_mime text, p_tamanho integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_total bigint;
  v_versao integer;
begin
  if not public.pode_anexar_na_ficha(p_ficha_id, p_categoria) then
    raise exception 'sem permissão para anexar este documento na Ficha' using errcode = '42501';
  end if;
  perform 1 from public.fichas where id = p_ficha_id for update;
  if public.ficha_do_caminho(p_caminho) is distinct from p_ficha_id then
    raise exception 'o caminho do arquivo não é da Ficha' using errcode = '23514';
  end if;
  select coalesce(sum(tamanho_em_bytes), 0) into v_total
    from public.ficha_documentos where ficha_id = p_ficha_id;
  if v_total + p_tamanho > 52428800 then
    raise exception 'a Ficha aceita até 50 MB de documentos' using errcode = '54000';
  end if;
  select coalesce(max(versao), 0) + 1 into v_versao
    from public.ficha_documentos
   where ficha_id = p_ficha_id and categoria = p_categoria
     and coalesce(socio_ref, '') = coalesce(p_socio_ref, '')
     and coalesce(lower(rotulo), '') = coalesce(lower(p_rotulo), '');
  insert into public.ficha_documentos
    (id, ficha_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por)
  values (p_id, p_ficha_id, p_categoria, p_socio_ref, p_rotulo, v_versao, p_caminho, p_nome, p_mime,
          p_tamanho, auth.uid());
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.documento_anexado',
          p_ficha_id::text, 'sucesso');
  return v_versao;
end;
$$;

CREATE FUNCTION public.remover_documento_da_ficha(p_id uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_documento public.ficha_documentos;
  v_estado text;
begin
  select * into v_documento from public.ficha_documentos where id = p_id for update;
  if not found or not public.pode_acao_da_ficha('ver_ficha') then
    raise exception 'Documento inexistente' using errcode = 'P0002';
  end if;
  if not public.pode_anexar_na_ficha(v_documento.ficha_id, v_documento.categoria) then
    raise exception 'sem permissão para remover este documento da Ficha' using errcode = '42501';
  end if;
  select estado into v_estado from public.fichas where id = v_documento.ficha_id;
  if v_estado in ('confirmada', 'concluida') then
    raise exception 'depois da confirmação o documento só ganha nova versão' using errcode = '55000';
  end if;
  delete from public.ficha_documentos where id = p_id;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.documento_removido',
          v_documento.ficha_id::text, 'sucesso');
  return v_documento.caminho;
end;
$$;

REVOKE ALL ON FUNCTION public.registrar_documento_da_ficha(uuid, uuid, text, text, text, text, text, text, integer)
    FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remover_documento_da_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_documento_da_ficha(uuid, uuid, text, text, text, text, text, text, integer)
    TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remover_documento_da_ficha(uuid) TO authenticated, service_role;

COMMIT;
