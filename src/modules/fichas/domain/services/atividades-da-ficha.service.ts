export type AtividadeDaTabela = {
  cnae: string;
  descricao: string;
  regimePossivel: string;
  anexos: string[];
  elegivelFatorR: boolean;
};

export type AtividadeDaFicha = AtividadeDaTabela & { principal: boolean };

function ehAtividadeDaFicha(item: unknown): item is AtividadeDaFicha {
  if (typeof item !== "object" || item === null) return false;
  const candidata = item as Record<string, unknown>;
  return (
    typeof candidata.cnae === "string" &&
    typeof candidata.descricao === "string" &&
    typeof candidata.regimePossivel === "string" &&
    typeof candidata.principal === "boolean" &&
    typeof candidata.elegivelFatorR === "boolean" &&
    Array.isArray(candidata.anexos) &&
    candidata.anexos.every((anexo) => typeof anexo === "string")
  );
}

export function atividadesDoPasso(dados: Record<string, unknown> | undefined): AtividadeDaFicha[] {
  const atividades = dados?.atividades;
  return Array.isArray(atividades) ? atividades.filter(ehAtividadeDaFicha) : [];
}

export function atribuirAtividade(
  atuais: readonly AtividadeDaFicha[],
  escolhida: AtividadeDaTabela,
  principal: boolean,
): AtividadeDaFicha[] {
  const restantes = atuais
    .filter((atividade) => atividade.cnae !== escolhida.cnae)
    .map((atividade) => (principal ? { ...atividade, principal: false } : atividade));
  const copia: AtividadeDaFicha = { ...escolhida, anexos: [...escolhida.anexos], principal };
  return principal ? [copia, ...restantes] : [...restantes, copia];
}

export function removerAtividade(
  atuais: readonly AtividadeDaFicha[],
  cnae: string,
): AtividadeDaFicha[] {
  return atuais.filter((atividade) => atividade.cnae !== cnae);
}
