export type RegistroAcaoDto = {
  id: string;
  ator: string;
  setor: string;
  acao: string;
  alvo: string;
  resultado: string;
  dataHora: string;
};

export type RegistroDoFeedDto = RegistroAcaoDto & { atorNome: string };
