export type AtorSessaoDto = {
  id: string;
  papel: string;
  setor: string;
  setorEhRecepcao?: boolean;
};

export interface SessaoPort {
  usuarioAtual(): Promise<AtorSessaoDto | null>;
}
