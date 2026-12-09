BEGIN;

CREATE FUNCTION public.busca_texto(public.perfis) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$ select public.sem_acento($1.nome) $$;
REVOKE ALL ON FUNCTION public.busca_texto(public.perfis) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.busca_texto(public.perfis) TO authenticated, service_role;

COMMIT;
