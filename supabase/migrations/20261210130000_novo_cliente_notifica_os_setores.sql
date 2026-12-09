BEGIN;

-- Setor responsável por cada Regime: dado, não regra no código (#445).
CREATE TABLE public.regime_setor (
    regime public.regime NOT NULL,
    setor text NOT NULL,
    CONSTRAINT regime_setor_pkey PRIMARY KEY (regime),
    CONSTRAINT regime_setor_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug)
);
INSERT INTO public.regime_setor (regime, setor) VALUES
    ('simples_nacional', 'simples_nacional'),
    ('mei', 'simples_nacional'),
    ('lucro_presumido', 'tributario'),
    ('lucro_real', 'tributario');
ALTER TABLE public.regime_setor ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.regime_setor FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.regime_setor TO service_role;

-- A notificação carrega o Regime do Cliente e o Setor do destinatário.
ALTER TABLE public.notificacoes ADD COLUMN regime public.regime;
ALTER TABLE public.notificacoes ADD COLUMN setor text;
ALTER TABLE public.notificacoes
    ADD CONSTRAINT notificacoes_setor_fkey FOREIGN KEY (setor) REFERENCES public.setores(slug);

DROP FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid);
CREATE FUNCTION public.notificar(
    p_tipo text,
    p_cliente_id uuid DEFAULT NULL,
    p_setor text DEFAULT NULL,
    p_alteracao_id uuid DEFAULT NULL,
    p_alteracao_numero integer DEFAULT NULL,
    p_mensagem text DEFAULT NULL,
    p_destinatario_id uuid DEFAULT NULL,
    p_regime public.regime DEFAULT NULL
) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if p_tipo not in ('novo_cliente', 'nova_alteracao', 'sem_meio_de_envio', 'responsavel_atribuido',
                    'responsavel_retirado', 'resumo_de_atribuicao', 'resumo_de_retirada') then
    raise exception 'tipo de notificação desconhecido: %', p_tipo using errcode = '22023';
  end if;

  insert into public.notificacoes
    (destinatario_id, tipo, cliente_id, alteracao_id, alteracao_numero, mensagem, regime, setor)
  select d.id, p_tipo, p_cliente_id, p_alteracao_id, p_alteracao_numero, p_mensagem,
         case when p_tipo = 'novo_cliente' then p_regime end,
         case when p_tipo = 'novo_cliente' then d.setor end
    from (
      select p.id, p.setor from public.perfis p
       where p_tipo = 'novo_cliente'
         and p.papel = 'lider_setor' and p.desativado_em is null
         and p.setor in (
           select rs.setor from public.regime_setor rs where rs.regime = p_regime
           union
           select unnest(array['rh', 'contabil', 'societario', 'condominios', 'financeiro', 'administrativo'])
         )
      union
      select p.id, p.setor from public.perfis p
       where p_tipo in ('nova_alteracao', 'sem_meio_de_envio', 'responsavel_retirado')
         and p.setor = p_setor and p.papel = 'lider_setor' and p.desativado_em is null
      union
      select p.id, p.setor from public.cliente_responsaveis r
        join public.perfis p on p.id = r.responsavel_id
       where p_tipo in ('nova_alteracao', 'sem_meio_de_envio', 'responsavel_atribuido')
         and r.cliente_id = p_cliente_id and r.setor = p_setor and p.desativado_em is null
      union
      select p.id, p.setor from public.perfis p
       where p_tipo in ('resumo_de_atribuicao', 'resumo_de_retirada')
         and p.id = p_destinatario_id and p.desativado_em is null
    ) d;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid, public.regime)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid, public.regime)
    TO service_role;

-- O gatilho do nascimento do Cadastro operacional SN deixa de avisar; passa a ser o INSERT em clientes.
DROP TRIGGER cliente_cadastro_operacional_avisar_novo ON public.cliente_cadastro_operacional_sn;
DROP FUNCTION public.notificar_novo_cliente_sn();

CREATE FUNCTION public.notificar_novo_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.notificar('novo_cliente', new.id, p_regime => new.regime);
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_novo_cliente() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_novo_cliente() TO service_role;

CREATE TRIGGER clientes_notificar_novo AFTER INSERT ON public.clientes
    FOR EACH ROW EXECUTE FUNCTION public.notificar_novo_cliente();

COMMIT;
