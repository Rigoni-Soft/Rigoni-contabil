"use server";

import { makeBuscarAtividade, makeBuscarFicha } from "@/main/busca.factory";
import {
  makeAtribuirAtividadeDaFicha,
  makeConsultarCep,
  makeCriarFichaDeAbertura,
  makeEnviarFicha,
  makeListarFichas,
  makeObterFicha,
  makeRemoverAtividadeDaFicha,
  makeSalvarPassoDaFicha,
} from "@/main/fichas.factory";
import type {
  EnderecoPorCepDto,
  FichaDto,
  FichaResumoDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { AtribuirAtividadeDaFichaOutput } from "@/modules/fichas/application/ports/in/atribuir-atividade-da-ficha.provider";
import type { CriarFichaDeAberturaOutput } from "@/modules/fichas/application/ports/in/criar-ficha-de-abertura.provider";
import type { SalvarPassoDaFichaOutput } from "@/modules/fichas/application/ports/in/salvar-passo-da-ficha.provider";
import {
  atribuirAtividadeSchema,
  buscarNaAbaSchema,
  consultarCepSchema,
  enviarFichaSchema,
  listarFichasSchema,
  obterFichaSchema,
  removerAtividadeSchema,
  salvarPassoSchema,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import type { GrupoDaBusca } from "@/shared/kernel/busca";
import { toActionResult } from "@/shared/kernel/to-action-result";

const entradaInvalida = {
  ok: false,
  error: { code: "VALIDATION_ERROR", message: "Dados inválidos." },
} as const;

export async function criarFichaDeAberturaAction(): Promise<
  ActionResult<CriarFichaDeAberturaOutput>
> {
  return toActionResult(await (await makeCriarFichaDeAbertura()).execute());
}

export async function salvarPassoDaFichaAction(
  input: unknown,
): Promise<ActionResult<SalvarPassoDaFichaOutput>> {
  const parsed = salvarPassoSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeSalvarPassoDaFicha()).execute(parsed.data));
}

export async function enviarFichaAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = enviarFichaSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  const resultado = await (await makeEnviarFicha()).execute(parsed.data);
  return resultado.ok ? { ok: true, data: null } : toActionResult(resultado);
}

export async function listarFichasAction(input: unknown): Promise<ActionResult<FichaResumoDto[]>> {
  const parsed = listarFichasSchema.safeParse(input ?? {});
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeListarFichas()).execute(parsed.data));
}

export async function obterFichaAction(input: unknown): Promise<ActionResult<FichaDto>> {
  const parsed = obterFichaSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeObterFicha()).execute(parsed.data.fichaId));
}

export async function consultarCepAction(input: unknown): Promise<ActionResult<EnderecoPorCepDto>> {
  const parsed = consultarCepSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeConsultarCep()).execute(parsed.data.cep));
}

export async function buscarAtividadesAction(
  input: unknown,
): Promise<ActionResult<GrupoDaBusca[]>> {
  const parsed = buscarNaAbaSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeBuscarAtividade()).execute(parsed.data.termo));
}

export async function buscarFichasAction(input: unknown): Promise<ActionResult<GrupoDaBusca[]>> {
  const parsed = buscarNaAbaSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeBuscarFicha()).execute(parsed.data.termo));
}

export async function atribuirAtividadeAction(
  input: unknown,
): Promise<ActionResult<AtribuirAtividadeDaFichaOutput>> {
  const parsed = atribuirAtividadeSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeAtribuirAtividadeDaFicha()).execute(parsed.data));
}

export async function removerAtividadeAction(
  input: unknown,
): Promise<ActionResult<AtribuirAtividadeDaFichaOutput>> {
  const parsed = removerAtividadeSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await (await makeRemoverAtividadeDaFicha()).execute(parsed.data));
}
