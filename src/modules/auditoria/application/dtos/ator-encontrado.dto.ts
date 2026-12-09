export type AtorEncontradoDto = {
  id: string;
  nome: string;
  setor?: string;
  papel?: string;
};

export type AtoresEncontradosDto = {
  atores: AtorEncontradoDto[];
  temMais: boolean;
};
