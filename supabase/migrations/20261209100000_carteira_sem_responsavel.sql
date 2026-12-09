BEGIN;

CREATE INDEX registros_auditoria_retirada_de_responsavel_idx
    ON public.registros_auditoria (alvo, setor, criado_em DESC)
    WHERE acao = 'cliente.remover-responsavel';

CREATE FUNCTION public.clientes_sem_responsavel(p_setor text) RETURNS SETOF public.clientes
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select c.*
    from public.clientes c
   where exists (
           select 1 from public.setores s
            where s.slug = p_setor and s.ativo and not s.recepcao
              and s.slug not in ('administrativo', 'societario')
         )
     and (p_setor <> 'simples_nacional' or c.regime in ('simples_nacional', 'mei'))
     and not exists (
           select 1 from public.cliente_responsaveis r
            where r.cliente_id = c.id and r.setor = p_setor
         );
$$;
REVOKE ALL ON FUNCTION public.clientes_sem_responsavel(text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.posso_ver_sem_responsavel(p_setor text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(
    public.acesso_liberado()
    and (public.meu_papel() = 'admin'
         or (public.meu_papel() = 'lider_setor' and public.meu_setor() = p_setor)),
    false);
$$;
REVOKE ALL ON FUNCTION public.posso_ver_sem_responsavel(text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.contar_sem_responsavel(p_setor text) RETURNS integer
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.posso_ver_sem_responsavel(p_setor) then
    raise exception 'acao_nao_permitida' using errcode = '42501';
  end if;
  return (select count(*)::integer from public.clientes_sem_responsavel(p_setor));
end;
$$;
REVOKE ALL ON FUNCTION public.contar_sem_responsavel(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.contar_sem_responsavel(text) TO authenticated;

CREATE FUNCTION public.pagina_sem_responsavel(p_setor text, p_pagina integer, p_tamanho integer)
    RETURNS TABLE (
      cliente_id uuid, empresa text, cnpj text,
      sem_responsavel_desde timestamptz, retirado_por uuid)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.posso_ver_sem_responsavel(p_setor) then
    raise exception 'acao_nao_permitida' using errcode = '42501';
  end if;
  return query
    select c.id, c.empresa, c.cnpj, retirada.criado_em, retirada.ator
      from public.clientes_sem_responsavel(p_setor) c
      left join lateral (
        select a.criado_em, a.ator
          from public.registros_auditoria a
         where a.acao = 'cliente.remover-responsavel' and a.resultado = 'sucesso'
           and a.alvo = c.cnpj and a.setor = p_setor
         order by a.criado_em desc
         limit 1
      ) retirada on true
     order by c.empresa, c.id
     limit least(greatest(p_tamanho, 1), 100)
    offset (greatest(p_pagina, 1) - 1) * least(greatest(p_tamanho, 1), 100);
end;
$$;
REVOKE ALL ON FUNCTION public.pagina_sem_responsavel(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pagina_sem_responsavel(text, integer, integer) TO authenticated;

CREATE FUNCTION public.setores_sem_responsavel(p_cliente_id uuid) RETURNS SETOF text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select s.slug
    from public.setores s
   where public.posso_ver_sem_responsavel(s.slug)
     and exists (
           select 1 from public.clientes_sem_responsavel(s.slug) c where c.id = p_cliente_id
         )
   order by s.nome;
$$;
REVOKE ALL ON FUNCTION public.setores_sem_responsavel(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.setores_sem_responsavel(uuid) TO authenticated;

CREATE FUNCTION public.nomes_de_atores(p_ids uuid[]) RETURNS TABLE (id uuid, nome text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select p.id, p.nome
    from public.perfis p
   where p.id = any (p_ids)
     and public.acesso_liberado()
     and public.meu_papel() in ('admin', 'lider_setor')
     and (public.meu_papel() = 'admin'
          or p.id = auth.uid()
          or p.setor = public.meu_setor()
          or p.setor = 'administrativo'
          or p.papel = 'admin');
$$;
REVOKE ALL ON FUNCTION public.nomes_de_atores(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nomes_de_atores(uuid[]) TO authenticated;

COMMIT;
