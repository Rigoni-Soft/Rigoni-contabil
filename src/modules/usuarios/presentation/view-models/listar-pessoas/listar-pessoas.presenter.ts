type PessoaComSituacao = { desativado: boolean; desativacaoPendente: boolean };

export function setoresParaOFiltro(
  rotulosDeSetor: Record<string, string>,
): Array<[slug: string, nome: string]> {
  return Object.entries(rotulosDeSetor).sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"));
}

export function pessoasVisiveisNaLista<T extends PessoaComSituacao>(pessoas: T[]): T[] {
  return pessoas.filter((pessoa) => !pessoa.desativado || pessoa.desativacaoPendente);
}
