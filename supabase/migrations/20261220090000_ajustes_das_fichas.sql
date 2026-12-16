BEGIN;

ALTER TABLE public.ficha_providencias
    ADD COLUMN responsavel text,
    ADD CONSTRAINT ficha_providencias_responsavel_check CHECK (char_length(responsavel) <= 120);
ALTER TABLE public.cliente_providencias
    ADD COLUMN responsavel text,
    ADD CONSTRAINT cliente_providencias_responsavel_check CHECK (char_length(responsavel) <= 120);

DROP FUNCTION public.marcar_providencia_da_ficha(uuid, text, text, date, text, text, text);
CREATE FUNCTION public.marcar_providencia_da_ficha(
    p_ficha_id uuid, p_chave text, p_estado text, p_data date, p_observacao text, p_valor text,
    p_setor_do_acesso text, p_responsavel text DEFAULT NULL) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_modelo jsonb;
begin
  if not public.pode_acao_da_ficha('marcar_providencia') then
    raise exception 'só o Societário marca providências' using errcode = '42501';
  end if;
  select * into v_ficha from public.fichas where id = p_ficha_id for update;
  if not found then
    raise exception 'Ficha inexistente' using errcode = 'P0002';
  end if;
  if v_ficha.estado in ('concluida', 'cancelada') then
    raise exception 'a Ficha não aceita mais providências' using errcode = '55000';
  end if;
  select m into v_modelo
    from jsonb_array_elements(coalesce(v_ficha.catalogo_de_providencias, '[]'::jsonb)) m
   where m ->> 'chave' = p_chave;
  if v_modelo is null then
    raise exception 'providência inexistente na Ficha' using errcode = 'P0002';
  end if;
  perform public.exigir_marca_valida_de_providencia(
    v_modelo ->> 'valor', (v_modelo ->> 'acessoAPortal')::boolean, p_estado,
    nullif(btrim(p_valor), ''), p_setor_do_acesso);

  insert into public.ficha_providencias
    (ficha_id, chave, estado, data, observacao, valor, setor_do_acesso, responsavel, marcado_por)
  values (p_ficha_id, p_chave, p_estado, p_data, nullif(btrim(p_observacao), ''),
          nullif(btrim(p_valor), ''), p_setor_do_acesso, nullif(btrim(p_responsavel), ''), auth.uid())
  on conflict (ficha_id, chave) do update
     set estado = excluded.estado, data = excluded.data, observacao = excluded.observacao,
         valor = excluded.valor, setor_do_acesso = excluded.setor_do_acesso,
         responsavel = excluded.responsavel,
         marcado_por = excluded.marcado_por, marcado_em = now();
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'ficha.providencia_marcada',
          p_ficha_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.marcar_providencia_da_ficha(uuid, text, text, date, text, text, text, text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_providencia_da_ficha(uuid, text, text, date, text, text, text, text)
    TO authenticated, service_role;

DROP FUNCTION public.marcar_providencia_do_cliente(uuid, text, text, date, text, text, text);
CREATE FUNCTION public.marcar_providencia_do_cliente(
    p_cliente_id uuid, p_chave text, p_estado text, p_data date, p_observacao text, p_valor text,
    p_setor_do_acesso text, p_responsavel text DEFAULT NULL) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_linha public.cliente_providencias;
  v_valor text := nullif(btrim(p_valor), '');
begin
  if not public.pode_acao_da_ficha('marcar_providencia') then
    raise exception 'só o Societário marca providências' using errcode = '42501';
  end if;
  select * into v_linha from public.cliente_providencias
   where cliente_id = p_cliente_id and chave = p_chave for update;
  if not found then
    raise exception 'providência inexistente no Cliente' using errcode = 'P0002';
  end if;
  perform public.exigir_marca_valida_de_providencia(
    v_linha.valor_tipo, v_linha.acesso_a_portal, p_estado, v_valor, p_setor_do_acesso);

  update public.cliente_providencias
     set estado = p_estado, data = p_data, observacao = nullif(btrim(p_observacao), ''),
         valor = v_valor, setor_do_acesso = p_setor_do_acesso,
         responsavel = nullif(btrim(p_responsavel), ''), marcado_por = auth.uid(),
         marcado_em = now()
   where cliente_id = p_cliente_id and chave = p_chave;
  if v_valor is not null and p_estado <> 'nao_se_aplica' then
    if p_chave = 'protocolo_da_abertura' then
      update public.clientes set protocolo = v_valor where id = p_cliente_id;
    elsif v_linha.valor_tipo = 'codigo_no_sistema_contabil' then
      update public.clientes set codigo_no_sistema_contabil = v_valor where id = p_cliente_id;
    end if;
  end if;
  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'cliente.providencia_marcada',
          p_cliente_id::text, 'sucesso');
