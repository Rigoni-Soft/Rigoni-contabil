BEGIN;

CREATE TABLE public.ficha_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ficha_id uuid NOT NULL,
    token_hash text NOT NULL,
    gerado_por uuid NOT NULL,
    gerado_em timestamp with time zone DEFAULT now() NOT NULL,
    expira_em timestamp with time zone NOT NULL,
    revogado_em timestamp with time zone,
    CONSTRAINT ficha_links_pkey PRIMARY KEY (id),
    CONSTRAINT ficha_links_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE,
    CONSTRAINT ficha_links_hash_unico UNIQUE (token_hash),
    CONSTRAINT ficha_links_hash_formato CHECK (token_hash ~ '^[0-9a-f]{64}$')
);
CREATE UNIQUE INDEX ficha_links_um_ativo ON public.ficha_links (ficha_id) WHERE revogado_em IS NULL;

ALTER TABLE public.ficha_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ficha_links TO service_role;

CREATE FUNCTION public.ficha_com_o_link_ativo(p_ficha_id uuid, p_estado text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p_estado = 'rascunho' and exists (
    select 1 from public.ficha_links l
     where l.ficha_id = p_ficha_id and l.revogado_em is null and l.expira_em > now());
$$;
REVOKE ALL ON FUNCTION public.ficha_com_o_link_ativo(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.com_o_prospect(p_ficha public.fichas) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
     and public.ficha_com_o_link_ativo(p_ficha.id, p_ficha.estado);
$$;
REVOKE ALL ON FUNCTION public.com_o_prospect(public.fichas) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.com_o_prospect(public.fichas) TO authenticated, service_role;

CREATE FUNCTION public.exigir_escrita_na_ficha(p_ficha public.fichas) RETURNS void
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_ficha.delegado_id = auth.uid() and p_ficha.estado in ('enviada', 'aguardando_confirmacao') then
    raise exception 'quem recebeu a delegação só confirma ou devolve' using errcode = '42501';
  end if;
  if public.ficha_com_o_link_ativo(p_ficha.id, p_ficha.estado) then
    raise exception 'a Ficha está com o prospect' using errcode = '55000';
  end if;
end;
$$;
REVOKE ALL ON FUNCTION public.exigir_escrita_na_ficha(public.fichas) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.pode_anexar_na_ficha(p_ficha_id uuid, p_categoria text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
    and exists (
      select 1 from public.fichas f
       where f.id = p_ficha_id
         and f.estado <> 'cancelada'
         and not public.ficha_com_o_link_ativo(f.id, f.estado)
         and not coalesce(
               f.delegado_id = auth.uid() and f.estado in ('enviada', 'aguardando_confirmacao'),
               false)
         and (public.meu_setor() = 'societario'
              or ((public.meu_papel()::text = 'admin' or public.meu_setor() = 'administrativo')
                  and (p_categoria in ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor',
                                       'comprovante_de_residencia', 'cnh', 'outros')
                       or (p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj',
                                           'documento_de_mudanca_de_escritorio')
                           and f.tipo <> 'abertura')))));
$$;

CREATE OR REPLACE FUNCTION public.registrar_documento_da_ficha(
    p_id uuid, p_ficha_id uuid, p_categoria text, p_socio_ref text, p_rotulo text,
    p_caminho text, p_nome text, p_mime text, p_tamanho integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_total bigint;
  v_versao integer;
begin
  update public.fichas set atualizada_em = now() where id = p_ficha_id;
  if not public.pode_anexar_na_ficha(p_ficha_id, p_categoria) then
    raise exception 'sem permissão para anexar este documento na Ficha' using errcode = '42501';
  end if;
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

CREATE FUNCTION public.ficha_para_o_link(p_ficha_id uuid) RETURNS public.fichas
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
begin
  if not public.pode_acao_da_ficha('gerar_link_da_ficha') then
    raise exception 'sem permissão sobre o link da Ficha' using errcode = '42501';
  end if;
  v_ficha := public.ficha_para_transicao(p_ficha_id);
  if v_ficha.tipo not in ('abertura', 'transferencia') then
    raise exception 'este tipo de Ficha não tem link' using errcode = '55000';
  end if;
  return v_ficha;
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_para_o_link(uuid) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.gerar_link_da_ficha(p_ficha_id uuid, p_token_hash text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_o_link(p_ficha_id);
begin
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['rascunho']);
  update public.ficha_links set revogado_em = now()
   where ficha_id = p_ficha_id and revogado_em is null;
  insert into public.ficha_links (ficha_id, token_hash, gerado_por, gerado_em, expira_em)
  values (p_ficha_id, p_token_hash, auth.uid(), clock_timestamp(), now() + interval '7 days');
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'link_gerado');
end;
$$;

CREATE FUNCTION public.revogar_link_da_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.ficha_para_o_link(p_ficha_id);
  update public.ficha_links set revogado_em = now()
   where ficha_id = p_ficha_id and revogado_em is null;
  if not found then
    raise exception 'a Ficha não tem link ativo' using errcode = '55000';
  end if;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'link_revogado');
end;
$$;

CREATE FUNCTION public.reabrir_link_da_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_o_link(p_ficha_id);
begin
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['rascunho']);
  update public.ficha_links set revogado_em = null, expira_em = now() + interval '7 days'
   where id = (select id from public.ficha_links
                where ficha_id = p_ficha_id order by gerado_em desc limit 1);
  if not found then
    raise exception 'a Ficha nunca teve link' using errcode = '55000';
  end if;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'link_reaberto');
end;
$$;

CREATE FUNCTION public.link_da_ficha(p_ficha_id uuid)
    RETURNS TABLE(gerado_por_nome text, gerado_em timestamp with time zone,
                  expira_em timestamp with time zone, revogado_em timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p.nome, l.gerado_em, l.expira_em, l.revogado_em
    from public.ficha_links l
    left join public.perfis p on p.id = l.gerado_por
   where l.ficha_id = p_ficha_id and public.pode_acao_da_ficha('gerar_link_da_ficha')
   order by l.gerado_em desc
   limit 1;
$$;

REVOKE ALL ON FUNCTION public.gerar_link_da_ficha(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revogar_link_da_ficha(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reabrir_link_da_ficha(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_da_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerar_link_da_ficha(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revogar_link_da_ficha(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reabrir_link_da_ficha(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.link_da_ficha(uuid) TO authenticated, service_role;

COMMIT;
