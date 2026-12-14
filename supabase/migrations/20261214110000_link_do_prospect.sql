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
