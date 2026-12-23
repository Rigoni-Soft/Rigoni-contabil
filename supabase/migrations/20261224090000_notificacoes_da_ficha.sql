BEGIN;

ALTER TABLE public.ficha_linha_do_tempo
    ADD COLUMN notificada_em timestamp with time zone DEFAULT now();
ALTER TABLE public.ficha_linha_do_tempo ALTER COLUMN notificada_em DROP DEFAULT;

ALTER TABLE public.notificacoes ADD COLUMN dados jsonb;

ALTER TABLE public.ficha_links ADD COLUMN expiracao_notificada_em timestamp with time zone;
UPDATE public.ficha_links SET expiracao_notificada_em = now() WHERE expira_em <= now();

CREATE TABLE public.ficha_notificacoes_de_prazo (
    ficha_id uuid NOT NULL,
    chave text NOT NULL,
    marco text NOT NULL,
    prazo date NOT NULL,
    notificado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_notificacoes_de_prazo_pkey PRIMARY KEY (ficha_id, chave, marco, prazo),
    CONSTRAINT ficha_notificacoes_de_prazo_marco_check CHECK (marco IN ('a_vencer', 'vencida')),
    CONSTRAINT ficha_notificacoes_de_prazo_ficha_fkey
        FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE
);
ALTER TABLE public.ficha_notificacoes_de_prazo ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_notificacoes_de_prazo FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ficha_notificacoes_de_prazo TO service_role;

GRANT EXECUTE ON FUNCTION public.providencias_em_aberto_base() TO service_role;

ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada',
    'formulario_link_gerado', 'formulario_enviado_pelo_prospect', 'formulario_enviado_ao_adm',
    'formulario_para_confirmar', 'formulario_confirmado', 'formulario_devolvido',
    'formulario_cancelamento_pedido', 'formulario_cancelamento_anuido',
    'formulario_cancelamento_negado', 'cliente_baixado', 'regime_alterado',
    'formulario_link_expirado', 'providencia_a_vencer', 'providencia_vencida'));
ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_cliente_do_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_cliente_do_tipo_check CHECK (
    cliente_id IS NOT NULL
    OR tipo IN ('resumo_de_atribuicao', 'resumo_de_retirada')
    OR tipo LIKE 'formulario\_%'
    OR tipo LIKE 'providencia\_%');

DROP TRIGGER ficha_linha_do_tempo_notificar_devolucao ON public.ficha_linha_do_tempo;
DROP TRIGGER ficha_linha_do_tempo_notificar_confirmacao ON public.ficha_linha_do_tempo;
DROP FUNCTION public.notificar_formulario_devolvido();
DROP FUNCTION public.notificar_formulario_confirmado();

DROP FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid, public.regime);
CREATE FUNCTION public.notificar(
    p_tipo text,
    p_cliente_id uuid DEFAULT NULL,
    p_setor text DEFAULT NULL,
    p_alteracao_id uuid DEFAULT NULL,
    p_alteracao_numero integer DEFAULT NULL,
    p_mensagem text DEFAULT NULL,
    p_destinatario_id uuid DEFAULT NULL,
    p_regime public.regime DEFAULT NULL,
    p_ficha_id uuid DEFAULT NULL,
    p_dados jsonb DEFAULT NULL,
    p_ator_id uuid DEFAULT NULL
) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_grupos text[];
  v_delegado uuid;
begin
  if p_tipo not in ('novo_cliente', 'nova_alteracao', 'sem_meio_de_envio', 'responsavel_atribuido',
                    'responsavel_retirado', 'resumo_de_atribuicao', 'resumo_de_retirada',
                    'formulario_link_gerado', 'formulario_enviado_pelo_prospect',
                    'formulario_enviado_ao_adm', 'formulario_para_confirmar',
                    'formulario_confirmado', 'formulario_devolvido',
                    'formulario_cancelamento_pedido', 'formulario_cancelamento_anuido',
                    'formulario_cancelamento_negado', 'formulario_link_expirado',
                    'cliente_baixado', 'regime_alterado',
                    'providencia_a_vencer', 'providencia_vencida') then
    raise exception 'tipo de notificação desconhecido: %', p_tipo using errcode = '22023';
  end if;

  v_grupos := case
    when p_tipo in ('formulario_enviado_ao_adm', 'formulario_link_expirado')
      then array['administrativo']
    when p_tipo = 'formulario_para_confirmar' then array['admin']
    when p_tipo = 'formulario_confirmado' then array['societario', 'administrativo']
    when p_tipo = 'formulario_cancelamento_pedido' then array['societario']
    when p_tipo = 'formulario_devolvido' and not exists (
           select 1 from public.perfis a where a.id = p_ator_id and a.setor = 'societario')
      then array['administrativo']
    when p_tipo like 'formulario\_%' then array['administrativo', 'admin']
  end;
  if p_tipo = 'formulario_para_confirmar' then
    select f.delegado_id into v_delegado from public.fichas f where f.id = p_ficha_id;
  end if;

  insert into public.notificacoes
    (destinatario_id, tipo, cliente_id, alteracao_id, alteracao_numero, mensagem, regime, setor,
     ficha_id, dados)
  select d.id, p_tipo, p_cliente_id, p_alteracao_id, p_alteracao_numero, p_mensagem,
         case when p_tipo = 'novo_cliente' then p_regime end,
         case when p_tipo = 'novo_cliente' then d.setor end,
         p_ficha_id, p_dados
    from (
      select p.id, p.setor from public.perfis p
       where p_tipo = 'novo_cliente'
         and p.papel = 'lider_setor' and p.desativado_em is null
         and p.setor in (
           select s.slug from public.setores s
            where s.ativo and not s.recepcao
              and (s.slug not in (select rs.setor from public.regime_setor rs)
                   or s.slug in (select rs.setor from public.regime_setor rs
                                  where rs.regime = p_regime)))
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
      union
      select p.id, p.setor from public.perfis p
       where p_tipo like 'formulario\_%'
         and p.desativado_em is null and p.banido_em is null
         and p.id is distinct from p_ator_id
         and (case when p.papel = 'admin' then 'admin' else p.setor end = any (v_grupos)
              or p.id = v_delegado)
      union
      select p.id, p.setor from public.perfis p
       where p_tipo in ('providencia_a_vencer', 'providencia_vencida')
         and p.setor = 'societario' and p.papel = 'lider_setor'
         and p.desativado_em is null and p.banido_em is null
      union
      select p.id, p.setor from public.perfis p
        join public.setores s on s.slug = p.setor
       where p_tipo in ('cliente_baixado', 'regime_alterado')
         and s.ativo and not s.recepcao and p.papel <> 'admin'
         and p.desativado_em is null and p.banido_em is null
         and p.id is distinct from p_ator_id
         and (p.papel = 'lider_setor' or exists (
               select 1 from public.cliente_responsaveis r
                where r.cliente_id = p_cliente_id and r.setor = p.setor
                  and r.responsavel_id = p.id))
    ) d;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid, public.regime,
    uuid, jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid,
    public.regime, uuid, jsonb, uuid) TO service_role;

