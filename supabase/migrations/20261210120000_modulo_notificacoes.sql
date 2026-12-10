BEGIN;

ALTER TABLE public.avisos_cadastro RENAME TO notificacoes;
ALTER TABLE public.notificacoes RENAME CONSTRAINT avisos_cadastro_pkey TO notificacoes_pkey;
ALTER TABLE public.notificacoes RENAME CONSTRAINT avisos_cadastro_alteracao_id_fkey TO notificacoes_alteracao_id_fkey;
ALTER TABLE public.notificacoes RENAME CONSTRAINT avisos_cadastro_cliente_id_fkey TO notificacoes_cliente_id_fkey;
ALTER TABLE public.notificacoes RENAME CONSTRAINT avisos_cadastro_destinatario_id_fkey TO notificacoes_destinatario_id_fkey;
ALTER INDEX public.avisos_cadastro_nao_vistos_idx RENAME TO notificacoes_nao_vistas_idx;
ALTER POLICY avisos_cadastro_select_proprio ON public.notificacoes RENAME TO notificacoes_select_proprio;

ALTER TABLE public.notificacoes ALTER COLUMN cliente_id DROP NOT NULL;
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_tipo_check CHECK (tipo IN (
    'novo_cliente', 'nova_alteracao', 'sem_meio_de_envio',
    'responsavel_atribuido', 'responsavel_retirado',
    'resumo_de_atribuicao', 'resumo_de_retirada'));
ALTER TABLE public.notificacoes ADD CONSTRAINT notificacoes_cliente_do_tipo_check CHECK (
    cliente_id IS NOT NULL OR tipo IN ('resumo_de_atribuicao', 'resumo_de_retirada'));

ALTER FUNCTION public.listar_avisos_cadastro(integer, boolean, timestamp with time zone, uuid)
    RENAME TO listar_notificacoes;
ALTER FUNCTION public.marcar_aviso_visto(uuid) RENAME TO marcar_notificacao_vista;

CREATE OR REPLACE FUNCTION public.listar_notificacoes(
    p_limite integer DEFAULT 30,
    p_cursor_visto boolean DEFAULT NULL::boolean,
    p_cursor_criado_em timestamp with time zone DEFAULT NULL::timestamp with time zone,
    p_cursor_id uuid DEFAULT NULL::uuid
) RETURNS SETOF public.notificacoes
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  select a.*
    from public.notificacoes a
   where p_cursor_id is null
      or (a.visto_em is not null) > p_cursor_visto
      or ((a.visto_em is not null) = p_cursor_visto
          and (a.criado_em < p_cursor_criado_em or (a.criado_em = p_cursor_criado_em and a.id < p_cursor_id)))
   order by (a.visto_em is not null), a.criado_em desc, a.id desc
   limit p_limite;
$$;

CREATE OR REPLACE FUNCTION public.marcar_notificacao_vista(p_id uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  update public.notificacoes
     set visto_em = now()
   where id = p_id and destinatario_id = auth.uid() and visto_em is null;
$$;

CREATE FUNCTION public.notificar(
    p_tipo text,
    p_cliente_id uuid DEFAULT NULL,
    p_setor text DEFAULT NULL,
    p_alteracao_id uuid DEFAULT NULL,
    p_alteracao_numero integer DEFAULT NULL,
    p_mensagem text DEFAULT NULL,
    p_destinatario_id uuid DEFAULT NULL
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
    (destinatario_id, tipo, cliente_id, alteracao_id, alteracao_numero, mensagem)
  select d.id, p_tipo, p_cliente_id, p_alteracao_id, p_alteracao_numero, p_mensagem
    from (
      select p.id from public.perfis p
       where p_tipo in ('novo_cliente', 'nova_alteracao', 'sem_meio_de_envio', 'responsavel_retirado')
         and p.setor = p_setor and p.papel = 'lider_setor' and p.desativado_em is null
      union
      select p.id from public.cliente_responsaveis r
        join public.perfis p on p.id = r.responsavel_id
       where p_tipo in ('nova_alteracao', 'sem_meio_de_envio', 'responsavel_atribuido')
         and r.cliente_id = p_cliente_id and r.setor = p_setor and p.desativado_em is null
      union
      select p.id from public.perfis p
       where p_tipo in ('resumo_de_atribuicao', 'resumo_de_retirada')
         and p.id = p_destinatario_id and p.desativado_em is null
    ) d;
end;
$$;
REVOKE ALL ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notificar(text, uuid, text, uuid, integer, text, uuid)
    TO service_role;

ALTER FUNCTION public.avisar_novo_cliente_sn() RENAME TO notificar_novo_cliente_sn;
ALTER FUNCTION public.avisar_nova_alteracao() RENAME TO notificar_nova_alteracao;
ALTER FUNCTION public.avisar_sem_meio_de_envio(uuid, text, text) RENAME TO notificar_sem_meio_de_envio;
ALTER FUNCTION public.avisar_cliente_sem_meio_de_envio() RENAME TO notificar_cliente_sem_meio_de_envio;

CREATE OR REPLACE FUNCTION public.notificar_novo_cliente_sn() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.notificar('novo_cliente', new.cliente_id, 'simples_nacional');
  return null;
end;
$$;

CREATE OR REPLACE FUNCTION public.notificar_nova_alteracao() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if exists (select 1 from public.cliente_cadastro_operacional_sn where cliente_id = new.cliente_id) then
    perform public.notificar('nova_alteracao', new.cliente_id, 'simples_nacional', new.id, new.numero);
  end if;
  return null;
end;
$$;

CREATE OR REPLACE FUNCTION public.notificar_sem_meio_de_envio(p_cliente_id uuid, p_setor text, p_mensagem text)
    RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select public.notificar('sem_meio_de_envio', p_cliente_id, p_setor, null, null, p_mensagem);
$$;

CREATE OR REPLACE FUNCTION public.notificar_cliente_sem_meio_de_envio() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  perform public.notificar_sem_meio_de_envio(new.cliente_id, new.setor, new.mensagem);
  return null;
end;
$$;

COMMIT;
