"use server";

import {
  makeConsultarCep,
  makeCriarFichaDeAbertura,
  makeEnviarFicha,
  makeListarFichas,
  makeObterFicha,
  makeSalvarPassoDaFicha,
} from "@/main/fichas.factory";
import type {
  EnderecoPorCepDto,
  FichaDto,
  FichaResumoDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { CriarFichaDeAberturaOutput } from "@/modules/fichas/application/ports/in/criar-ficha-de-abertura.provider";
import type { SalvarPassoDaFichaOutput } from "@/modules/fichas/application/ports/in/salvar-passo-da-ficha.provider";
import {
  consultarCepSchema,
  enviarFichaSchema,
  listarFichasSchema,
  obterFichaSchema,
  salvarPassoSchema,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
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
