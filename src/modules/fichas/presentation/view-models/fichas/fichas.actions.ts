"use server";

import { makeBuscarAtividade, makeBuscarFicha } from "@/main/busca.factory";
import {
  makeAnexarDocumentoDaFicha,
  makeAnexarDocumentoDoCliente,
  makeAtribuirAtividadeDaFicha,
  makeConcluirFicha,
  makeConsultarCep,
  makeCriarFichaDeAbertura,
  makeCriarFichaDeAlteracao,
  makeCriarFichaDeTransferencia,
  makeEnviarFicha,
  makeGerirLinkDaFicha,
  makeListarDelegaveisDaFicha,
  makeListarDocumentosDaFicha,
  makeListarDocumentosDoCliente,
  makeListarFichas,
  makeListarProvidenciasDaFicha,
  makeListarProvidenciasDoCliente,
  makeMarcarProvidenciaDaFicha,
  makeMarcarProvidenciaDoCliente,
  makeObterDiferencaDaAlteracao,
  makeObterFicha,
  makeObterLinkDaFicha,
  makeObterLinkDoDocumentoDoCliente,
  makeRemoverAtividadeDaFicha,
  makeRemoverDocumentoDaFicha,
  makeSalvarPassoDaFicha,
  makeTransitarFicha,
} from "@/main/fichas.factory";
import type {
  DelegavelDto,
  DiferencaDaAlteracaoDto,
  DocumentoDoClienteDto,
  DocumentosDaFichaDto,
  EnderecoPorCepDto,
  FichaDto,
  FichaResumoDto,
  LinkDaFichaDto,
  ProvidenciaDoClienteDto,
  ProvidenciasDaFichaDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { AnexarDocumentoDaFichaOutput } from "@/modules/fichas/application/ports/in/anexar-documento-da-ficha.provider";
import type { AtribuirAtividadeDaFichaOutput } from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type { ConcluirFichaOutput } from "@/modules/fichas/application/ports/in/concluir-ficha.provider";
import type { CriarFichaDeAberturaOutput } from "@/modules/fichas/application/ports/in/criar-ficha-de-abertura.provider";
import type { CriarFichaDeAlteracaoOutput } from "@/modules/fichas/application/ports/in/criar-ficha-de-alteracao.provider";
import type { CriarFichaDeTransferenciaOutput } from "@/modules/fichas/application/ports/in/criar-ficha-de-transferencia.provider";
import type { GerirLinkDaFichaOutput } from "@/modules/fichas/application/ports/in/gerir-link-da-ficha.provider";
import type { SalvarPassoDaFichaOutput } from "@/modules/fichas/application/ports/in/salvar-passo-da-ficha.provider";
import {
  anexarDocumentoDoClienteSchema,
  anexarDocumentoSchema,
  atribuirAtividadeSchema,
  buscarNaAbaSchema,
  concluirFichaSchema,
  consultarCepSchema,
  criarFichaDeAlteracaoSchema,
  criarFichaDeTransferenciaSchema,
  enviarFichaSchema,
  gerirLinkSchema,
  linkDoDocumentoDoClienteSchema,
  listarDelegaveisSchema,
  listarDocumentosDoClienteSchema,
  listarDocumentosSchema,
  listarFichasSchema,
  listarProvidenciasDaFichaSchema,
  listarProvidenciasDoClienteSchema,
  marcarProvidenciaDaFichaSchema,
  marcarProvidenciaDoClienteSchema,
  obterDiferencaDaAlteracaoSchema,
  obterFichaSchema,
  obterLinkSchema,
  removerAtividadeSchema,
  removerDocumentoSchema,
  salvarPassoSchema,
  transitarFichaSchema,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import type { GrupoDaBusca } from "@/shared/kernel/busca";
import { ENTRADA_INVALIDA, semDados, toActionResult } from "@/shared/kernel/to-action-result";

export async function criarFichaDeAberturaAction(): Promise<
  ActionResult<CriarFichaDeAberturaOutput>
> {
  return toActionResult(await (await makeCriarFichaDeAbertura()).execute());
}

export async function criarFichaDeAlteracaoAction(
  input: unknown,
): Promise<ActionResult<CriarFichaDeAlteracaoOutput>> {
  const parsed = criarFichaDeAlteracaoSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeCriarFichaDeAlteracao()).execute(parsed.data));
}

export async function obterDiferencaDaAlteracaoAction(
  input: unknown,
): Promise<ActionResult<DiferencaDaAlteracaoDto>> {
  const parsed = obterDiferencaDaAlteracaoSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeObterDiferencaDaAlteracao()).execute(parsed.data.fichaId));
}

export async function criarFichaDeTransferenciaAction(
  input: unknown,
): Promise<ActionResult<CriarFichaDeTransferenciaOutput>> {
  const parsed = criarFichaDeTransferenciaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeCriarFichaDeTransferencia()).execute(parsed.data));
}

export async function salvarPassoDaFichaAction(
  input: unknown,
): Promise<ActionResult<SalvarPassoDaFichaOutput>> {
  const parsed = salvarPassoSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeSalvarPassoDaFicha()).execute(parsed.data));
}

export async function enviarFichaAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = enviarFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  const resultado = await (await makeEnviarFicha()).execute(parsed.data);
  return semDados(resultado);
}

