export type SetorDaNavegacaoDto = { slug: string; nome: string };

export interface ListarSetoresDaNavegacaoPort {
  execute(): Promise<SetorDaNavegacaoDto[]>;
}
