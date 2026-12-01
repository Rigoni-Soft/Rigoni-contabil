export type SetorDaNavegacaoDto = { slug: string; nome: string };

export type AtorDaNavegacaoDto = { papel: string; setor: string };

export interface ListarSetoresDaNavegacaoPort {
  execute(ator: AtorDaNavegacaoDto): Promise<SetorDaNavegacaoDto[]>;
}
