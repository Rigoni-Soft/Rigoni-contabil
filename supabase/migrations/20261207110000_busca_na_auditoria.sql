BEGIN;

CREATE FUNCTION public.busca_acao(public.registros_auditoria) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$ select public.sem_acento($1.acao) $$;
REVOKE ALL ON FUNCTION public.busca_acao(public.registros_auditoria) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.busca_acao(public.registros_auditoria) TO authenticated, service_role;

CREATE FUNCTION public.busca_alvo(public.registros_auditoria) RETURNS text
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$ select public.sem_acento($1.alvo) $$;
REVOKE ALL ON FUNCTION public.busca_alvo(public.registros_auditoria) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.busca_alvo(public.registros_auditoria) TO authenticated, service_role;

COMMIT;
