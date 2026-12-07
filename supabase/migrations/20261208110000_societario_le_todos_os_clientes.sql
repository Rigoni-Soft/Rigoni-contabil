BEGIN;

-- O Societário não tem Responsável por Cliente: lê todos e ninguém dele atribui.
CREATE OR REPLACE FUNCTION public.pode_ver_cliente(p_cliente_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  -- acesso_liberado(): primeiro acesso finalizado (ADR 0002).
  select public.acesso_liberado() and case
    when public.meu_papel() is null then false
    when public.meu_papel() = 'funcionario'
         and not public.setor_e_recepcao(public.meu_setor())
         and public.meu_setor() not in ('administrativo', 'societario')
      then public.sou_responsavel_do_cliente(p_cliente_id)
    else true
  end;
$$;

ALTER POLICY cliente_responsaveis_insert ON public.cliente_responsaveis
    WITH CHECK (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
                AND public.meu_setor() = setor
                AND public.meu_setor() NOT IN ('administrativo', 'societario'));
ALTER POLICY cliente_responsaveis_update ON public.cliente_responsaveis
    USING (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
           AND public.meu_setor() = setor
           AND public.meu_setor() NOT IN ('administrativo', 'societario'))
    WITH CHECK (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
                AND public.meu_setor() = setor
                AND public.meu_setor() NOT IN ('administrativo', 'societario'));
ALTER POLICY cliente_responsaveis_delete ON public.cliente_responsaveis
    USING (public.acesso_liberado() AND public.meu_papel() = 'lider_setor'
           AND public.meu_setor() = setor
           AND public.meu_setor() NOT IN ('administrativo', 'societario'));

COMMIT;
