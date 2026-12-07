BEGIN;

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

CREATE FUNCTION public.sem_acento(texto text) RETURNS text
    LANGUAGE sql STABLE STRICT PARALLEL SAFE
    AS $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, texto);
$$;
REVOKE ALL ON FUNCTION public.sem_acento(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sem_acento(text) TO authenticated, service_role;

COMMIT;
