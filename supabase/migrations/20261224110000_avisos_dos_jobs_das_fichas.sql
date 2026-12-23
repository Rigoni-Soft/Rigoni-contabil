BEGIN;

ALTER TABLE public.ficha_links ADD COLUMN aviso_de_expiracao_em timestamp with time zone;
UPDATE public.ficha_links SET aviso_de_expiracao_em = now() WHERE expira_em <= now();

CREATE TABLE public.ficha_avisos_de_prazo (
    ficha_id uuid NOT NULL,
    chave text NOT NULL,
    marco text NOT NULL,
    avisado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ficha_avisos_de_prazo_pkey PRIMARY KEY (ficha_id, chave, marco),
    CONSTRAINT ficha_avisos_de_prazo_marco_check CHECK (marco IN ('a_vencer', 'vencida')),
    CONSTRAINT ficha_avisos_de_prazo_ficha_fkey
        FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE
);
ALTER TABLE public.ficha_avisos_de_prazo ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ficha_avisos_de_prazo FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ficha_avisos_de_prazo TO service_role;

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

CREATE FUNCTION public.avisar_link_expirado(p_link_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha uuid;
begin
  update public.ficha_links l
     set aviso_de_expiracao_em = now()
    from public.fichas f
   where l.id = p_link_id and f.id = l.ficha_id and f.estado = 'rascunho'
     and l.revogado_em is null and l.aviso_de_expiracao_em is null and l.expira_em <= now()
  returning f.id into v_ficha;
  if not found then
    return false;
  end if;

  insert into public.notificacoes (destinatario_id, tipo, ficha_id, mensagem)
  select p.id, 'formulario_link_expirado', f.id,
         case f.tipo when 'transferencia' then 'Transferência' else 'Abertura de empresa' end
           || coalesce(': ' || nullif(btrim(e.dados -> 'razaoSocial' ->> 0), ''), '')
    from public.fichas f
    left join public.ficha_passos e on e.ficha_id = f.id and e.passo = 'empresa'
   cross join public.perfis p
   where f.id = v_ficha and p.setor = 'administrativo' and p.papel <> 'admin'
     and p.desativado_em is null and p.banido_em is null;
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.avisar_link_expirado(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avisar_link_expirado(uuid) TO service_role;

CREATE FUNCTION public.avisar_prazo_da_providencia(p_ficha_id uuid, p_chave text, p_marco text)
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

  insert into public.ficha_avisos_de_prazo (ficha_id, chave, marco)
  values (p_ficha_id, p_chave, p_marco)
  on conflict do nothing;
  get diagnostics v_linhas = row_count;
  if v_linhas = 0 then
    return false;
  end if;

  insert into public.notificacoes (destinatario_id, tipo, ficha_id, dados)
  select p.id, 'providencia_' || p_marco, p_ficha_id,
         jsonb_build_object('empresa', v_providencia.empresa,
                            'providencia', v_providencia.nome, 'prazo', v_providencia.prazo)
    from public.perfis p
   where p.setor = 'societario' and p.papel = 'lider_setor'
     and p.desativado_em is null and p.banido_em is null;
  return true;
end;
$$;
REVOKE ALL ON FUNCTION public.avisar_prazo_da_providencia(uuid, text, text)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avisar_prazo_da_providencia(uuid, text, text) TO service_role;

COMMIT;
