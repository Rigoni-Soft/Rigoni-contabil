BEGIN;

-- A conclusão pela RPC também recebe a Ficha de transferência recebida. Ela grava a
-- origem, o escritório antigo e a data de início no Cliente (o mapeamento vem em p_dados) e o
-- prazo das providências já conta da data de início (dataDeInicio, no passo empresa).

CREATE FUNCTION public.onde_esta_o_cnpj(p_cnpj text, p_ficha_exceto uuid DEFAULT NULL)
    RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_cnpj text := upper(regexp_replace(coalesce(p_cnpj, ''), '[^0-9A-Za-z]', '', 'g'));
  v_id uuid;
  v_situacao text;
begin
  if not (public.pode_acao_da_ficha('criar_ficha_de_transferencia')
          or public.pode_acao_da_ficha('preencher_ficha')) then
    raise exception 'sem permissão para consultar o CNPJ' using errcode = '42501';
  end if;

  select c.id, public.situacao_do_cliente(c.data_inicio_responsabilidade, c.data_fim_responsabilidade)
    into v_id, v_situacao
    from public.clientes c where c.cnpj = v_cnpj;
  if found then
    return jsonb_build_object('tipo', 'cliente', 'id', v_id, 'ativo', v_situacao <> 'encerrado');
  end if;

  select f.id into v_id
    from public.fichas f
    join public.ficha_passos p on p.ficha_id = f.id and p.passo = 'empresa'
   where f.id is distinct from p_ficha_exceto and f.estado not in ('concluida', 'cancelada')
     and upper(regexp_replace(coalesce(p.dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g')) = v_cnpj
   limit 1;
  if found then
    return jsonb_build_object('tipo', 'ficha', 'id', v_id);
  end if;
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.onde_esta_o_cnpj(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.onde_esta_o_cnpj(text, uuid) TO authenticated, service_role;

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
     acesso_a_portal, setor_do_acesso, marcado_por, marcado_em)
  select p_cliente_id, m ->> 'chave', m ->> 'nome', coalesce(r.estado, 'a_fazer'), r.data,
         r.observacao, r.valor, m ->> 'valor', m ->> 'documento',
         (m ->> 'acessoAPortal')::boolean, r.setor_do_acesso, r.marcado_por, r.marcado_em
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
                               where m ->> 'valor' = 'protocolo')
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

COMMIT;
