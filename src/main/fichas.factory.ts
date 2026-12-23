import "server-only";

import { emProductionDaVercel, FICHA_LINK_SEGREDO } from "@/env";
import type { SupabaseClient } from "@supabase/supabase-js";

import { makeAplicadorDeFichaNoCliente } from "@/main/aplicador-de-ficha.factory";
import { exigirSegredoDoLink } from "@/main/segredo-do-link.factory";
import { createSupabaseServer } from "@/main/supabase-server.factory";
import type { AnexarDocumentoDaFichaPort } from "@/modules/fichas/application/ports/in/anexar-documento-da-ficha.provider";
import type { AtribuirAtividadeDaFichaPort } from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type { ConcluirFichaPort } from "@/modules/fichas/application/ports/in/concluir-ficha.provider";
import type { ConsultarCepPort } from "@/modules/fichas/application/ports/in/consultar-cep.provider";
import type { CriarFichaDeAberturaPort } from "@/modules/fichas/application/ports/in/criar-ficha-de-abertura.provider";
import type { CriarFichaDeAlteracaoPort } from "@/modules/fichas/application/ports/in/criar-ficha-de-alteracao.provider";
import type { CriarFichaDeBaixaPort } from "@/modules/fichas/application/ports/in/criar-ficha-de-baixa.provider";
import type { CriarFichaDeTransferenciaPort } from "@/modules/fichas/application/ports/in/criar-ficha-de-transferencia.provider";
import type {
  ListarProvidenciasEmAbertoPort,
  ObterContagensDoDashboardDoSocietarioPort,
} from "@/modules/fichas/application/ports/in/dashboard-do-societario.provider";
import type {
  AnexarDocumentoDoClientePort,
  ListarDocumentosDoClientePort,
  ObterLinkDoDocumentoDoClientePort,
} from "@/modules/fichas/application/ports/in/documentos-do-cliente.provider";
import type { EnviarFichaPort } from "@/modules/fichas/application/ports/in/enviar-ficha.provider";
import type { GerirLinkDaFichaPort } from "@/modules/fichas/application/ports/in/gerir-link-da-ficha.provider";
import type { ListarDelegaveisDaFichaPort } from "@/modules/fichas/application/ports/in/listar-delegaveis-da-ficha.provider";
import type { ListarDocumentosDaFichaPort } from "@/modules/fichas/application/ports/in/listar-documentos-da-ficha.provider";
import type { ListarFichasPort } from "@/modules/fichas/application/ports/in/listar-fichas.provider";
import type { ListarProvidenciasDaFichaPort } from "@/modules/fichas/application/ports/in/listar-providencias-da-ficha.provider";
import type { ListarProvidenciasDoClientePort } from "@/modules/fichas/application/ports/in/listar-providencias-do-cliente.provider";
import type {
  MarcarProvidenciaDaFichaPort,
  MarcarProvidenciaDoClientePort,
} from "@/modules/fichas/application/ports/in/marcar-providencia.provider";
import type { ObterAcoesDaNovaFichaPort } from "@/modules/fichas/application/ports/in/obter-acoes-da-nova-ficha.provider";
import type { ObterDiferencaDaAlteracaoPort } from "@/modules/fichas/application/ports/in/obter-diferenca-da-alteracao.provider";
import type { ObterFichaPort } from "@/modules/fichas/application/ports/in/obter-ficha.provider";
import type { ObterLinkDaFichaPort } from "@/modules/fichas/application/ports/in/obter-link-da-ficha.provider";
import type { RemoverAtividadeDaFichaPort } from "@/modules/fichas/application/ports/in/remover-atividade-da-ficha.provider";
import type { RemoverDocumentoDaFichaPort } from "@/modules/fichas/application/ports/in/remover-documento-da-ficha.provider";
import type { SalvarPassoDaFichaPort } from "@/modules/fichas/application/ports/in/salvar-passo-da-ficha.provider";
import type { TransitarFichaPort } from "@/modules/fichas/application/ports/in/transitar-ficha.provider";
import type { LeitorDoClientePort } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { AnexarDocumentoDaFicha } from "@/modules/fichas/application/use-cases/anexar-documento-da-ficha.use-case";
import { AtribuirAtividadeDaFicha } from "@/modules/fichas/application/use-cases/atribuir-atividade-da-ficha.use-case";
import { ConcluirFicha } from "@/modules/fichas/application/use-cases/concluir-ficha.use-case";
import { ConsultarCep } from "@/modules/fichas/application/use-cases/consultar-cep.use-case";
import { CriarFichaDeAbertura } from "@/modules/fichas/application/use-cases/criar-ficha-de-abertura.use-case";
import { CriarFichaDeAlteracao } from "@/modules/fichas/application/use-cases/criar-ficha-de-alteracao.use-case";
import { CriarFichaDeBaixa } from "@/modules/fichas/application/use-cases/criar-ficha-de-baixa.use-case";
import { CriarFichaDeTransferencia } from "@/modules/fichas/application/use-cases/criar-ficha-de-transferencia.use-case";
import {
  ListarProvidenciasEmAberto,
  ObterContagensDoDashboardDoSocietario,
} from "@/modules/fichas/application/use-cases/dashboard-do-societario.use-case";
import {
  AnexarDocumentoDoCliente,
  ListarDocumentosDoCliente,
  ObterLinkDoDocumentoDoCliente,
} from "@/modules/fichas/application/use-cases/documentos-do-cliente.use-case";
import { EnviarFicha } from "@/modules/fichas/application/use-cases/enviar-ficha.use-case";
import { GerirLinkDaFicha } from "@/modules/fichas/application/use-cases/gerir-link-da-ficha.use-case";
import { ListarDelegaveisDaFicha } from "@/modules/fichas/application/use-cases/listar-delegaveis-da-ficha.use-case";
import { ListarDocumentosDaFicha } from "@/modules/fichas/application/use-cases/listar-documentos-da-ficha.use-case";
import { ListarFichas } from "@/modules/fichas/application/use-cases/listar-fichas.use-case";
import { ListarProvidenciasDaFicha } from "@/modules/fichas/application/use-cases/listar-providencias-da-ficha.use-case";
import { ListarProvidenciasDoCliente } from "@/modules/fichas/application/use-cases/listar-providencias-do-cliente.use-case";
import {
  MarcarProvidenciaDaFicha,
  MarcarProvidenciaDoCliente,
} from "@/modules/fichas/application/use-cases/marcar-providencia.use-case";
import { ObterAcoesDaNovaFicha } from "@/modules/fichas/application/use-cases/obter-acoes-da-nova-ficha.use-case";
import { ObterDiferencaDaAlteracao } from "@/modules/fichas/application/use-cases/obter-diferenca-da-alteracao.use-case";
import { ObterFicha } from "@/modules/fichas/application/use-cases/obter-ficha.use-case";
import { ObterLinkDaFicha } from "@/modules/fichas/application/use-cases/obter-link-da-ficha.use-case";
import { RemoverAtividadeDaFicha } from "@/modules/fichas/application/use-cases/remover-atividade-da-ficha.use-case";
import { RemoverDocumentoDaFicha } from "@/modules/fichas/application/use-cases/remover-documento-da-ficha.use-case";
import { SalvarPassoDaFicha } from "@/modules/fichas/application/use-cases/salvar-passo-da-ficha.use-case";
import { TransitarFicha } from "@/modules/fichas/application/use-cases/transitar-ficha.use-case";
import { ConsultorDeCepHttpGateway } from "@/modules/fichas/infra/gateways/consultor-de-cep-http.gateway";
import { ConsultorDeCnpjHttpGateway } from "@/modules/fichas/infra/gateways/consultor-de-cnpj-http.gateway";
import { SupabaseArquivoDaFichaStorageGateway } from "@/modules/fichas/infra/gateways/supabase-arquivo-da-ficha-storage.gateway";
import { SupabaseLeitorDoClienteGateway } from "@/modules/fichas/infra/gateways/supabase-leitor-do-cliente.gateway";
import { SupabaseAtividadeRepository } from "@/modules/fichas/infra/repositories/atividade.repository";
import { SupabaseCnpjEmUsoRepository } from "@/modules/fichas/infra/repositories/cnpj-em-uso.repository";
import { SupabaseDashboardDoSocietarioRepository } from "@/modules/fichas/infra/repositories/dashboard-do-societario.repository";
import { SupabaseDocumentoDaFichaRepository } from "@/modules/fichas/infra/repositories/documento-da-ficha.repository";
import { SupabaseDocumentoDoClienteRepository } from "@/modules/fichas/infra/repositories/documento-do-cliente.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { SupabaseLinkDaFichaRepository } from "@/modules/fichas/infra/repositories/link-da-ficha.repository";
import { SupabaseProvidenciaRepository } from "@/modules/fichas/infra/repositories/providencia.repository";
import { NotificadorDeFichaGateway } from "@/modules/notificacoes/infra/gateways/notificador-de-ficha.gateway";
import { ObterSessao } from "@/modules/usuarios/application/use-cases/obter-sessao.use-case";
import { ConsoleRegistroDeErrosGateway as ConsoleUsuarios } from "@/modules/usuarios/infra/gateways/console-registro-de-erros.gateway";
import { SupabaseSessaoGateway } from "@/modules/usuarios/infra/gateways/supabase-sessao.gateway";
import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";

