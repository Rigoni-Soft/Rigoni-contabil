-- Andamento da rodada de lembrete e DAS: quem já foi atendido no dia. A rodada não cabe numa só
-- execução; a chave primária faz cada tarefa de um Cliente ser pega por uma única execução.
-- 'das' é separado: a guia marcada como pronta depois do atendimento ainda sai no mesmo dia.
CREATE TABLE public.lembretes_atendidos (
    dia date NOT NULL,
    cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
    tarefa text NOT NULL,
    atendido_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT lembretes_atendidos_pkey PRIMARY KEY (dia, tarefa, cliente_id),
    CONSTRAINT lembretes_atendidos_tarefa_check CHECK (tarefa IN ('rodada', 'das'))
);

ALTER TABLE public.lembretes_atendidos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lembretes_atendidos FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.lembretes_atendidos TO service_role;
