BEGIN;

-- prospect_salvar_passo: teto do payload, trava da Ficha e escrita condicional das atividades.
-- O `p_esperado` leva as atividades que a app leu antes de montar a nova lista: se outra aba ou
-- outro clique gravou no meio, a escrita falha (P0409) em vez de perder uma atividade.
DROP FUNCTION public.prospect_salvar_passo(text, text, jsonb);

CREATE FUNCTION public.prospect_salvar_passo(
    p_hash text, p_passo text, p_dados jsonb, p_esperado jsonb DEFAULT NULL) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha public.fichas := public.ficha_do_token(p_hash, true);
  v_atuais jsonb;
begin
  if p_passo not in ('empresa', 'endereco', 'atividade', 'contatos', 'socios')
     or p_dados ? 'regime' then
    raise exception 'campo fora do alcance do prospect' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or octet_length(p_dados::text) > 65536 then
    raise exception 'os dados do passo são inválidos ou grandes demais' using errcode = '22023';
  end if;
  perform 1 from public.fichas where id = v_ficha.id for update;
  if p_esperado is not null then
    select coalesce(fp.dados -> 'atividades', '[]'::jsonb) into v_atuais
      from public.ficha_passos fp where fp.ficha_id = v_ficha.id and fp.passo = p_passo;
    if coalesce(v_atuais, '[]'::jsonb) is distinct from p_esperado then
      raise exception 'o passo mudou desde a leitura' using errcode = 'P0409';
    end if;
  end if;
  insert into public.ficha_passos as fp (ficha_id, passo, dados, atualizado_por)
  values (v_ficha.id, p_passo, p_dados, '00000000-0000-0000-0000-000000000000')
  on conflict (ficha_id, passo) do update
     set dados = case when fp.passo = 'empresa' then fp.dados || excluded.dados else excluded.dados end,
         atualizado_em = now(), atualizado_por = excluded.atualizado_por;
  update public.fichas set atualizada_em = now() where id = v_ficha.id;
end;
$$;
REVOKE ALL ON FUNCTION public.prospect_salvar_passo(text, text, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prospect_salvar_passo(text, text, jsonb, jsonb) TO service_role;

-- Nome do arquivo anexado: o anônimo não manda texto sem teto para o banco.
ALTER TABLE public.ficha_documentos ADD CONSTRAINT ficha_documentos_nome_tamanho
    CHECK (char_length(nome_do_arquivo) BETWEEN 1 AND 255) NOT VALID;

-- Abandono: vale o último link da Ficha. Expirado, ou revogado sem um novo, e sem retomada por
-- 7 dias a partir do fim do link (a revogação grava a Ficha junto, por isso a folga de 1 minuto).
CREATE OR REPLACE FUNCTION public.cancelar_fichas_com_link_abandonado() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_ficha uuid;
  v_total integer := 0;
begin
  for v_ficha in
    select f.id
      from public.fichas f
      join lateral (
        select coalesce(l.revogado_em, l.expira_em) as fim
          from public.ficha_links l
         where l.ficha_id = f.id
         order by l.gerado_em desc
         limit 1
      ) ultimo on true
     where f.estado = 'rascunho'
       and ultimo.fim <= now() - interval '7 days'
       and f.atualizada_em <= ultimo.fim + interval '1 minute'
       for update of f
  loop
    update public.fichas set estado = 'cancelada', cancelada_em = now(), atualizada_em = now()
     where id = v_ficha;
    perform public.registrar_evento_sem_sessao(v_ficha, 'cancelada_por_abandono', 'Sistema');
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

-- Aviso de devolução: não banido e best-effort (a falha do aviso não desfaz a devolução).
CREATE OR REPLACE FUNCTION public.notificar_formulario_devolvido() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  begin
    insert into public.notificacoes (destinatario_id, tipo, ficha_id, mensagem)
    select p.id, 'formulario_devolvido', new.ficha_id, new.motivo
      from public.perfis p
     where p.desativado_em is null and p.banido_em is null and p.id <> new.ator_id
       and ((p.setor = 'administrativo' and p.papel <> 'admin')
         or (p.papel = 'admin' and exists (
               select 1 from public.perfis a
                where a.id = new.ator_id and a.setor = 'societario')));
  exception when others then
    raise warning 'aviso de formulário devolvido não gravado (ficha %): %', new.ficha_id, sqlerrm;
  end;
  return null;
end;
$$;

COMMIT;
