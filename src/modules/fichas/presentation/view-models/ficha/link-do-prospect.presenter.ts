import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { quandoFormatado } from "./ficha.presenter";

export function situacaoDoLink(link: LinkDaFichaDto | null | undefined) {
  if (!link || link.estado === "revogado") return undefined;
  if (link.estado === "expirado") {
    return { detalhe: `O último link expirou em ${quandoFormatado(link.expiraEm)}.` };
  }
  const validade = `Expira em ${quandoFormatado(link.expiraEm)}.`;
  return link.token
    ? { rotulo: "Ativo", detalhe: validade }
    : { detalhe: `Este link não pode ser exibido. Revogue para gerar outro. ${validade}` };
}

export const enderecoDoLink = (origem: string, token: string) => `${origem}/ficha/${token}`;
