BEGIN;

CREATE TABLE IF NOT EXISTS public.cliente_responsaveis_removidos (
    cliente_id uuid NOT NULL,
    setor text NOT NULL,
    responsavel_id uuid NOT NULL,
    removido_em timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE public.cliente_responsaveis_removidos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.cliente_responsaveis_removidos FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.cliente_responsaveis_removidos TO service_role;

CREATE TEMP TABLE responsaveis_removidos ON COMMIT DROP AS
SELECT cliente_id, setor, responsavel_id
  FROM public.cliente_responsaveis
 WHERE setor IN ('administrativo', 'societario');

INSERT INTO public.cliente_responsaveis_removidos (cliente_id, setor, responsavel_id)
SELECT cliente_id, setor, responsavel_id FROM responsaveis_removidos;

DELETE FROM public.cliente_responsaveis WHERE setor IN ('administrativo', 'societario');

INSERT INTO public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
SELECT gen_random_uuid(), '00000000-0000-0000-0000-000000000000', r.setor,
       'cliente.remover-responsavel', c.cnpj, 'sucesso', now()
  FROM responsaveis_removidos r
  JOIN public.clientes c ON c.id = r.cliente_id;

UPDATE public.atendimentos a
   SET fila_funcionario_id = public.destinatario_da_espera(a.cliente_id, a.setor)
  FROM responsaveis_removidos r
 WHERE a.status = 'em_andamento'
   AND a.funcionario_id IS NULL
   AND a.cliente_id = r.cliente_id
   AND a.setor = r.setor
   AND a.fila_funcionario_id = r.responsavel_id;

COMMIT;
