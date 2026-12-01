export type RegistroAcaoDto = {
  id: string;
  ator: string;
  setor: string;
  acao: string;
  alvo: string;
  resultado: string;
  dataHora: string;
};

/** Registro como o feed o mostra: o `ator` segue sendo o id (filtro), `atorNome` é o que a tela exibe. */
export type RegistroDoFeedDto = RegistroAcaoDto & { atorNome: string };
