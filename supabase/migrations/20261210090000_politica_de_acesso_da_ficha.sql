-- Espelho no banco da matriz da Ficha (ADR 0026, emenda de 2026-12-10): a regra nasce em
-- src/shared/kernel/acesso-ao-cliente.ts e esta função a repete para as políticas das tabelas
-- que os tickets seguintes criam. A paridade é conferida por
-- acesso-da-ficha-paridade.repository.test.ts. Nenhuma tabela nem política muda aqui: o
-- `criar_cliente` do Admin segue até a Ficha substituí-lo.
BEGIN;

CREATE FUNCTION public.pode_acao_da_ficha(p_acao text, p_delegado boolean DEFAULT false)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  with regras(acao, papel, setores, so_delegado, liberados) as (
    select a, 'admin', null::text[], false, null::text[]
      from unnest(array[
        'ver_ficha', 'criar_ficha_de_abertura', 'criar_ficha_de_transferencia',
        'criar_ficha_de_alteracao', 'criar_ficha_de_baixa', 'preencher_ficha', 'completar_ficha',
        'confirmar_ficha', 'devolver_ficha', 'delegar_ficha', 'cancelar_ficha',
        'pedir_cancelamento_da_ficha', 'ver_valores_da_ficha', 'gerar_link_da_ficha'
      ]) a
    union all
    select a, p, array['administrativo'], false, null::text[]
      from unnest(array[
        'criar_ficha_de_abertura', 'criar_ficha_de_transferencia', 'completar_ficha',
        'cancelar_ficha', 'ver_valores_da_ficha', 'gerar_link_da_ficha'
      ]) a, unnest(array['lider_setor', 'funcionario']) p
    union all
    select a, p, array['administrativo', 'societario'], false, null::text[]
      from unnest(array[
        'ver_ficha', 'criar_ficha_de_alteracao', 'criar_ficha_de_baixa', 'preencher_ficha',
        'pedir_cancelamento_da_ficha'
      ]) a, unnest(array['lider_setor', 'funcionario']) p
    union all
    select a, p, array['societario'], false, null::text[]
      from unnest(array[
        'concluir_ficha', 'marcar_providencia', 'criar_cliente_pela_ficha', 'trocar_regime'
      ]) a, unnest(array['lider_setor', 'funcionario']) p
    union all
    select 'confirmar_ficha', 'lider_setor', array['administrativo', 'societario'], true, null::text[]
    union all
    select 'devolver_ficha', 'lider_setor', array['administrativo', 'societario'], true,
           array['societario']
    union all
    select 'devolver_ficha', 'funcionario', array['societario'], false, null::text[]
    union all
    select 'anuir_cancelamento_da_ficha', 'lider_setor', array['societario'], false, null::text[]
  )
  select public.acesso_liberado() and coalesce(bool_or(
    public.meu_setor() = any (coalesce(r.liberados, '{}'))
    or ((not r.so_delegado or coalesce(p_delegado, false))
        and (r.setores is null or public.meu_setor() = any (r.setores)))
  ), false)
  from regras r
  where r.acao = p_acao and r.papel = public.meu_papel()::text;
$$;

REVOKE ALL ON FUNCTION public.pode_acao_da_ficha(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_acao_da_ficha(text, boolean) TO authenticated, service_role;

-- A atividade (CNAE, anexos, Fator R) é lida por quem lê o Cliente nos Setores Simples Nacional,
-- Tributário, ADM e Societário, além do Admin (ADR 0025). O Funcionário do SN e do Tributário só
-- a lê dos Clientes de que é Responsável, regra que `pode_ver_cliente` já impõe.
CREATE FUNCTION public.pode_ver_atividade_do_cliente(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.pode_ver_cliente(p_cliente_id)
    and (public.meu_papel() = 'admin'
         or public.meu_setor() in ('simples_nacional', 'tributario', 'administrativo', 'societario'));
$$;

REVOKE ALL ON FUNCTION public.pode_ver_atividade_do_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_ver_atividade_do_cliente(uuid) TO authenticated, service_role;

COMMIT;
