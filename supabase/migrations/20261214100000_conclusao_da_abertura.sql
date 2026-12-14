BEGIN;

ALTER TABLE public.fichas
    ADD COLUMN cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL;

ALTER TABLE public.mudancas_de_cadastro
    ADD COLUMN ficha_id uuid REFERENCES public.fichas(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.registrar_mudanca_do_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_antes jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_depois jsonb := to_jsonb(new);
  v_ficha uuid := nullif(current_setting('app.ficha_da_mudanca', true), '')::uuid;
begin
  if tg_op = 'UPDATE' or v_ficha is not null then
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    select new.id, campo, v_antes ->> campo, v_depois ->> campo, auth.uid(), v_ficha
      from unnest(array['empresa', 'cnpj', 'regime', 'email']) as campo
     where v_antes ->> campo is distinct from v_depois ->> campo;
  end if;

  if v_antes ->> 'contrato_social_caminho' is distinct from v_depois ->> 'contrato_social_caminho' then
    insert into public.mudancas_de_cadastro
      (cliente_id, campo, valor_anterior, valor_novo, alterado_por, ficha_id)
    values (
      new.id, 'contrato_social',
      case when v_antes ->> 'contrato_social_caminho' is not null then 'anexado' end,
      case when v_depois ->> 'contrato_social_caminho' is not null then 'anexado' end,
      auth.uid(), v_ficha
    );
  end if;
  return null;
end;
$$;

CREATE TABLE public.cliente_documentos (
    id uuid NOT NULL,
    cliente_id uuid NOT NULL,
    categoria text NOT NULL,
    socio_ref text,
    rotulo text,
    versao integer NOT NULL,
    caminho text NOT NULL,
    nome_do_arquivo text NOT NULL,
    tipo_mime text NOT NULL,
    tamanho_em_bytes integer NOT NULL,
    enviado_por uuid NOT NULL,
    enviado_em timestamp with time zone NOT NULL,
    CONSTRAINT cliente_documentos_pkey PRIMARY KEY (id),
    CONSTRAINT cliente_documentos_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE,
    CONSTRAINT cliente_documentos_caminho_unico UNIQUE (caminho)
);
CREATE INDEX cliente_documentos_cliente_idx ON public.cliente_documentos (cliente_id, categoria);

ALTER TABLE public.cliente_documentos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cliente_documentos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.cliente_documentos TO authenticated;
GRANT ALL ON TABLE public.cliente_documentos TO service_role;

CREATE FUNCTION public.pode_ver_documento_do_cliente(p_cliente_id uuid, p_categoria text)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
    or (p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj')
        and public.pode_ver_documentos_contratuais(p_cliente_id));
$$;
REVOKE ALL ON FUNCTION public.pode_ver_documento_do_cliente(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_ver_documento_do_cliente(uuid, text) TO authenticated, service_role;

CREATE POLICY cliente_documentos_select ON public.cliente_documentos FOR SELECT TO authenticated
    USING (public.pode_ver_documento_do_cliente(cliente_id, categoria));

CREATE FUNCTION public.le_documento_do_cliente_no_caminho(p_caminho text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.cliente_documentos d
     where d.caminho = p_caminho
       and public.pode_ver_documento_do_cliente(d.cliente_id, d.categoria));
$$;
REVOKE ALL ON FUNCTION public.le_documento_do_cliente_no_caminho(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.le_documento_do_cliente_no_caminho(text) TO authenticated, service_role;

CREATE POLICY fichas_select_documento_do_cliente ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'fichas' AND public.le_documento_do_cliente_no_caminho(name));

CREATE FUNCTION public.concluir_ficha_de_abertura(p_ficha_id uuid, p_cnpj text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_para_transicao(p_ficha_id);
  v_cliente uuid := gen_random_uuid();
  v_passos jsonb;
  v_empresa jsonb;
  v_endereco jsonb;
  v_socios jsonb;
  v_onde uuid;
begin
  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário conclui' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.tipo <> 'abertura' then
    raise exception 'o tipo da Ficha ainda não se conclui' using errcode = '55000';
  end if;
  if coalesce(p_cnpj, '') !~ '^[0-9A-Z]{12}[0-9]{2}$' then
    raise exception 'CNPJ inválido' using errcode = '23514';
  end if;
  if public.faltam_os_obrigatorios_da_ficha(p_ficha_id) then
    raise exception 'faltam campos obrigatórios' using errcode = '23514';
  end if;

  select c.id into v_onde from public.clientes c where c.cnpj = p_cnpj;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'cliente:' || v_onde;
  end if;
  select f.id into v_onde
    from public.fichas f
    join public.ficha_passos p on p.ficha_id = f.id and p.passo = 'empresa'
   where f.id <> p_ficha_id and f.estado not in ('concluida', 'cancelada')
     and upper(regexp_replace(coalesce(p.dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g')) = p_cnpj
   limit 1;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'ficha:' || v_onde;
  end if;

  select coalesce(jsonb_object_agg(passo, dados), '{}'::jsonb) into v_passos
    from public.ficha_passos where ficha_id = p_ficha_id;
  v_empresa := v_passos -> 'empresa';
  v_endereco := coalesce(v_passos -> 'endereco', '{}'::jsonb);

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', gen_random_uuid(),
           'ref', coalesce(nullif(item ->> 'id', ''), (posicao - 1)::text),
           'tipo', coalesce(item ->> 'tipo', 'pf'),
           'nome', btrim(coalesce(item ->> 'nome', '')),
           'identificacao', nullif(item ->> 'identificacao', ''),
           'participacao', item -> 'participacao',
           'administrador', item -> 'administrador')), '[]'::jsonb)
    into v_socios
    from jsonb_array_elements(coalesce(v_passos -> 'socios' -> 'socios', '[]'::jsonb))
         with ordinality as socios(item, posicao);

  perform set_config('app.ficha_da_mudanca', p_ficha_id::text, true);
  perform public.gravar_cliente_da_ficha(v_cliente, jsonb_build_object(
    'empresa', btrim(v_empresa -> 'razaoSocial' ->> 0),
    'cnpj', p_cnpj,
    'regime', v_empresa ->> 'regime',
    'email', nullif(lower(btrim(coalesce(v_empresa ->> 'email', ''))), ''),
    'nomeFantasia', nullif(btrim(coalesce(v_empresa ->> 'nomeFantasia', '')), ''),
    'porte', nullif(v_empresa ->> 'porte', ''),
    'telefone', nullif(btrim(coalesce(v_empresa ->> 'telefone', '')), ''),
    'endereco', jsonb_build_object(
      'cep', substring(v_endereco ->> 'cep' from '^[0-9]{8}$'),
      'logradouro', nullif(v_endereco ->> 'logradouro', ''),
      'numero', nullif(v_endereco ->> 'numero', ''),
      'complemento', nullif(v_endereco ->> 'complemento', ''),
      'bairro', nullif(v_endereco ->> 'bairro', ''),
      'cidade', nullif(v_endereco ->> 'cidade', ''),
      'uf', substring(upper(v_endereco ->> 'uf') from '^[A-Z]{2}$')),
    'origem', 'abertura',
    'dataInicioResponsabilidade', v_empresa ->> 'data',
    'contratoSocialCaminho', (
      select d.caminho from public.ficha_documentos d
       where d.ficha_id = p_ficha_id and d.categoria = 'contrato_social'
       order by d.versao desc limit 1),
    'socios', v_socios,
    'atividades', coalesce((
      select jsonb_agg(item || jsonb_build_object('id', gen_random_uuid()))
        from jsonb_array_elements(v_passos -> 'atividade' -> 'atividades') as item), '[]'::jsonb),
    'valores', v_passos -> 'valores'));
  perform set_config('app.ficha_da_mudanca', '', true);

  insert into public.cliente_contatos (id, cliente_id, nome, telefone, email, dono_setor)
  select gen_random_uuid(), v_cliente,
         coalesce(nullif(btrim(item ->> 'nome'), ''), 'Contato ' || posicao),
         item ->> 'telefone', item ->> 'email', 'administrativo'
    from jsonb_array_elements(coalesce(v_passos -> 'contatos' -> 'contatos', '[]'::jsonb))
         with ordinality as contatos(item, posicao);

  insert into public.cliente_documentos
    (id, cliente_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por, enviado_em)
  select gen_random_uuid(), v_cliente, d.categoria,
         (select s ->> 'id' from jsonb_array_elements(v_socios) s where s ->> 'ref' = d.socio_ref limit 1),
         d.rotulo, d.versao, d.caminho, d.nome_do_arquivo, d.tipo_mime, d.tamanho_em_bytes,
         d.enviado_por, d.enviado_em
    from public.ficha_documentos d
   where d.ficha_id = p_ficha_id;

  update public.ficha_passos
     set dados = dados || jsonb_build_object('cnpj', p_cnpj), atualizado_por = auth.uid(),
         atualizado_em = now()
   where ficha_id = p_ficha_id and passo = 'empresa';
  update public.fichas set estado = 'concluida', cliente_id = v_cliente, atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'concluida');
  return v_cliente;
end;
$$;
REVOKE ALL ON FUNCTION public.concluir_ficha_de_abertura(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.concluir_ficha_de_abertura(uuid, text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.gravar_cliente_da_ficha(uuid, jsonb) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.criar_cliente(uuid, text, text, public.regime, text, jsonb, text)
    FROM authenticated;
DROP POLICY clientes_insert_admin ON public.clientes;

COMMIT;
