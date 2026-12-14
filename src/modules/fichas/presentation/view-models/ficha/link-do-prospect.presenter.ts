import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { quandoFormatado } from "./ficha.presenter";

const RECADO =
  "O link só aparece na hora em que é gerado: se não o copiou, gere outro ou reabra o mesmo.";

const ROTULOS = { ativo: "Ativo", expirado: "Expirado", revogado: "Revogado" } as const;

export function situacaoDoLink(link: LinkDaFichaDto | null | undefined) {
  if (!link) return undefined;
  const gerado = `Gerado por ${link.geradoPorNome} em ${quandoFormatado(link.geradoEm)}.`;
  const validade = {
    ativo: `Expira em ${quandoFormatado(link.expiraEm)}. ${RECADO}`,
    expirado: `Expirou em ${quandoFormatado(link.expiraEm)}.`,
    revogado: "Não abre mais a Ficha.",
  }[link.estado];
  return { rotulo: ROTULOS[link.estado], detalhe: `${gerado} ${validade}` };
}

export function linkParaEnviar(origem: string, token: string) {
  const url = `${origem}/ficha/${token}`;
  return {
    url,
    mensagem: [
      "Olá! Para abrirmos a sua empresa, preencha a ficha pelo link abaixo. Ele vale por 7 dias.",
      url,
      "Se tiver alguma dúvida, é só responder esta mensagem. Rigoni Contabilidade",
    ].join("\n\n"),
  };
}