end;
$$;
REVOKE ALL ON FUNCTION public.marcar_providencia_do_cliente(uuid, text, text, date, text, text, text, text)
    FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_providencia_do_cliente(uuid, text, text, date, text, text, text, text)
    TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.concluir_ficha_de_abertura(
    p_ficha_id uuid, p_ator_id uuid, p_cliente_id uuid, p_dados jsonb, p_passos jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_cnpj text := p_dados ->> 'cnpj';
  v_socios jsonb := coalesce(p_dados -> 'socios', '[]'::jsonb);
  v_onde uuid;
  v_travam text[];
  v_regime text;
begin
  perform set_config('request.jwt.claim.sub', p_ator_id::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_ator_id, 'role', 'authenticated')::text, true);
  v_ficha := public.ficha_para_transicao(p_ficha_id);

  if not public.pode_acao_da_ficha('concluir_ficha') then
    raise exception 'só o Societário conclui' using errcode = '42501';
  end if;
  perform public.exigir_estado_da_ficha(v_ficha.estado, array['confirmada']);
  if v_ficha.tipo not in ('abertura', 'transferencia') then
    raise exception 'o tipo da Ficha ainda não se conclui' using errcode = '55000';
  end if;
  if coalesce(p_dados ->> 'origem', '') <> v_ficha.tipo then
    raise exception 'a origem do Cliente difere do tipo da Ficha' using errcode = '23514';
  end if;
  if p_passos is distinct from (
    select coalesce(jsonb_object_agg(passo, dados), '{}'::jsonb)
      from public.ficha_passos where ficha_id = p_ficha_id) then
    raise exception 'a Ficha mudou desde a leitura' using errcode = 'PT409';
  end if;
  if coalesce(v_cnpj, '') !~ '^[0-9A-Z]{12}[0-9]{2}$' then
    raise exception 'CNPJ inválido' using errcode = '23514';
  end if;
  if v_ficha.tipo = 'transferencia' and (
       coalesce(btrim(p_dados ->> 'escritorioAntigo'), '') = ''
       or coalesce(p_dados ->> 'dataInicioResponsabilidade', '') !~ '^\d{4}-\d{2}-\d{2}$'
       or v_cnpj is distinct from upper(regexp_replace(coalesce(
            p_passos -> 'empresa' ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g'))) then
    raise exception 'faltam os dados da transferência' using errcode = '23514';
  end if;
  if public.faltam_os_obrigatorios_da_ficha(p_ficha_id) then
    raise exception 'faltam campos obrigatórios' using errcode = '23514';
  end if;
  v_travam := public.providencias_da_ficha_que_travam(p_ficha_id);
  if cardinality(v_travam) > 0 then
    raise exception 'faltam providências obrigatórias' using errcode = '23514',
      detail = array_to_string(v_travam, ', ');
  end if;

  select c.id into v_onde from public.clientes c where c.cnpj = v_cnpj;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'cliente:' || v_onde;
  end if;
  select f.id into v_onde
    from public.fichas f
    join public.ficha_passos p on p.ficha_id = f.id and p.passo = 'empresa'
   where f.id <> p_ficha_id and f.estado not in ('concluida', 'cancelada')
     and upper(regexp_replace(coalesce(p.dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g')) = v_cnpj
   limit 1;
  if found then
    raise exception 'CNPJ em uso' using errcode = '23505', detail = 'ficha:' || v_onde;
  end if;

  perform set_config('app.ficha_da_mudanca', p_ficha_id::text, true);
  perform public.gravar_cliente_da_ficha(p_cliente_id, p_dados || jsonb_build_object(
    'contratoSocialCaminho', (
      select d.caminho from public.ficha_documentos d
       where d.ficha_id = p_ficha_id and d.categoria = 'contrato_social'
       order by d.versao desc limit 1)));
  perform set_config('app.ficha_da_mudanca', '', true);

  insert into public.cliente_contatos (id, cliente_id, nome, telefone, email, dono_setor)
  select gen_random_uuid(), p_cliente_id, item ->> 'nome', item ->> 'telefone', item ->> 'email',
         'administrativo'
    from jsonb_array_elements(coalesce(p_dados -> 'contatos', '[]'::jsonb)) as item;

  insert into public.cliente_documentos
    (id, cliente_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por, enviado_em)
  select gen_random_uuid(), p_cliente_id, d.categoria,
         (select s ->> 'id' from jsonb_array_elements(v_socios) s where s ->> 'ref' = d.socio_ref limit 1),
         d.rotulo, d.versao, d.caminho, d.nome_do_arquivo, d.tipo_mime, d.tamanho_em_bytes,
         d.enviado_por, d.enviado_em
    from public.ficha_documentos d
   where d.ficha_id = p_ficha_id;

  v_regime := coalesce(p_passos -> 'empresa' ->> 'regime', '');
  insert into public.cliente_providencias
    (cliente_id, chave, nome, estado, data, observacao, valor, valor_tipo, documento,
     acesso_a_portal, setor_do_acesso, responsavel, marcado_por, marcado_em)
  select p_cliente_id, m ->> 'chave', m ->> 'nome', coalesce(r.estado, 'a_fazer'), r.data,
         r.observacao, r.valor, m ->> 'valor', m ->> 'documento',
         (m ->> 'acessoAPortal')::boolean, r.setor_do_acesso, r.responsavel, r.marcado_por, r.marcado_em
    from jsonb_array_elements(coalesce(v_ficha.catalogo_de_providencias, '[]'::jsonb)) m
    left join public.ficha_providencias r
      on r.ficha_id = p_ficha_id and r.chave = m ->> 'chave'
   where not (m ->> 'obrigatoria')::boolean
     and m -> 'tipos' ? v_ficha.tipo
     and (m -> 'regimes' = 'null'::jsonb or m -> 'regimes' ? v_regime);

  update public.clientes c
     set protocolo = coalesce((
           select r.valor from public.ficha_providencias r
            where r.ficha_id = p_ficha_id and r.valor is not null
              and r.estado <> 'nao_se_aplica'
              and r.chave in (select m ->> 'chave'
                                from jsonb_array_elements(v_ficha.catalogo_de_providencias) m
                               where m ->> 'chave' = 'protocolo_da_abertura')
            order by r.marcado_em desc limit 1), c.protocolo),
         codigo_no_sistema_contabil = coalesce((
           select r.valor from public.ficha_providencias r
            where r.ficha_id = p_ficha_id and r.valor is not null
              and r.estado <> 'nao_se_aplica'
              and r.chave in (select m ->> 'chave'
                                from jsonb_array_elements(v_ficha.catalogo_de_providencias) m
                               where m ->> 'valor' = 'codigo_no_sistema_contabil')
            order by r.marcado_em desc limit 1), c.codigo_no_sistema_contabil)
   where c.id = p_cliente_id;

  update public.ficha_passos
     set dados = dados || jsonb_build_object('cnpj', v_cnpj), atualizado_por = auth.uid(),
         atualizado_em = now()
   where ficha_id = p_ficha_id and passo = 'empresa';
  update public.fichas set estado = 'concluida', cliente_id = p_cliente_id, atualizada_em = now()
   where id = p_ficha_id;
  perform public.registrar_transicao_da_ficha(p_ficha_id, 'concluida');
end;
$$;

CREATE FUNCTION public.cumprir_providencia_ja_documentada() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if new.estado in ('a_fazer', 'falta_assinar') and new.documento is not null and exists (
    select 1 from public.cliente_documentos d
     where d.cliente_id = new.cliente_id and d.categoria = new.documento) then
    new.estado := 'feito';
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.cumprir_providencia_ja_documentada() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cliente_providencias_cumprir_ja_documentada
    BEFORE INSERT ON public.cliente_providencias
    FOR EACH ROW EXECUTE FUNCTION public.cumprir_providencia_ja_documentada();

CREATE FUNCTION public.aplicar_documento_novo_do_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  update public.cliente_providencias
     set estado = 'feito'
   where cliente_id = new.cliente_id and documento = new.categoria
     and estado in ('a_fazer', 'falta_assinar');
  if new.categoria = 'contrato_social' and not exists (
    select 1 from public.cliente_documentos d
     where d.cliente_id = new.cliente_id and d.categoria = 'contrato_social'
       and d.versao > new.versao) then
    update public.clientes
       set contrato_social_caminho = new.caminho
     where id = new.cliente_id and contrato_social_caminho is distinct from new.caminho;
  end if;
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.aplicar_documento_novo_do_cliente() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cliente_documentos_aplicar_documento_novo
    AFTER INSERT ON public.cliente_documentos
    FOR EACH ROW EXECUTE FUNCTION public.aplicar_documento_novo_do_cliente();

CREATE OR REPLACE FUNCTION public.proteger_caminho_da_alteracao_contratual() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.arquivo_caminho !~ ('^' || new.cliente_id::text || '/alteracoes-contratuais/[^/\\]+$')
     and not exists (
       select 1 from public.cliente_documentos d
        where d.cliente_id = new.cliente_id and d.categoria = 'alteracoes_contratuais'
          and d.caminho = new.arquivo_caminho) then
    raise exception 'O arquivo da alteração contratual não pertence a este Cliente.' using errcode = '23514';
  end if;
  return new;
end;
$$;

CREATE FUNCTION public.levar_documentos_da_alteracao_ao_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform 1 from public.clientes where id = new.cliente_id for update;
  perform set_config('app.ficha_da_mudanca', new.id::text, true);
  insert into public.cliente_documentos
    (id, cliente_id, categoria, socio_ref, rotulo, versao, caminho, nome_do_arquivo, tipo_mime,
     tamanho_em_bytes, enviado_por, enviado_em)
  select gen_random_uuid(), new.cliente_id, d.categoria, d.socio_ref, d.rotulo,
         coalesce((select max(c.versao) from public.cliente_documentos c
                    where c.cliente_id = new.cliente_id and c.categoria = d.categoria
                      and coalesce(c.socio_ref, '') = coalesce(d.socio_ref, '')
                      and coalesce(lower(c.rotulo), '') = coalesce(lower(d.rotulo), '')), 0)
           + row_number() over (
               partition by d.categoria, coalesce(d.socio_ref, ''), coalesce(lower(d.rotulo), '')
               order by d.versao),
         d.caminho, d.nome_do_arquivo, d.tipo_mime, d.tamanho_em_bytes, d.enviado_por, d.enviado_em
    from public.ficha_documentos d
   where d.ficha_id = new.id
     and not exists (select 1 from public.cliente_documentos c where c.caminho = d.caminho);
  insert into public.cliente_alteracoes_contratuais (id, cliente_id, numero, data, arquivo_caminho)
  select gen_random_uuid(), new.cliente_id,
         (select coalesce(max(a.numero), 0) + 1 from public.cliente_alteracoes_contratuais a
           where a.cliente_id = new.cliente_id),
         (d.enviado_em at time zone 'America/Sao_Paulo')::date, d.caminho
    from (select * from public.ficha_documentos
           where ficha_id = new.id and categoria = 'alteracoes_contratuais'
           order by versao desc limit 1) d
   where not exists (select 1 from public.cliente_alteracoes_contratuais a
                      where a.cliente_id = new.cliente_id and a.arquivo_caminho = d.caminho);
  perform set_config('app.ficha_da_mudanca', '', true);
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.levar_documentos_da_alteracao_ao_cliente() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER fichas_levar_documentos_da_alteracao
    AFTER UPDATE OF estado ON public.fichas
    FOR EACH ROW
    WHEN (new.tipo IN ('alteracao', 'transferencia') AND new.estado = 'concluida' AND old.estado <> 'concluida'
          AND new.cliente_id IS NOT NULL)
    EXECUTE FUNCTION public.levar_documentos_da_alteracao_ao_cliente();

CREATE OR REPLACE FUNCTION public.pode_ver_documento_do_cliente(p_cliente_id uuid, p_categoria text)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_acao_da_ficha('ver_ficha')
    or (p_categoria in ('contrato_social', 'alteracoes_contratuais', 'cartao_cnpj')
        and (public.pode_ver_documentos_contratuais(p_cliente_id)
             or (public.acesso_liberado()
                 and (coalesce(public.meu_papel()::text = 'lider_setor', false)
                      or public.sou_responsavel_do_cliente(p_cliente_id)))));
$$;

CREATE FUNCTION public.proximo_numero_de_alteracao_contratual(p_cliente_id uuid) RETURNS integer
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.pode_anexar_no_cliente(p_cliente_id, 'alteracoes_contratuais') then
    raise exception 'sem permissão para anexar alteração contratual' using errcode = '42501';
  end if;
  return (select coalesce(max(numero), 0) + 1
            from public.cliente_alteracoes_contratuais where cliente_id = p_cliente_id);
end;
$$;
REVOKE ALL ON FUNCTION public.proximo_numero_de_alteracao_contratual(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.proximo_numero_de_alteracao_contratual(uuid)
    TO authenticated, service_role;

COMMIT;