CREATE FUNCTION public.descricao_da_ficha(p_ficha_id uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select case f.tipo
           when 'abertura' then 'Abertura de empresa'
           when 'transferencia' then 'Transferência'
           when 'alteracao' then 'Alteração'
           else 'Baixa'
         end || coalesce(': ' || nullif(btrim(e.dados -> 'razaoSocial' ->> 0), ''), '')
    from public.fichas f
    left join public.ficha_passos e on e.ficha_id = f.id and e.passo = 'empresa'
   where f.id = p_ficha_id
$$;
REVOKE ALL ON FUNCTION public.descricao_da_ficha(uuid) FROM PUBLIC, anon, authenticated;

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

  perform public.notificar(v_tipo, v_cliente.id, p_ficha_id => p_ficha_id, p_dados => v_dados,
                           p_ator_id => p_ator_id);
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_conclusao_da_ficha(uuid, uuid)
    FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.notificar_eventos_da_ficha(p_ficha_id uuid, p_de_qualquer_ator boolean)
    RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_evento record;
  v_descricao text := public.descricao_da_ficha(p_ficha_id);
  v_tipo text;
  v_eventos integer := 0;
begin
  for v_evento in
    update public.ficha_linha_do_tempo
       set notificada_em = now()
     where ficha_id = p_ficha_id and notificada_em is null
       and (p_de_qualquer_ator or ator_id is not distinct from auth.uid())
    returning evento, ator_id, ator_nome, motivo
  loop
    v_eventos := v_eventos + 1;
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

    perform public.notificar(
      v_tipo,
      p_mensagem => case v_tipo
        when 'formulario_devolvido' then v_descricao || '. Motivo: ' || v_evento.motivo
        when 'formulario_link_gerado' then v_descricao || ' (por ' || v_evento.ator_nome || ')'
        else v_descricao
      end,
      p_ficha_id => p_ficha_id,
      p_ator_id => v_evento.ator_id);
  end loop;
  return v_eventos;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_eventos_da_ficha(uuid, boolean)
    FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.notificar_ficha(p_ficha_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.notificar_eventos_da_ficha(p_ficha_id, false);
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_ficha(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notificar_ficha(uuid) TO authenticated, service_role;

CREATE FUNCTION public.notificar_pendentes_da_ficha(p_ficha_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  return public.notificar_eventos_da_ficha(p_ficha_id, true) > 0;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_pendentes_da_ficha(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_pendentes_da_ficha(uuid) TO service_role;

CREATE FUNCTION public.notificar_link_expirado(p_link_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha uuid;
begin
  update public.ficha_links l
     set expiracao_notificada_em = now()
    from public.fichas f
   where l.id = p_link_id and f.id = l.ficha_id and f.estado = 'rascunho'
     and l.revogado_em is null and l.expiracao_notificada_em is null and l.expira_em <= now()
  returning f.id into v_ficha;
  if not found then
    return false;
  end if;

  perform public.notificar('formulario_link_expirado',
                           p_mensagem => public.descricao_da_ficha(v_ficha), p_ficha_id => v_ficha);
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_link_expirado(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_link_expirado(uuid) TO service_role;

CREATE FUNCTION public.notificar_prazo_da_providencia(p_ficha_id uuid, p_chave text, p_marco text)
    RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_providencia record;
  v_linhas integer;
begin
  select b.empresa, b.nome, b.prazo into v_providencia
    from public.providencias_em_aberto_base() b
   where b.ficha_id = p_ficha_id and b.chave = p_chave and b.prazo is not null;
  if not found then
    return false;
  end if;

  insert into public.ficha_notificacoes_de_prazo (ficha_id, chave, marco, prazo)
  values (p_ficha_id, p_chave, p_marco, v_providencia.prazo)
  on conflict do nothing;
  get diagnostics v_linhas = row_count;
  if v_linhas = 0 then
    return false;
  end if;

  perform public.notificar(
    'providencia_' || p_marco,
    p_ficha_id => p_ficha_id,
    p_dados => jsonb_build_object('empresa', v_providencia.empresa,
                                  'providencia', v_providencia.nome, 'prazo', v_providencia.prazo));
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_prazo_da_providencia(uuid, text, text)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_prazo_da_providencia(uuid, text, text) TO service_role;

COMMIT;
