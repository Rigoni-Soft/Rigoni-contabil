BEGIN;

-- Quem gere Setores e pessoas (ADR 0014 e 0015): Líder e Funcionário do Setor Administrativo,
-- com o acesso liberado. O Papel Admin não conta.
CREATE FUNCTION public.sou_do_adm() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.acesso_liberado()
     and coalesce(public.meu_setor() = 'administrativo'
                  and public.meu_papel() in ('lider_setor', 'funcionario'), false);
$$;
REVOKE ALL ON FUNCTION public.sou_do_adm() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sou_do_adm() TO authenticated, service_role;

CREATE FUNCTION public.listar_setores_do_adm()
    RETURNS TABLE (slug text, nome text, ativo boolean, recepcao boolean, lider text, pessoas_ativas integer)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not public.sou_do_adm() then
    raise exception 'Apenas o ADM lê a lista de Setores.' using errcode = '42501';
  end if;
  return query
    select s.slug, s.nome, s.ativo, s.recepcao, l.nome,
           (select count(*)::integer from public.perfis p
             where p.setor = s.slug and p.desativado_em is null)
      from public.setores s
      left join public.perfis l
        on l.setor = s.slug and l.papel = 'lider_setor' and l.desativado_em is null;
end;
$$;
REVOKE ALL ON FUNCTION public.listar_setores_do_adm() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.listar_setores_do_adm() TO authenticated, service_role;

COMMIT;