export async function transitarFichaAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = transitarFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  const resultado = await (await makeTransitarFicha()).execute(parsed.data);
  return semDados(resultado);
}

export async function concluirFichaAction(
  input: unknown,
): Promise<ActionResult<ConcluirFichaOutput>> {
  const parsed = concluirFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeConcluirFicha()).execute(parsed.data));
}

export async function listarProvidenciasDaFichaAction(
  input: unknown,
): Promise<ActionResult<ProvidenciasDaFichaDto>> {
  const parsed = listarProvidenciasDaFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeListarProvidenciasDaFicha()).execute(parsed.data.fichaId));
}

export async function marcarProvidenciaDaFichaAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = marcarProvidenciaDaFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return semDados(await (await makeMarcarProvidenciaDaFicha()).execute(parsed.data));
}

export async function listarProvidenciasDoClienteAction(
  input: unknown,
): Promise<ActionResult<ProvidenciaDoClienteDto[]>> {
  const parsed = listarProvidenciasDoClienteSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(
    await (await makeListarProvidenciasDoCliente()).execute(parsed.data.clienteId),
  );
}

export async function marcarProvidenciaDoClienteAction(
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = marcarProvidenciaDoClienteSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return semDados(await (await makeMarcarProvidenciaDoCliente()).execute(parsed.data));
}

export async function gerirLinkAction(
  input: unknown,
): Promise<ActionResult<GerirLinkDaFichaOutput>> {
  const parsed = gerirLinkSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeGerirLinkDaFicha()).execute(parsed.data));
}

export async function obterLinkAction(
  input: unknown,
): Promise<ActionResult<LinkDaFichaDto | null>> {
  const parsed = obterLinkSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeObterLinkDaFicha()).execute(parsed.data.fichaId));
}

export async function listarDelegaveisAction(
  input: unknown,
): Promise<ActionResult<DelegavelDto[]>> {
  const parsed = listarDelegaveisSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  const delegaveis = await makeListarDelegaveisDaFicha();
  return toActionResult(await delegaveis.execute(parsed.data.fichaId));
}

export async function listarFichasAction(input: unknown): Promise<ActionResult<FichaResumoDto[]>> {
  const parsed = listarFichasSchema.safeParse(input ?? {});
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeListarFichas()).execute(parsed.data));
}

export async function obterFichaAction(input: unknown): Promise<ActionResult<FichaDto>> {
  const parsed = obterFichaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeObterFicha()).execute(parsed.data.fichaId));
}

export async function consultarCepAction(input: unknown): Promise<ActionResult<EnderecoPorCepDto>> {
  const parsed = consultarCepSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeConsultarCep()).execute(parsed.data.cep));
}

export async function listarDocumentosAction(
  input: unknown,
): Promise<ActionResult<DocumentosDaFichaDto>> {
  const parsed = listarDocumentosSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeListarDocumentosDaFicha()).execute(parsed.data.fichaId));
}

export async function anexarDocumentoAction(
  formData: FormData,
): Promise<ActionResult<AnexarDocumentoDaFichaOutput>> {
  const parsed = anexarDocumentoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeAnexarDocumentoDaFicha()).execute(parsed.data));
}

export async function anexarDocumentoDoClienteAction(
  formData: FormData,
): Promise<ActionResult<AnexarDocumentoDaFichaOutput>> {
  const parsed = anexarDocumentoDoClienteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeAnexarDocumentoDoCliente()).execute(parsed.data));
}

export async function listarDocumentosDoClienteAction(
  input: unknown,
): Promise<ActionResult<DocumentoDoClienteDto[]>> {
  const parsed = listarDocumentosDoClienteSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(
    await (await makeListarDocumentosDoCliente()).execute(parsed.data.clienteId),
  );
}

export async function obterLinkDoDocumentoDoClienteAction(
  input: unknown,
): Promise<ActionResult<{ url: string }>> {
  const parsed = linkDoDocumentoDoClienteSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(
    await (await makeObterLinkDoDocumentoDoCliente()).execute(parsed.data.documentoId),
  );
}

export async function removerDocumentoAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = removerDocumentoSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  const resultado = await (await makeRemoverDocumentoDaFicha()).execute(parsed.data);
  return semDados(resultado);
}

export async function buscarAtividadesAction(
  input: unknown,
): Promise<ActionResult<GrupoDaBusca[]>> {
  const parsed = buscarNaAbaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeBuscarAtividade()).execute(parsed.data.termo));
}

export async function buscarFichasAction(input: unknown): Promise<ActionResult<GrupoDaBusca[]>> {
  const parsed = buscarNaAbaSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeBuscarFicha()).execute(parsed.data.termo));
}

export async function atribuirAtividadeAction(
  input: unknown,
): Promise<ActionResult<AtribuirAtividadeDaFichaOutput>> {
  const parsed = atribuirAtividadeSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeAtribuirAtividadeDaFicha()).execute(parsed.data));
}

export async function removerAtividadeAction(
  input: unknown,
): Promise<ActionResult<AtribuirAtividadeDaFichaOutput>> {
  const parsed = removerAtividadeSchema.safeParse(input);
  if (!parsed.success) return ENTRADA_INVALIDA;
  return toActionResult(await (await makeRemoverAtividadeDaFicha()).execute(parsed.data));
}
