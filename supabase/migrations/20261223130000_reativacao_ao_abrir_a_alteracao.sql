BEGIN;

DROP FUNCTION public.criar_ficha_de_alteracao(uuid, uuid);
CREATE FUNCTION public.criar_ficha_de_alteracao(
    p_id uuid, p_cliente_id uuid, p_reativar boolean DEFAULT false) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_dados jsonb;
  v_valores jsonb;
  v_empresa jsonb;
begin
  if not public.pode_acao_da_ficha('criar_ficha_de_alteracao') then
    raise exception 'sem permissão para criar Ficha de alteração' using errcode = '42501';
  end if;
  if not public.pode_ver_cliente(p_cliente_id) then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  v_dados := public.dados_da_ficha_do_cliente(p_cliente_id);
  if v_dados is null then
    raise exception 'Cliente não encontrado' using errcode = 'P0002';
  end if;
  if p_reativar and not (v_dados -> 'empresa') ? 'dataDeFim' then
    raise exception 'o Cliente não está baixado' using errcode = '55000';
  end if;
  -- Alterações comuns podem coexistir (a conclusão reconfere o antes); a reativação, não.
  if p_reativar and exists (select 1 from public.fichas f
                             where f.cliente_id = p_cliente_id and f.tipo = 'alteracao'
                               and f.estado not in ('concluida', 'cancelada')) then
    raise exception 'o Cliente já tem Ficha de alteração em andamento' using errcode = '55000';
  end if;

  insert into public.fichas
    (id, tipo, criada_por, catalogo_de_providencias, cliente_id, regime_anterior)
  values (p_id, 'alteracao', auth.uid(), public.catalogo_de_providencias_em_json(), p_cliente_id,
          v_dados -> 'empresa' ->> 'regime');
  insert into public.ficha_dados_do_cliente_antes (ficha_id, dados) values (p_id, v_dados);

  v_empresa := jsonb_set(v_dados -> 'empresa', '{razaoSocial}',
                         jsonb_build_array(v_dados -> 'empresa' -> 'razaoSocial'));
  if p_reativar then
    v_empresa := jsonb_set(v_empresa, '{dataDeFim}', '""'::jsonb);
  end if;
  insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
  values
    (p_id, 'empresa', v_empresa, auth.uid()),
    (p_id, 'endereco', v_dados -> 'endereco', auth.uid()),
    (p_id, 'atividade', jsonb_build_object('atividades', v_dados -> 'atividades'), auth.uid()),
    (p_id, 'socios', jsonb_build_object('socios', v_dados -> 'socios'), auth.uid());

  v_valores := v_dados -> 'valores';
  if v_valores is not null and jsonb_typeof(v_valores) = 'object'
     and public.pode_acao_da_ficha('ver_valores_da_ficha') then
    insert into public.ficha_passos (ficha_id, passo, dados, atualizado_por)
    values (p_id, 'valores', v_valores, auth.uid());
  end if;
  perform public.registrar_transicao_da_ficha(p_id, 'criada');
end;
$$;
REVOKE ALL ON FUNCTION public.criar_ficha_de_alteracao(uuid, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_ficha_de_alteracao(uuid, uuid, boolean)
    TO authenticated, service_role;

COMMIT;