const CEP_PRINCIPAL = "https://brasilapi.com.br/api/cep/v2";
const CEP_RESERVA = "https://viacep.com.br/ws";
const CNPJ_PRINCIPAL = "https://brasilapi.com.br/api/cnpj/v1";
const CNPJ_RESERVA = "https://publica.cnpj.ws/cnpj";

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

export async function makeCriarFichaDeAbertura(): Promise<CriarFichaDeAberturaPort> {
  const supabase = await createSupabaseServer();
  return new CriarFichaDeAbertura(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
  );
}

export async function makeCriarFichaDeTransferencia(): Promise<CriarFichaDeTransferenciaPort> {
  const supabase = await createSupabaseServer();
  return new CriarFichaDeTransferencia(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseCnpjEmUsoRepository(supabase),
    new ConsultorDeCnpjHttpGateway(CNPJ_PRINCIPAL, CNPJ_RESERVA),
  );
}

export async function makeLeitorDoCliente(): Promise<LeitorDoClientePort> {
  return new SupabaseLeitorDoClienteGateway(await createSupabaseServer());
}

export async function makeCriarFichaDeAlteracao(): Promise<CriarFichaDeAlteracaoPort> {
  const supabase = await createSupabaseServer();
  return new CriarFichaDeAlteracao(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseLeitorDoClienteGateway(supabase),
  );
}

