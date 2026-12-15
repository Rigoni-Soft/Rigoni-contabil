BEGIN;

ALTER TABLE public.notificacoes ADD COLUMN ficha_id uuid;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_ficha_id_fkey
    FOREIGN KEY (ficha_id) REFERENCES public.fichas(id) ON DELETE CASCADE;

ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada', 'formulario_devolvido'));
ALTER TABLE public.notificacoes DROP CONSTRAINT notificacoes_cliente_do_tipo_check;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_cliente_do_tipo_check CHECK (
    cliente_id IS NOT NULL
    OR tipo IN ('resumo_de_atribuicao', 'resumo_de_retirada', 'formulario_devolvido'));

CREATE FUNCTION public.notificar_formulario_devolvido() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.notificacoes (destinatario_id, tipo, ficha_id, mensagem)
  select p.id, 'formulario_devolvido', new.ficha_id, new.motivo
    from public.perfis p
   where p.desativado_em is null and p.id <> new.ator_id
     and ((p.setor = 'administrativo' and p.papel <> 'admin')
       or (p.papel = 'admin' and exists (
             select 1 from public.perfis a
              where a.id = new.ator_id and a.setor = 'societario')));
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar_formulario_devolvido() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar_formulario_devolvido() TO service_role;

CREATE TRIGGER ficha_linha_do_tempo_notificar_devolucao AFTER INSERT ON public.ficha_linha_do_tempo
    FOR EACH ROW WHEN (new.evento = 'devolvida')
    EXECUTE FUNCTION public.notificar_formulario_devolvido();

COMMIT;
