import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseServer } from "@/main/supabase-server.factory";
import { FonteDeNotificacaoDeAtendimento } from "@/modules/atendimento/infra/gateways/fonte-de-notificacao-de-atendimento.gateway";
import { FonteDeNotificacaoDeCliente } from "@/modules/clientes/infra/gateways/fonte-de-notificacao-de-cliente.gateway";
import { FonteDeNotificacaoDeFicha } from "@/modules/fichas/infra/gateways/fonte-de-notificacao-de-ficha.gateway";
import type { ContarNotificacoesNaoVistasPort } from "@/modules/notificacoes/application/ports/in/contar-notificacoes-nao-vistas.provider";
import type { ListarNotificacoesPort } from "@/modules/notificacoes/application/ports/in/listar-notificacoes.provider";
import type { MarcarNotificacaoVistaPort } from "@/modules/notificacoes/application/ports/in/marcar-notificacao-vista.provider";
import type { SessaoPort } from "@/modules/notificacoes/application/ports/out/sessao.provider";
import { ContarNotificacoesNaoVistas } from "@/modules/notificacoes/application/use-cases/contar-notificacoes-nao-vistas.use-case";
import { ListarNotificacoes } from "@/modules/notificacoes/application/use-cases/listar-notificacoes.use-case";
import { MarcarNotificacaoVista } from "@/modules/notificacoes/application/use-cases/marcar-notificacao-vista.use-case";
import { SupabaseNotificacoesGateway } from "@/modules/notificacoes/infra/gateways/notificacoes.gateway";
import { ObterSessao } from "@/modules/usuarios/application/use-cases/obter-sessao.use-case";
import { ConsoleRegistroDeErrosGateway as ConsoleUsuarios } from "@/modules/usuarios/infra/gateways/console-registro-de-erros.gateway";
import { SupabaseSessaoGateway } from "@/modules/usuarios/infra/gateways/supabase-sessao.gateway";
import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";

const fontes = [
  new FonteDeNotificacaoDeCliente(),
  new FonteDeNotificacaoDeAtendimento(),
  new FonteDeNotificacaoDeFicha(),
];

function sessaoViaUsuarios(supabase: SupabaseClient): SessaoPort {
  const obterSessao = new ObterSessao(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new ConsoleUsuarios(),
  );
  return {
    usuarioAtual: async () => {
      const usuario = await obterSessao.execute();
      return usuario ? { id: usuario.id, papel: usuario.papel, setor: usuario.setor } : null;
    },
  };
}

export async function makeListarNotificacoes(): Promise<ListarNotificacoesPort> {
  const supabase = await createSupabaseServer();
  return new ListarNotificacoes(
    sessaoViaUsuarios(supabase),
    new SupabaseNotificacoesGateway(supabase),
    fontes,
  );
}

export async function makeContarNotificacoesNaoVistas(): Promise<ContarNotificacoesNaoVistasPort> {
  const supabase = await createSupabaseServer();
  return new ContarNotificacoesNaoVistas(
    sessaoViaUsuarios(supabase),
    new SupabaseNotificacoesGateway(supabase),
  );
}

export async function makeMarcarNotificacaoVista(): Promise<MarcarNotificacaoVistaPort> {
  const supabase = await createSupabaseServer();
  return new MarcarNotificacaoVista(
    sessaoViaUsuarios(supabase),
    new SupabaseNotificacoesGateway(supabase),
  );
}
