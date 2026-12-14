import type {
  FichaPeloTokenDto,
  ProspectRepository,
} from "@/modules/fichas/application/ports/out/prospect.repository";
import { situacaoDoProspect } from "@/modules/fichas/domain/services/acesso-do-prospect.service";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import { FORMATO_DO_TOKEN, hashDoToken } from "@/shared/kernel/token-do-link";

export const INDISPONIVEL = "Este link não está mais disponível.";

export type FichaAberta = { hash: string; ficha: FichaPeloTokenDto };

export async function lerPeloToken(
  prospects: ProspectRepository,
  token: string,
  agora: Date,
): Promise<Result<(FichaAberta & { situacao: "aberta" | "recebida" }) | null, AppError>> {
  if (!FORMATO_DO_TOKEN.test(token)) return ok(null);
  const hash = await hashDoToken(token);
  const lida = await prospects.abrir(hash);
  if (!lida.ok) return lida;
  const ficha = lida.value;
  const situacao = situacaoDoProspect(ficha && { ...ficha, estadoDaFicha: ficha.estado }, agora);
  return ok(!ficha || situacao === "indisponivel" ? null : { hash, ficha, situacao });
}

export async function abrirParaEscrever(
  prospects: ProspectRepository,
  token: string,
  limite: { tipo: "escrita" | "upload"; maximo: number },
  agora: Date,
): Promise<Result<FichaAberta, AppError>> {
  const lida = await lerPeloToken(prospects, token, agora);
  if (!lida.ok) return lida;
  if (!lida.value) return err(new NotFoundError(INDISPONIVEL));
  const { hash, ficha, situacao } = lida.value;
  if (situacao === "recebida") return err(new ConflictError("O formulário já foi recebido."));

  const dentro = await prospects.consumir(hash, limite.tipo, limite.maximo);
  if (!dentro.ok) return dentro;
  if (!dentro.value) {
    return err(new ValidationError("Muitas tentativas seguidas. Aguarde um minuto."));
  }
  return ok({ hash, ficha });
}
