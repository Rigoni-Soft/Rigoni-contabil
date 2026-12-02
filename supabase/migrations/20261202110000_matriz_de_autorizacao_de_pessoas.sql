BEGIN;

CREATE FUNCTION public.e_do_adm(p_usuario uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.perfis
     where id = p_usuario and setor = 'administrativo' and papel in ('lider_setor', 'funcionario')
       and desativado_em is null and senha_trocada_em is not null
  );
$$;
REVOKE ALL ON FUNCTION public.e_do_adm(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.e_do_adm(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.sou_do_adm() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.e_do_adm(auth.uid());
$$;

-- Espelho de `matriz-de-pessoas.service.ts` (ADR 0015). Em 'cadastrar', papel e Setor são os da
-- conta nova; nas demais ações, os atuais da pessoa.
CREATE FUNCTION public.pode_sobre_pessoa(
    ator_id uuid, acao text, alvo_papel public.papel, alvo_setor text, alvo_id uuid DEFAULT NULL)
    RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ator public.perfis;
begin
  if acao not in ('cadastrar', 'promover', 'rebaixar', 'desativar', 'reativar', 'mover') then
    return false;
  end if;
  select * into v_ator from public.perfis p
   where p.id = ator_id and p.desativado_em is null and p.senha_trocada_em is not null;
  if not found or alvo_papel = 'admin' then
    return false;
  end if;
  if alvo_id = ator_id and acao in ('promover', 'rebaixar', 'desativar') then
    return false;
  end if;
  if acao = 'cadastrar' and alvo_papel = 'funcionario' then
    return (v_ator.papel = 'lider_setor' and v_ator.setor = alvo_setor)
        or (v_ator.papel = 'admin' and alvo_setor = 'administrativo');
  end if;
  if v_ator.papel = 'admin' then
    if alvo_setor <> 'administrativo' or acao = 'mover' then
      return false;
    end if;
  elsif not public.e_do_adm(ator_id) then
    return false;
  end if;
  -- Último usuário ativo do ADM: o Admin não conta.
  if acao in ('desativar', 'mover') and exists (
    select 1 from public.perfis p
     where p.id = alvo_id and p.setor = 'administrativo' and p.papel <> 'admin'
       and p.desativado_em is null
  ) and not exists (
    select 1 from public.perfis p
     where p.id <> alvo_id and p.setor = 'administrativo' and p.papel <> 'admin'
       and p.desativado_em is null
  ) then
    return false;
  end if;
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.pode_sobre_pessoa(uuid, text, public.papel, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pode_sobre_pessoa(uuid, text, public.papel, text, uuid) TO service_role;

CREATE FUNCTION public.posso_cadastrar_pessoa(p_papel public.papel, p_setor text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_sobre_pessoa(auth.uid(), 'cadastrar', p_papel, p_setor);
$$;
REVOKE ALL ON FUNCTION public.posso_cadastrar_pessoa(public.papel, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.posso_cadastrar_pessoa(public.papel, text) TO authenticated, service_role;

DROP POLICY perfis_insert_admin ON public.perfis;
DROP POLICY perfis_insert_lider_proprio_setor ON public.perfis;
CREATE POLICY perfis_insert_matriz ON public.perfis FOR INSERT TO authenticated
    WITH CHECK (public.posso_cadastrar_pessoa(papel, setor));
CREATE POLICY perfis_select_adm ON public.perfis FOR SELECT TO authenticated
    USING (public.sou_do_adm());

CREATE OR REPLACE FUNCTION public.desativar_usuario(alvo_id uuid, ator_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_alvo public.perfis;
begin
  -- Duas desativações simultâneas no ADM não podem se ver como "há outro ativo".
  perform pg_advisory_xact_lock(hashtext('rigoni.ultimo_do_adm'));
  select * into v_alvo from public.perfis where id = alvo_id for update;
  if not found then
    raise exception 'perfil inexistente.';
  end if;
  if not public.pode_sobre_pessoa(ator_id, 'desativar', v_alvo.papel, v_alvo.setor, alvo_id) then
    raise exception 'acao_nao_permitida' using errcode = '42501';
  end if;
  if v_alvo.desativado_em is not null then
    return;
  end if;

  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
  values (gen_random_uuid(), ator_id, v_alvo.setor, 'usuario.desativar', v_alvo.email, 'sucesso', now());

  update public.perfis set desativado_em = now() where id = alvo_id;

  perform public.liberar_pessoa_do_setor(alvo_id, ator_id);
end;
$$;

CREATE OR REPLACE FUNCTION public.alterar_papel_usuario(alvo_id uuid, ator_id uuid, novo_papel public.papel) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_alvo public.perfis;
begin
  if novo_papel = 'admin' then
    raise exception 'papel invalido.';
  end if;

  select * into v_alvo from public.perfis where id = alvo_id for update;
  if not found then
    raise exception 'perfil inexistente.';
  end if;
  if not public.pode_sobre_pessoa(
    ator_id, case when novo_papel = 'lider_setor' then 'promover' else 'rebaixar' end,
    v_alvo.papel, v_alvo.setor, alvo_id
  ) then
    raise exception 'acao_nao_permitida' using errcode = '42501';
  end if;
  if v_alvo.desativado_em is not null then
    raise exception 'alvo nao pode mudar de papel.';
  end if;
  if v_alvo.papel = novo_papel then
    return;
  end if;

  if exists (
    select 1 from public.cliente_responsaveis where responsavel_id = alvo_id
  ) then
    raise exception 'responsavel_com_clientes';
  end if;

  begin
    update public.perfis set papel = novo_papel where id = alvo_id;
  exception when unique_violation then
    raise exception 'setor_com_lider';
  end;

  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
  values (
    gen_random_uuid(), ator_id, v_alvo.setor,
    case when novo_papel = 'lider_setor' then 'usuario.promover' else 'usuario.rebaixar' end,
    v_alvo.email, 'sucesso', now()
  );
end;
$$;

COMMIT;