export async function makeObterContagensDoDashboardDoSocietario(): Promise<ObterContagensDoDashboardDoSocietarioPort> {
  const supabase = await createSupabaseServer();
  return new ObterContagensDoDashboardDoSocietario(
    sessaoViaUsuarios(supabase),
    new SupabaseDashboardDoSocietarioRepository(supabase),
  );
}

export async function makeListarProvidenciasEmAberto(): Promise<ListarProvidenciasEmAbertoPort> {
  const supabase = await createSupabaseServer();
  return new ListarProvidenciasEmAberto(
    sessaoViaUsuarios(supabase),
    new SupabaseDashboardDoSocietarioRepository(supabase),
  );
}

export async function makeCriarFichaDeBaixa(): Promise<CriarFichaDeBaixaPort> {
  const supabase = await createSupabaseServer();
  return new CriarFichaDeBaixa(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseLeitorDoClienteGateway(supabase),
  );
}

export async function makeObterDiferencaDaAlteracao(): Promise<ObterDiferencaDaAlteracaoPort> {
  const supabase = await createSupabaseServer();
  return new ObterDiferencaDaAlteracao(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseLeitorDoClienteGateway(supabase),
  );
}

export async function makeAnexarDocumentoDoCliente(): Promise<AnexarDocumentoDoClientePort> {
  const supabase = await createSupabaseServer();
  return new AnexarDocumentoDoCliente(
    sessaoViaUsuarios(supabase),
    new SupabaseDocumentoDoClienteRepository(supabase),
    new SupabaseArquivoDaFichaStorageGateway(supabase),
  );
}

export async function makeListarDocumentosDoCliente(): Promise<ListarDocumentosDoClientePort> {
  const supabase = await createSupabaseServer();
  return new ListarDocumentosDoCliente(
    sessaoViaUsuarios(supabase),
    new SupabaseDocumentoDoClienteRepository(supabase),
  );
}

export async function makeObterLinkDoDocumentoDoCliente(): Promise<ObterLinkDoDocumentoDoClientePort> {
  const supabase = await createSupabaseServer();
  return new ObterLinkDoDocumentoDoCliente(
    sessaoViaUsuarios(supabase),
    new SupabaseDocumentoDoClienteRepository(supabase),
    new SupabaseArquivoDaFichaStorageGateway(supabase),
  );
}

export async function makeSalvarPassoDaFicha(): Promise<SalvarPassoDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new SalvarPassoDaFicha(sessaoViaUsuarios(supabase), new SupabaseFichaRepository(supabase));
}

