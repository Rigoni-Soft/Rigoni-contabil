BEGIN;

ALTER TABLE public.ficha_links ADD COLUMN semente text;

DROP FUNCTION public.gerar_link_da_ficha(uuid, text);
CREATE FUNCTION public.gerar_link_da_ficha(p_ficha_id uuid, p_token_hash text, p_semente text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_o_link(p_ficha_id);
begin
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['rascunho']);
  update public.ficha_links set revogado_em = now()
   where ficha_id = p_ficha_id and revogado_em is null;
  insert into public.ficha_links (ficha_id, token_hash, semente, gerado_por, gerado_em, expira_em)
  values (p_ficha_id, p_token_hash, p_semente, auth.uid(), clock_timestamp(), now() + interval '7 days');
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'link_gerado');
end;
$$;

DROP FUNCTION public.link_da_ficha(uuid);
CREATE FUNCTION public.link_da_ficha(p_ficha_id uuid)
    RETURNS TABLE(gerado_por_nome text, gerado_em timestamp with time zone,
                  expira_em timestamp with time zone, revogado_em timestamp with time zone,
                  token_hash text, semente text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p.nome, l.gerado_em, l.expira_em, l.revogado_em, l.token_hash, l.semente
    from public.ficha_links l
    left join public.perfis p on p.id = l.gerado_por
   where l.ficha_id = p_ficha_id and public.pode_acao_da_ficha('gerar_link_da_ficha')
   order by l.gerado_em desc
   limit 1;
$$;

REVOKE ALL ON FUNCTION public.gerar_link_da_ficha(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.link_da_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerar_link_da_ficha(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.link_da_ficha(uuid) TO authenticated, service_role;

COMMIT;
