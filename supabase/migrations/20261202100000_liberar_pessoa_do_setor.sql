BEGIN;

-- Sair do Setor solta o trabalho por uma só função (ADR 0015): desativar a usa hoje; mover e
-- promover entre Setores a reutilizam. Quem chama grava antes o que mudou no perfil, quando isso
-- muda quem pode receber a espera (ex.: `desativado_em`).
CREATE FUNCTION public.liberar_pessoa_do_setor(
    alvo_id uuid, ator_id uuid,
    OUT clientes_soltos integer, OUT atendimentos_devolvidos integer)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_alvo public.perfis;
begin
  select * into v_alvo from public.perfis where id = alvo_id for update;
  if not found then
    raise exception 'perfil inexistente.';
  end if;
  if not exists (select 1 from public.perfis where id = ator_id) then
    raise exception 'ator inexistente.';
  end if;

  -- A marca cala o gatilho de auditoria de Responsável: o Registro é o daqui, com o ator certo.
  perform set_config('rigoni.removendo_responsavel_por_desativacao', 'on', true);
  with removidos as (
    delete from public.cliente_responsaveis
    where responsavel_id = alvo_id
    returning cliente_id
  ), auditados as (
    insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
    select gen_random_uuid(), ator_id, v_alvo.setor, 'cliente.remover-responsavel', c.cnpj, 'sucesso', now()
    from removidos r
    join public.clientes c on c.id = r.cliente_id
  )
  select count(distinct cliente_id) into clientes_soltos from removidos;
  perform set_config('rigoni.removendo_responsavel_por_desativacao', 'off', true);

  with devolvidos as (
    update public.atendimentos a
    set funcionario_id = null,
        fila_funcionario_id = public.destinatario_da_espera(a.cliente_id, a.setor),
        assumido_em = null,
        fila_desde = case
          when a.funcionario_id = alvo_id then clock_timestamp()
          else coalesce(a.fila_desde, a.criado_em)
        end
    where a.status = 'em_andamento'
      and (a.funcionario_id = alvo_id or a.fila_funcionario_id = alvo_id)
    returning a.id
  ), auditados as (
    insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
    select gen_random_uuid(), ator_id, v_alvo.setor, 'atendimento.devolver-fila', d.id::text, 'sucesso', now()
    from devolvidos d
  )
  select count(*) into atendimentos_devolvidos from devolvidos;
end;
$$;
REVOKE ALL ON FUNCTION public.liberar_pessoa_do_setor(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.liberar_pessoa_do_setor(uuid, uuid) TO service_role;

-- As mesmas contagens, sem alterar nada: o modal de confirmação as mostra antes. Sem nomes.
CREATE FUNCTION public.contar_trabalho_da_pessoa(
    alvo_id uuid,
    OUT clientes_soltos integer, OUT atendimentos_devolvidos integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select
    (select count(distinct r.cliente_id)::integer from public.cliente_responsaveis r
      where r.responsavel_id = alvo_id),
    (select count(*)::integer from public.atendimentos a
      where a.status = 'em_andamento'
        and (a.funcionario_id = alvo_id or a.fila_funcionario_id = alvo_id));
$$;
REVOKE ALL ON FUNCTION public.contar_trabalho_da_pessoa(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.contar_trabalho_da_pessoa(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.desativar_usuario(alvo_id uuid, ator_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_alvo public.perfis;
  v_ator public.perfis;
begin
  select * into v_alvo from public.perfis where id = alvo_id for update;
  if not found then
    raise exception 'perfil inexistente.';
  end if;
  if v_alvo.desativado_em is not null then
    return;
  end if;

  select * into v_ator from public.perfis where id = ator_id;
  if not found then
    raise exception 'ator inexistente.';
  end if;

  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
  values (gen_random_uuid(), v_ator.id, v_alvo.setor, 'usuario.desativar', v_alvo.email, 'sucesso', now());

  update public.perfis set desativado_em = now() where id = alvo_id;

  perform public.liberar_pessoa_do_setor(alvo_id, v_ator.id);
end;
$$;

COMMIT;
