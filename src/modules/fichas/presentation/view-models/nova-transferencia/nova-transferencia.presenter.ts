import type { AtalhoDoCnpj } from "@/presentation/components/organisms/nova-transferencia.component";
import { atalhoDoCnpjEmUso } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import type { ErrorDto } from "@/shared/dtos/error.dto";
import { cnpjValido } from "@/shared/kernel/cnpj";
import { MENSAGEM_CNPJ_DA_TRANSFERENCIA } from "@/shared/kernel/minimos-da-ficha";

export type RecusaDaAbertura = { mensagem: string; atalho?: AtalhoDoCnpj };

export function recusaDoCnpjDigitado(cnpj: string): RecusaDaAbertura | null {
  return cnpjValido(cnpj) ? null : { mensagem: MENSAGEM_CNPJ_DA_TRANSFERENCIA };
}

export function recusaDoServidor(erro: ErrorDto): RecusaDaAbertura {
  return { mensagem: erro.message, atalho: atalhoDoCnpjEmUso(erro.fields) };
}
