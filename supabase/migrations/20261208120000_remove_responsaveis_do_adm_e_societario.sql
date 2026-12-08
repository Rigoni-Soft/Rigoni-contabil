BEGIN;

CREATE TEMP TABLE responsaveis_removidos ON COMMIT DROP AS
SELECT cliente_id, setor, responsavel_id
  FROM public.cliente_responsaveis
 WHERE setor IN ('administrativo', 'societario');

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
