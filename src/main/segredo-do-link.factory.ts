import "server-only";

export const SEGREDO_DO_LINK_PLACEHOLDER = "segredo-link-falso";

export function exigirSegredoDoLink(segredo: string, producao: boolean): string {
  if (producao && segredo === SEGREDO_DO_LINK_PLACEHOLDER) {
    throw new Error("Link de formulário bloqueado em produção: defina FICHA_LINK_SEGREDO.");
  }
  return segredo;
}
