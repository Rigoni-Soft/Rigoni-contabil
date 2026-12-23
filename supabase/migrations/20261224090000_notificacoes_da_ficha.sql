BEGIN;

ALTER TABLE public.ficha_linha_do_tempo
    ADD COLUMN notificada_em timestamp with time zone DEFAULT now();
ALTER TABLE public.ficha_linha_do_tempo ALTER COLUMN notificada_em DROP DEFAULT;

ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada',
    'formulario_link_gerado', 'formulario_enviado_pelo_prospect', 'formulario_enviado_ao_adm',
    'formulario_para_confirmar', 'formulario_confirmado', 'formulario_devolvido',
    'formulario_cancelamento_pedido', 'formulario_cancelamento_anuido',
    'formulario_cancelamento_negado'));
ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_cliente_do_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_cliente_do_tipo_check CHECK (
    cliente_id IS NOT NULL
    OR tipo IN ('resumo_de_atribuicao', 'resumo_de_retirada')
    OR tipo LIKE 'formulario\_%');

DROP TRIGGER ficha_linha_do_tempo_notificar_devolucao ON public.ficha_linha_do_tempo;
DROP TRIGGER ficha_linha_do_tempo_notificar_confirmacao ON public.ficha_linha_do_tempo;
DROP FUNCTION public.notificar_formulario_devolvido();
DROP FUNCTION public.notificar_formulario_confirmado();

CREATE FUNCTION public.notificar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_evento record;
  v_descricao text;
  v_delegado uuid;
  v_tipo text;
  v_grupos text[];
begin
  select case f.tipo
           when 'abertura' then 'Abertura de empresa'
           when 'transferencia' then 'Transferência'
           when 'alteracao' then 'Alteração'
           else 'Baixa'
         end || coalesce(': ' || nullif(btrim(e.dados -> 'razaoSocial' ->> 0), ''), ''),
         f.delegado_id
    into v_descricao, v_delegado
    from public.fichas f
    left join public.ficha_passos e on e.ficha_id = f.id and e.passo = 'empresa'
   where f.id = p_ficha_id;

  for v_evento in
    update public.ficha_linha_do_tempo
       set notificada_em = now()
     where ficha_id = p_ficha_id and notificada_em is null
       and ator_id is not distinct from auth.uid()
    returning evento, ator_id, ator_nome, motivo
  loop
    v_tipo := case v_evento.evento
      when 'link_gerado' then 'formulario_link_gerado'
      when 'enviada_pelo_prospect' then 'formulario_enviado_pelo_prospect'
      when 'enviada_ao_adm' then 'formulario_enviado_ao_adm'
      when 'enviada' then 'formulario_para_confirmar'
      when 'confirmada' then 'formulario_confirmado'
      when 'devolvida' then 'formulario_devolvido'
      when 'cancelamento_pedido' then 'formulario_cancelamento_pedido'
      when 'cancelamento_anuido' then 'formulario_cancelamento_anuido'
      when 'cancelamento_negado' then 'formulario_cancelamento_negado'
    end;
    continue when v_tipo is null;

    v_grupos := case v_tipo
      when 'formulario_enviado_ao_adm' then array['administrativo']
      when 'formulario_para_confirmar' then array['admin']
      when 'formulario_confirmado' then array['societario', 'administrativo']
      when 'formulario_cancelamento_pedido' then array['societario']
      when 'formulario_devolvido' then
        case when exists (select 1 from public.perfis a
                           where a.id = v_evento.ator_id and a.setor = 'societario')
             then array['administrativo', 'admin']
             else array['administrativo'] end
      else array['administrativo', 'admin']
    end;

    insert into public.notificacoes (destinatario_id, tipo, ficha_id, mensagem)
    select p.id, v_tipo, p_ficha_id,
           case v_tipo
             when 'formulario_devolvido' then v_evento.motivo
             when 'formulario_link_gerado' then v_descricao || ' (por ' || v_evento.ator_nome || ')'
             else v_descricao
           end
      from public.perfis p
     where p.desativado_em is null and p.banido_em is null
       and p.id is distinct from v_evento.ator_id
       and (case when p.papel = 'admin' then 'admin' else p.setor end = any (v_grupos)
            or (v_tipo = 'formulario_para_confirmar' and p.id = v_delegado));
  end loop;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notificar_ficha(uuid) TO authenticated, service_role;

COMMIT;
