export type AtorSessaoDto = {
  id: string;
  papel: string;
  setor: string;
  /** O Setor do ator é a recepção ativa (atributo do Setor, não um slug fixo). Ausente conta como recepção: nega o que a recepção não faz. */
  setorEhRecepcao?: boolean;
};

export interface SessaoPort {
  usuarioAtual(): Promise<AtorSessaoDto | null>;
}
