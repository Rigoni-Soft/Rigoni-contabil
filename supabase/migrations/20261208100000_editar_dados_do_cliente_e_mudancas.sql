BEGIN;

CREATE TABLE public.mudancas_de_cadastro (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cliente_id uuid NOT NULL,
    campo text NOT NULL,
    valor_anterior text,
    valor_novo text,
    alterado_por uuid,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mudancas_de_cadastro_pkey PRIMARY KEY (id),
    CONSTRAINT mudancas_de_cadastro_campo_check CHECK (campo IN
        ('empresa', 'cnpj', 'regime', 'email', 'contrato_social', 'alteracao_contratual')),
    CONSTRAINT mudancas_de_cadastro_cliente_fkey FOREIGN KEY (cliente_id)
        REFERENCES public.clientes(id) ON DELETE CASCADE
);
CREATE INDEX mudancas_de_cadastro_cliente_idx ON public.mudancas_de_cadastro (cliente_id, criado_em);

ALTER TABLE public.mudancas_de_cadastro ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mudancas_de_cadastro FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.mudancas_de_cadastro TO service_role;

CREATE FUNCTION public.registrar_mudanca_do_cliente() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_antes jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_depois jsonb := to_jsonb(new);
begin
  if tg_op = 'UPDATE' then
    insert into public.mudancas_de_cadastro (cliente_id, campo, valor_anterior, valor_novo, alterado_por)
    select new.id, campo, v_antes ->> campo, v_depois ->> campo, auth.uid()
      from unnest(array['empresa', 'cnpj', 'regime', 'email']) as campo
     where v_antes ->> campo is distinct from v_depois ->> campo;
  end if;

  if v_antes ->> 'contrato_social_caminho' is distinct from v_depois ->> 'contrato_social_caminho' then
    insert into public.mudancas_de_cadastro (cliente_id, campo, valor_anterior, valor_novo, alterado_por)
    values (
      new.id, 'contrato_social',
      case when v_antes ->> 'contrato_social_caminho' is not null then 'anexado' end,
      case when v_depois ->> 'contrato_social_caminho' is not null then 'anexado' end,
      auth.uid()
    );
  end if;
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_mudanca_do_cliente() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER clientes_registrar_mudanca
    AFTER INSERT OR UPDATE ON public.clientes
    FOR EACH ROW EXECUTE FUNCTION public.registrar_mudanca_do_cliente();

CREATE FUNCTION public.registrar_mudanca_de_alteracao_contratual() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_cliente_id uuid := case when tg_op = 'DELETE' then old.cliente_id else new.cliente_id end;
begin
  if not exists (select 1 from public.clientes where id = v_cliente_id) then
    return null;
  end if;
  insert into public.mudancas_de_cadastro (cliente_id, campo, valor_anterior, valor_novo, alterado_por)
  values (
    v_cliente_id, 'alteracao_contratual',
    case when tg_op <> 'INSERT' then old.numero::text end,
    case when tg_op <> 'DELETE' then new.numero::text end,
    auth.uid()
  );
  return null;
end;
$$;
REVOKE ALL ON FUNCTION public.registrar_mudanca_de_alteracao_contratual() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER cliente_alteracoes_registrar_mudanca
    AFTER INSERT OR DELETE OR UPDATE OF numero, arquivo_caminho ON public.cliente_alteracoes_contratuais
    FOR EACH ROW EXECUTE FUNCTION public.registrar_mudanca_de_alteracao_contratual();

CREATE FUNCTION public.editar_dados_do_cliente(
    p_cliente_id uuid, p_empresa text, p_cnpj text, p_email text,
    p_lido_empresa text, p_lido_cnpj text, p_lido_email text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if not (public.sou_do_adm()
          or (public.acesso_liberado() and coalesce(public.meu_papel() = 'admin', false))) then
    raise exception 'Só o Admin e o ADM editam os dados do Cliente.' using errcode = '42501';
  end if;
  if btrim(coalesce(p_empresa, '')) = '' then
    raise exception 'A empresa é obrigatória.' using errcode = '22023';
  end if;
  if coalesce(p_cnpj, '') !~ '^[0-9A-Z]{12}[0-9]{2}$' then
    raise exception 'CNPJ inválido.' using errcode = '22023';
  end if;

  update public.clientes
     set empresa = btrim(p_empresa), cnpj = p_cnpj, email = nullif(btrim(coalesce(p_email, '')), '')
   where id = p_cliente_id
     and empresa = p_lido_empresa and cnpj = p_lido_cnpj and email is not distinct from p_lido_email;
  if not found then
    if exists (select 1 from public.clientes where id = p_cliente_id) then
      raise exception 'Os dados do Cliente mudaram desde que a tela foi aberta.' using errcode = 'PT409';
    end if;
    raise exception 'Cliente não encontrado.' using errcode = 'P0002';
  end if;

  insert into public.registros_auditoria (id, ator, setor, acao, alvo, resultado, criado_em)
  values (gen_random_uuid(), auth.uid(), public.meu_setor(), 'cliente.editar-dados', p_cnpj, 'sucesso', now());
end;
$$;
REVOKE ALL ON FUNCTION public.editar_dados_do_cliente(uuid, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_dados_do_cliente(uuid, text, text, text, text, text, text) TO authenticated, service_role;

COMMIT;
