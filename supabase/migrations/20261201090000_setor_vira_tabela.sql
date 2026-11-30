BEGIN;

-- ADR 0014: o Setor deixa de ser o enum setor_slug e vira linha da tabela setores.
-- Migration isolada: não muda comportamento. Os 9 Setores e seus slugs são os mesmos.

-- 1. Tabela setores (fonte única da lista) --------------------------------------------------------

CREATE FUNCTION public.nome_de_setor_normalizado(p_nome text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  select lower(translate(btrim(p_nome),
    'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
    'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'));
$$;
REVOKE ALL ON FUNCTION public.nome_de_setor_normalizado(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.nome_de_setor_normalizado(text) TO authenticated, service_role;

CREATE TABLE public.setores (
    slug text NOT NULL,
    nome text NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    recepcao boolean DEFAULT false NOT NULL,
    CONSTRAINT setores_pkey PRIMARY KEY (slug),
    CONSTRAINT setores_slug_check CHECK (slug ~ '^[a-z][a-z0-9_]*$'),
    CONSTRAINT setores_nome_check CHECK (btrim(nome) <> ''),
    CONSTRAINT setores_recepcao_ativa_check CHECK (NOT recepcao OR ativo)
);
CREATE UNIQUE INDEX setores_nome_unico ON public.setores (public.nome_de_setor_normalizado(nome));
CREATE UNIQUE INDEX setores_uma_recepcao_ativa ON public.setores ((true)) WHERE recepcao AND ativo;

INSERT INTO public.setores (slug, nome, recepcao)
SELECT slug, rotulo, slug = 'recepcao'
  FROM public.setores_de_contato
 WHERE slug <> 'ura'
 ORDER BY slug;

ALTER TABLE public.setores ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.setores FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.setores TO authenticated;
GRANT ALL ON TABLE public.setores TO service_role;
CREATE POLICY setores_select ON public.setores FOR SELECT TO authenticated USING (true);

CREATE FUNCTION public.setor_e_recepcao(p_setor text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.setores where slug = p_setor and recepcao and ativo);
$$;
REVOKE ALL ON FUNCTION public.setor_e_recepcao(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.setor_e_recepcao(text) TO authenticated, service_role;

-- 2. setores_de_contato deixa de ser tabela (vira view no fim) --------------------------------------

ALTER TABLE public.cliente_contato_setores DROP CONSTRAINT cliente_contato_setores_setor_fkey;
DROP TABLE public.setores_de_contato;

-- 3. Guarda o que o DROP/ALTER vai levar junto: policies e permissões das funções -------------------

CREATE TEMP TABLE _policies_setor AS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
  FROM pg_policies
 WHERE schemaname = 'public'
   AND (coalesce(qual, '') ~ 'setor|dono_do_novo_contato' OR coalesce(with_check, '') ~ 'setor|dono_do_novo_contato');

DO $$
declare
  r record;
begin
  for r in select * from _policies_setor loop
    execute format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

CREATE TEMP TABLE _funcoes_setor AS
SELECT p.oid AS oid_antigo, p.proname,
       (SELECT coalesce(jsonb_agg(jsonb_build_object('grantee', a.grantee, 'priv', a.privilege_type)), '[]'::jsonb)
          FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a) AS acl
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname = 'public'
   AND (pg_get_function_arguments(p.oid) ~ 'setor_slug'
        OR pg_get_function_result(p.oid) ~ 'setor_slug'
        OR p.prosrc ~ 'setor_slug');

-- 4. Colunas viram text com chave estrangeira para setores(slug) -------------------------------------

-- O gatilho que observa perfis.setor impede trocar o tipo da coluna: sai e volta.
CREATE TEMP TABLE _gatilho_perfis AS
SELECT pg_get_triggerdef(oid) AS def FROM pg_trigger WHERE tgname = 'perfis_lider_reconciliar_esperas' AND NOT tgisinternal;
DROP TRIGGER perfis_lider_reconciliar_esperas ON public.perfis;

ALTER TABLE public.destinos_de_envio DROP CONSTRAINT destinos_de_envio_tipo_fkey;

ALTER TABLE public.alertas_setor ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.atendimentos ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.cliente_contatos ALTER COLUMN dono_setor TYPE text USING dono_setor::text;
ALTER TABLE public.cliente_observacoes_setor ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.cliente_parcelamentos ALTER COLUMN setor DROP DEFAULT;
ALTER TABLE public.cliente_parcelamentos ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.cliente_parcelamentos ALTER COLUMN setor SET DEFAULT 'simples_nacional';
ALTER TABLE public.cliente_responsaveis ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.destinos_de_envio ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.perfis ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.registros_auditoria ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.tipos_de_envio_do_setor ALTER COLUMN setor TYPE text USING setor::text;
ALTER TABLE public.transferencias ALTER COLUMN setor_origem TYPE text USING setor_origem::text;
ALTER TABLE public.transferencias ALTER COLUMN setor_destino TYPE text USING setor_destino::text;

ALTER TABLE public.destinos_de_envio
    ADD CONSTRAINT destinos_de_envio_tipo_fkey FOREIGN KEY (setor, tipo) REFERENCES public.tipos_de_envio_do_setor(setor, tipo);

ALTER TABLE public.alertas_setor ADD CONSTRAINT alertas_setor_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.atendimentos ADD CONSTRAINT atendimentos_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.cliente_contatos ADD CONSTRAINT cliente_contatos_dono_setor_fkey FOREIGN KEY (dono_setor) REFERENCES public.setores(slug);
ALTER TABLE public.cliente_observacoes_setor ADD CONSTRAINT cliente_observacoes_setor_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.cliente_parcelamentos ADD CONSTRAINT cliente_parcelamentos_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.cliente_responsaveis ADD CONSTRAINT cliente_responsaveis_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.destinos_de_envio ADD CONSTRAINT destinos_de_envio_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.perfis ADD CONSTRAINT perfis_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.registros_auditoria ADD CONSTRAINT registros_auditoria_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.tipos_de_envio_do_setor ADD CONSTRAINT tipos_de_envio_do_setor_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);
ALTER TABLE public.transferencias ADD CONSTRAINT transferencias_setor_origem_fkey FOREIGN KEY (setor_origem) REFERENCES public.setores(slug);
ALTER TABLE public.transferencias ADD CONSTRAINT transferencias_setor_destino_fkey FOREIGN KEY (setor_destino) REFERENCES public.setores(slug);

DO $$
begin
  execute (select def from _gatilho_perfis);
end $$;
DROP TABLE _gatilho_perfis;

-- 5. Retipa as funções: parâmetros e retorno viram text ---------------------------------------------

DO $$
declare
  f record;
  v_def text;
  v_novo oid;
  g record;
  v_papel text;
begin
  for f in select * from _funcoes_setor loop
    v_def := regexp_replace(pg_get_functiondef(f.oid_antigo), '\m(public\.)?setor_slug\M', 'text', 'g');
    -- Só o corpo cita o enum (assinatura igual): CREATE OR REPLACE mantém gatilhos e permissões.
    if pg_get_function_arguments(f.oid_antigo) !~ 'setor_slug'
       and pg_get_function_result(f.oid_antigo) !~ 'setor_slug' then
      execute v_def;
      continue;
    end if;
    execute format('DROP FUNCTION %s', f.oid_antigo::regprocedure);
    execute v_def;
    select p.oid into v_novo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = f.proname;
    execute format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role', v_novo::regprocedure);
    for g in select * from jsonb_to_recordset(f.acl) as x(grantee oid, priv text) loop
      v_papel := case when g.grantee = 0 then 'PUBLIC' else quote_ident(pg_get_userbyid(g.grantee)) end;
      if g.grantee <> (select oid from pg_roles where rolname = 'postgres') then
        execute format('GRANT %s ON FUNCTION %s TO %s', g.priv, v_novo::regprocedure, v_papel);
      end if;
    end loop;
  end loop;
end $$;

-- 6. O enum some ---------------------------------------------------------------------------------------

DROP TYPE public.setor_slug;

-- 7. A recepção é atributo: a função substitui o literal nas funções que o usavam ----------------------

DO $$
declare
  t record;
  v_oid oid;
  v_def text;
begin
  for t in
    select * from (values
      ('destinatario_da_espera', E'p_setor = ''recepcao''', 'public.setor_e_recepcao(p_setor)'),
      ('reconciliar_esperas_sem_destinatario', E'p_setor = ''recepcao''', 'public.setor_e_recepcao(p_setor)'),
      ('pode_ver_cliente', E'public.meu_setor() is distinct from ''recepcao''', 'not public.setor_e_recepcao(public.meu_setor())'),
      ('assumir_atendimento', E'v_setor <> ''recepcao''', 'not public.setor_e_recepcao(v_setor)'),
      ('cadastrar_contato_ura', E'public.meu_setor() is distinct from ''recepcao''', 'not public.setor_e_recepcao(public.meu_setor())'),
      ('cadastrar_contato_ura', E'v_atendimento.setor <> ''recepcao''', 'not public.setor_e_recepcao(v_atendimento.setor)')
    ) as x(nome, de, para)
  loop
    select p.oid into v_oid
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = t.nome;
    v_def := pg_get_functiondef(v_oid);
    if position(t.de in v_def) = 0 then
      raise exception 'Trecho da recepção não encontrado em %: %', t.nome, t.de;
    end if;
    execute replace(v_def, t.de, t.para);
  end loop;
end $$;

-- 8. Policies voltam (com o cast do enum trocado por text) ----------------------------------------------

DO $$
declare
  r record;
begin
  for r in select * from _policies_setor loop
    execute format('CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s%s%s',
      r.policyname, r.schemaname, r.tablename, r.permissive, r.cmd,
      array_to_string(r.roles, ', '),
      case when r.qual is not null
           then ' USING (' || regexp_replace(r.qual, '::(public\.)?setor_slug', '::text', 'g') || ')' else '' end,
      case when r.with_check is not null
           then ' WITH CHECK (' || regexp_replace(r.with_check, '::(public\.)?setor_slug', '::text', 'g') || ')' else '' end);
  end loop;
end $$;

DROP TABLE _policies_setor;
DROP TABLE _funcoes_setor;

-- 9. setores_de_contato vira view: Setores ativos mais a URA ----------------------------------------------

CREATE VIEW public.setores_de_contato WITH (security_invoker = true) AS
    SELECT slug, nome AS rotulo, ativo FROM public.setores WHERE ativo
    UNION ALL
    SELECT 'ura'::text, 'URA'::text, true;
REVOKE ALL ON TABLE public.setores_de_contato FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.setores_de_contato TO authenticated;
GRANT ALL ON TABLE public.setores_de_contato TO service_role;

-- A chave estrangeira não aponta para view: um gatilho confere que o Setor do Contato existe.
CREATE FUNCTION public.cliente_contato_setores_validar() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.setor <> 'ura' and not exists (select 1 from public.setores where slug = new.setor) then
    raise exception 'Setor inexistente: %', new.setor using errcode = '23503';
  end if;
  return new;
end;
$$;
REVOKE ALL ON FUNCTION public.cliente_contato_setores_validar() FROM PUBLIC;
CREATE TRIGGER cliente_contato_setores_validar
    BEFORE INSERT OR UPDATE OF setor ON public.cliente_contato_setores
    FOR EACH ROW EXECUTE FUNCTION public.cliente_contato_setores_validar();

COMMIT;