export async function makeAtribuirAtividadeDaFicha(): Promise<AtribuirAtividadeDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new AtribuirAtividadeDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseAtividadeRepository(supabase),
  );
}

export async function makeRemoverAtividadeDaFicha(): Promise<RemoverAtividadeDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new RemoverAtividadeDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
  );
}

export async function makeAnexarDocumentoDaFicha(): Promise<AnexarDocumentoDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new AnexarDocumentoDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
    new SupabaseArquivoDaFichaStorageGateway(supabase),
  );
}

export async function makeRemoverDocumentoDaFicha(): Promise<RemoverDocumentoDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new RemoverDocumentoDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
    new SupabaseArquivoDaFichaStorageGateway(supabase),
  );
}

export async function makeListarDocumentosDaFicha(): Promise<ListarDocumentosDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new ListarDocumentosDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
  );
}

export async function makeEnviarFicha(): Promise<EnviarFichaPort> {
  const supabase = await createSupabaseServer();
  return new EnviarFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new NotificadorDeFichaGateway(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
    new SupabaseCnpjEmUsoRepository(supabase),
  );
}

export async function makeTransitarFicha(): Promise<TransitarFichaPort> {
  const supabase = await createSupabaseServer();
  return new TransitarFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new NotificadorDeFichaGateway(supabase),
  );
}

export async function makeListarDelegaveisDaFicha(): Promise<ListarDelegaveisDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new ListarDelegaveisDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
  );
}

export async function makeConcluirFicha(): Promise<ConcluirFichaPort> {
  const supabase = await createSupabaseServer();
  return new ConcluirFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    makeAplicadorDeFichaNoCliente(),
    new SupabaseProvidenciaRepository(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
    new NotificadorDeFichaGateway(supabase),
  );
}

const segredoDoLink = () => exigirSegredoDoLink(FICHA_LINK_SEGREDO, emProductionDaVercel);

export async function makeGerirLinkDaFicha(): Promise<GerirLinkDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new GerirLinkDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseLinkDaFichaRepository(supabase),
    segredoDoLink(),
    new NotificadorDeFichaGateway(supabase),
  );
}

export async function makeObterLinkDaFicha(): Promise<ObterLinkDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new ObterLinkDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseLinkDaFichaRepository(supabase),
    segredoDoLink(),
  );
}

export async function makeListarFichas(): Promise<ListarFichasPort> {
  const supabase = await createSupabaseServer();
  return new ListarFichas(sessaoViaUsuarios(supabase), new SupabaseFichaRepository(supabase));
}

export async function makeObterAcoesDaNovaFicha(): Promise<ObterAcoesDaNovaFichaPort> {
  return new ObterAcoesDaNovaFicha(sessaoViaUsuarios(await createSupabaseServer()));
}

export async function makeObterFicha(): Promise<ObterFichaPort> {
  const supabase = await createSupabaseServer();
  return new ObterFicha(sessaoViaUsuarios(supabase), new SupabaseFichaRepository(supabase));
}

export async function makeConsultarCep(): Promise<ConsultarCepPort> {
  const supabase = await createSupabaseServer();
  return new ConsultarCep(
    sessaoViaUsuarios(supabase),
    new ConsultorDeCepHttpGateway(CEP_PRINCIPAL, CEP_RESERVA),
  );
}

export async function makeListarProvidenciasDaFicha(): Promise<ListarProvidenciasDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new ListarProvidenciasDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseProvidenciaRepository(supabase),
    new SupabaseDocumentoDaFichaRepository(supabase),
  );
}

export async function makeMarcarProvidenciaDaFicha(): Promise<MarcarProvidenciaDaFichaPort> {
  const supabase = await createSupabaseServer();
  return new MarcarProvidenciaDaFicha(
    sessaoViaUsuarios(supabase),
    new SupabaseFichaRepository(supabase),
    new SupabaseProvidenciaRepository(supabase),
  );
}

export async function makeListarProvidenciasDoCliente(): Promise<ListarProvidenciasDoClientePort> {
  const supabase = await createSupabaseServer();
  return new ListarProvidenciasDoCliente(
    sessaoViaUsuarios(supabase),
    new SupabaseProvidenciaRepository(supabase),
  );
}

export async function makeMarcarProvidenciaDoCliente(): Promise<MarcarProvidenciaDoClientePort> {
  const supabase = await createSupabaseServer();
  return new MarcarProvidenciaDoCliente(
    sessaoViaUsuarios(supabase),
    new SupabaseProvidenciaRepository(supabase),
  );
}
