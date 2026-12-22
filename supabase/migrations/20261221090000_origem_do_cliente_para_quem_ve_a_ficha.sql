CREATE FUNCTION public.origem_do_cliente(p_cliente_id uuid)
    RETURNS TABLE(origem text, escritorio_antigo text, data_inicio_responsabilidade date,
                  data_fim_responsabilidade date)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select c.origem::text, c.escritorio_antigo, c.data_inicio_responsabilidade,
         c.data_fim_responsabilidade
    from public.clientes c
   where c.id = p_cliente_id
     and public.pode_acao_da_ficha('ver_ficha') and public.pode_ver_cliente(p_cliente_id)
$$;
REVOKE ALL ON FUNCTION public.origem_do_cliente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.origem_do_cliente(uuid) TO authenticated, service_role;
