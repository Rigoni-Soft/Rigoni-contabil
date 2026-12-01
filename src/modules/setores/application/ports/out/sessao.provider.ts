export type AtorDaSessaoDto = { papel: string; setor: string };

export interface SessaoPort {
  usuarioAtual(): Promise<AtorDaSessaoDto | null>;
}
