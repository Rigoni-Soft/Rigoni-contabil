BEGIN;

-- O parser de URL trata "\" como "/": sem barrá-la, o link assinado sai da pasta do Cliente.
CREATE OR REPLACE FUNCTION public.proteger_caminho_da_alteracao_contratual() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.arquivo_caminho !~ ('^' || new.cliente_id::text || '/alteracoes-contratuais/[^/\\]+$') then
    raise exception 'O arquivo da alteração contratual não pertence a este Cliente.' using errcode = '23514';
  end if;
  return new;
end;
$$;

COMMIT;
