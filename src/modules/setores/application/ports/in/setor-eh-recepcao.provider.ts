export interface SetorEhRecepcaoPort {
  execute(setor: string): Promise<boolean>;
}
