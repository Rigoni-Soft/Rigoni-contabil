import type { AtalhoDoCnpj } from "@/presentation/components/organisms/nova-transferencia.component";
import { atalhoDoCnpjEmUso } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { ErrorDto } from "@/shared/dtos/error.dto";
import { cnpjValido } from "@/shared/kernel/cnpj";

export const MENSAGEM_DO_CNPJ_INVALIDO = "Informe um CNPJ válido.";

export type RecusaDaAbertura = { mensagem: string; atalho?: AtalhoDoCnpj };

export function recusaDoCnpjDigitado(cnpj: string): RecusaDaAbertura | null {
  return cnpjValido(cnpj) ? null : { mensagem: MENSAGEM_DO_CNPJ_INVALIDO };
}

export function recusaDoServidor(erro: ErrorDto): RecusaDaAbertura {
  return { mensagem: erro.message, atalho: atalhoDoCnpjEmUso(erro.fields) };
}
