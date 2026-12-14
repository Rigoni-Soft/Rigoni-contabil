BEGIN;

ALTER TABLE public.fichas
    ADD COLUMN prospect_nome text,
    ADD COLUMN prospect_contato text,
    ADD COLUMN cancelada_em timestamp with time zone;

ALTER TABLE public.ficha_linha_do_tempo ALTER COLUMN ator_id DROP NOT NULL;

CREATE TABLE public.ficha_aceites (
    ficha_id uuid NOT NULL,
    versao_do_texto text NOT NULL,
    aceito_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_aceites_pkey PRIMARY KEY (ficha_id, versao_do_texto),
    CONSTRAINT ficha_aceites_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE
);
ALTER TABLE public.ficha_aceites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_aceites FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ficha_aceites TO authenticated;
GRANT ALL ON TABLE public.ficha_aceites TO service_role;
CREATE POLICY ficha_aceites_select ON public.ficha_aceites FOR SELECT TO authenticated
    USING (public.pode_acao_da_ficha('ver_ficha'));

CREATE TABLE public.ficha_consumo (
    ficha_id uuid NOT NULL,
    tipo text NOT NULL,
    minuto timestamp with time zone NOT NULL,
    total integer NOT NULL,
    CONSTRAINT ficha_consumo_pkey PRIMARY KEY (ficha_id, tipo),
    CONSTRAINT ficha_consumo_ficha_fkey FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE
);
ALTER TABLE public.ficha_consumo ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_consumo FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ficha_consumo TO service_role;

CREATE FUNCTION public.registrar_evento_sem_sessao(p_ficha_id uuid, p_evento text, p_ator text)
    RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.ficha_linha_do_tempo (ficha_id, evento, ator_id, ator_nome)
  values (p_ficha_id, p_evento, null, p_ator);
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'administrativo',
          'ficha.' || p_evento, p_ficha_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_evento_sem_sessao(uuid, text, text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.ficha_do_token(p_hash text, p_exige_aceite boolean) RETURNS public.fichas
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
begin
  select f.* into v_ficha
    from public.ficha_links l
    join public.fichas f on f.id = l.ficha_id
   where l.token_hash = p_hash and l.revogado_em is null and l.expira_em > now()
     and f.estado <> 'cancelada'
     for update of f;
  if not found then
    raise exception 'link indisponível' using errcode = 'P0002';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['rascunho']);
  if p_exige_aceite
     and not exists (select 1 from public.ficha_aceites a where a.ficha_id = v_ficha.id) then
    raise exception 'falta o consentimento' using errcode = '42501';
  end if;
  return v_ficha;
end;
$$;
REVOKE ALL ON FUNCTION public.ficha_do_token(text, boolean) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.prospect_abrir(p_hash text) RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select jsonb_build_object(
    'fichaId', f.id,
    'tipo', f.tipo,
    'estado', f.estado,
    'expiraEm', l.expira_em,
    'revogadoEm', l.revogado_em,
    'aceitou', exists (select 1 from public.ficha_aceites a where a.ficha_id = f.id),
    'nome', f.prospect_nome,
    'contato', f.prospect_contato,
    'passos', coalesce((select jsonb_object_agg(p.passo, p.dados)
                          from public.ficha_passos p where p.ficha_id = f.id), '{}'::jsonb),
    'documentos', coalesce((select jsonb_agg(jsonb_build_object(
                              'categoria', d.categoria, 'socioRef', d.socio_ref, 'rotulo', d.rotulo,
                              'versao', d.versao, 'nomeDoArquivo', d.nome_do_arquivo,
                              'tamanhoEmBytes', d.tamanho_em_bytes) order by d.enviado_em)
                          from public.ficha_documentos d where d.ficha_id = f.id), '[]'::jsonb))
    from public.ficha_links l
    join public.fichas f on f.id = l.ficha_id
   where l.token_hash = p_hash;
$$;

CREATE FUNCTION public.prospect_consumir(p_hash text, p_tipo text, p_maximo integer) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, false);
  v_total integer;
begin
  insert into public.ficha_consumo as c (ficha_id, tipo, minuto, total)
  values (v_ficha.id, p_tipo, date_trunc('minute', now()), 1)
  on conflict (ficha_id, tipo) do update
     set total = case when c.minuto = excluded.minuto then c.total + 1 else 1 end,
         minuto = excluded.minuto
  returning total into v_total;
  return v_total <= p_maximo;
end;
$$;

CREATE FUNCTION public.prospect_aceitar(p_hash text, p_versao text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, false);
begin
  insert into public.ficha_aceites (ficha_id, versao_do_texto) values (v_ficha.id, p_versao)
  on conflict do nothing;
end;
$$;

CREATE FUNCTION public.prospect_identificar(p_hash text, p_nome text, p_contato text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, true);
begin
  update public.fichas
     set prospect_nome = p_nome, prospect_contato = p_contato, atualizada_em = now()
   where id = v_ficha.id;
  if v_ficha.prospect_nome is null then
    perform public.registrar_evento_sem_sessao(v_ficha.id, 'preenchida_pelo_prospect', 'Prospect');
  end if;
