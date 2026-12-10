export type AtorDaSessaoDto = { id: string; papel: string; setor: string };

export interface SessaoPort {
  usuarioAtual(): Promise<AtorDaSessaoDto | null>;
}
