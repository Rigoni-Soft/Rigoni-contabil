BEGIN;

ALTER TABLE public.atendimento_sessoes DROP CONSTRAINT atendimento_sessoes_etapa_check;
ALTER TABLE public.atendimento_sessoes ADD CONSTRAINT atendimento_sessoes_etapa_check
    CHECK (etapa = ANY (ARRAY['tipo_documento'::text, 'alteracao'::text, 'ja_cliente'::text, 'cnpj'::text, 'cnpj_nova_tentativa'::text, 'setor'::text, 'menu'::text]));

ALTER TABLE public.atendimento_sessoes DROP CONSTRAINT atendimento_sessoes_pagina_etapa_check;
ALTER TABLE public.atendimento_sessoes ADD CONSTRAINT atendimento_sessoes_pagina_etapa_check
    CHECK ((etapa = ANY (ARRAY['alteracao'::text, 'setor'::text, 'menu'::text])) = (pagina IS NOT NULL));

COMMIT;
