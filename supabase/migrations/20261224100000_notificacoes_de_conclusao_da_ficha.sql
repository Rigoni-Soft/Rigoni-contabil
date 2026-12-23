BEGIN;

ALTER TABLE public.notificacoes ADD COLUMN dados jsonb;

ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada',
    'formulario_link_gerado', 'formulario_enviado_pelo_prospect', 'formulario_enviado_ao_adm',
    'formulario_para_confirmar', 'formulario_confirmado', 'formulario_devolvido',
    'formulario_cancelamento_pedido', 'formulario_cancelamento_anuido',
    'formulario_cancelamento_negado', 'cliente_baixado', 'regime_alterado'));

CREATE FUNCTION public.notificar_conclusao_da_ficha(p_ficha_id uuid, p_ator_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas;
  v_cliente public.clientes;
  v_tipo text;
  v_dados jsonb;
begin
  select * into v_ficha from public.fichas where id = p_ficha_id and estado = 'concluida';
  if not found then
    return;
  end if;
  select * into v_cliente from public.clientes where id = v_ficha.cliente_id;
  if not found then
    return;
  end if;
  v_dados := jsonb_build_object('razaoSocial', v_cliente.empresa, 'cnpj', v_cliente.cnpj);

  if v_ficha.tipo in ('abertura', 'transferencia') then
    update public.notificacoes
       set dados = v_dados || jsonb_strip_nulls(jsonb_build_object(
             'origem', v_ficha.tipo, 'regime', v_cliente.regime,
             'dataDeInicio', v_cliente.data_inicio_responsabilidade,
             'telefone', nullif(v_cliente.telefone, ''), 'email', nullif(v_cliente.email, ''),
             'escritorioAntigo', nullif(v_cliente.escritorio_antigo, '')))
     where tipo = 'novo_cliente' and cliente_id = v_cliente.id;
    return;
  end if;

  if v_ficha.tipo = 'baixa' then
    v_tipo := 'cliente_baixado';
    v_dados := v_dados || jsonb_build_object('dataDeFim', v_cliente.data_fim_responsabilidade);
  elsif v_ficha.regime_anterior is distinct from v_cliente.regime::text then
    v_tipo := 'regime_alterado';
    v_dados := v_dados || jsonb_build_object(
      'regimeAnterior', v_ficha.regime_anterior, 'regimeNovo', v_cliente.regime);
  else
    return;
  end if;

  insert into public.notificacoes (destinatario_id, tipo, cliente_id, ficha_id, dados)
  select p.id, v_tipo, v_cliente.id, p_ficha_id, v_dados
    from public.perfis p
    join public.setores s on s.slug = p.setor
   where s.ativo and not s.recepcao and p.papel <> 'admin'
     and p.desativado_em is null and p.banido_em is null
     and p.id is distinct from p_ator_id
     and (p.papel = 'lider_setor' or exists (
           select 1 from public.cliente_responsaveis r
            where r.cliente_id = v_cliente.id and r.setor = p.setor and r.responsavel_id = p.id));
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_conclusao_da_ficha(uuid, uuid)
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notificar_ficha(p_ficha_id uuid) RETURNS void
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
    if v_evento.evento = 'concluida' then
      perform public.notificar_conclusao_da_ficha(p_ficha_id, v_evento.ator_id);
      continue;
    end if;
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

COMMIT;