end;
$$;

CREATE FUNCTION public.prospect_salvar_passo(p_hash text, p_passo text, p_dados jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, true);
begin
  if p_passo not in ('empresa', 'endereco', 'atividade', 'contatos', 'socios')
     or p_dados ? 'regime' then
    raise exception 'campo fora do alcance do prospect' using errcode = '42501';
  end if;
  insert into public.ficha_passos as fp (ficha_id, passo, dados, atualizado_por)
  values (v_ficha.id, p_passo, p_dados, '00000000-0000-0000-0000-000000000000')
  on conflict (ficha_id, passo) do update
     set dados = case when fp.passo = 'empresa' then fp.dados || excluded.dados else excluded.dados end,
         atualizado_em = now(), atualizado_por = excluded.atualizado_por;
  update public.fichas set atualizada_em = now() where id = v_ficha.id;
end;
$$;

CREATE FUNCTION public.prospect_registrar_documento(
    p_hash text, p_id uuid, p_categoria text, p_socio_ref text, p_rotulo text,
    p_caminho text, p_nome text, p_mime text, p_tamanho integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, true);
  v_total bigint;
  v_versao integer;
begin
  if public.ficha_do_caminho(p_caminho) is distinct from v_ficha.id
     or not (p_categoria in ('rg_e_cpf', 'certidao_de_casamento', 'titulo_de_eleitor',
                             'comprovante_de_residencia', 'cnh', 'outros')
             or (v_ficha.tipo = 'transferencia'
                 and p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj',
                                     'documento_de_mudanca_de_escritorio'))) then
    raise exception 'documento fora do alcance do prospect' using errcode = '42501';
  end if;
  select coalesce(sum(tamanho_em_bytes), 0) into v_total
    from public.ficha_documentos where ficha_id = v_ficha.id;
  if v_total + p_tamanho > 52428800 then
    raise exception 'a Ficha aceita até 50 MB de documentos' using errcode = '54000';
  end if;
  select coalesce(max(versao), 0) + 1 into v_versao
    from public.ficha_documentos
   where ficha_id = v_ficha.id and categoria = p_categoria
     and coalesce(socio_ref, '') = coalesce(p_socio_ref, '')
     and coalesce(lower(rotulo), '') = coalesce(lower(p_rotulo), '');
  insert into public.ficha_documentos
    (id, ficha_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por)
  values (p_id, v_ficha.id, p_categoria, p_socio_ref, p_rotulo, v_versao, p_caminho, p_nome, p_mime,
          p_tamanho, '00000000-0000-0000-0000-000000000000');
  return v_versao;
end;
$$;

CREATE FUNCTION public.prospect_enviar(p_hash text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, true);
begin
  if v_ficha.prospect_nome is null or not exists (
       select 1 from public.ficha_passos p
        where p.ficha_id = v_ficha.id and p.passo = 'empresa'
          and btrim(coalesce(p.dados -> 'razaoSocial' ->> 0, '')) <> ''
          and btrim(coalesce(p.dados ->> 'data', '')) <> '') then
    raise exception 'faltam o nome e a data' using errcode = '23514';
  end if;
  update public.fichas set estado = 'enviada', enviada_em = now(), atualizada_em = now()
   where id = v_ficha.id;
  perform public.registrar_evento_sem_sessao(v_ficha.id, 'enviada_pelo_prospect', 'Prospect');
end;
$$;

CREATE FUNCTION public.cancelar_fichas_com_link_abandonado() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha uuid;
  v_total integer := 0;
begin
  for v_ficha in
    select f.id
      from public.fichas f
      join public.ficha_links l on l.ficha_id = f.id and l.revogado_em is null
     where f.estado = 'rascunho'
       and l.expira_em <= now() - interval '7 days'
       and f.atualizada_em <= l.expira_em
       for update of f
  loop
    update public.fichas set estado = 'cancelada', cancelada_em = now(), atualizada_em = now()
     where id = v_ficha;
    perform public.registrar_evento_sem_sessao(v_ficha, 'cancelada_por_abandono', 'Sistema');
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

REVOKE ALL ON FUNCTION public.prospect_abrir(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_abrir(text) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_consumir(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_consumir(text, text, integer) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_aceitar(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_aceitar(text, text) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_identificar(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_identificar(text, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_salvar_passo(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_salvar_passo(text, text, jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_registrar_documento(text, uuid, text, text, text, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_registrar_documento(text, uuid, text, text, text, text, text, text, integer) TO service_role;
REVOKE ALL ON FUNCTION public.prospect_enviar(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_enviar(text) TO service_role;
REVOKE ALL ON FUNCTION public.cancelar_fichas_com_link_abandonado() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_fichas_com_link_abandonado() TO service_role;

COMMIT;
