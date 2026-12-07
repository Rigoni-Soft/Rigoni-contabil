const RESPONSAVEL_OUTRO_SETOR_LABEL = "Responsável de outro setor";

export const SEM_RESPONSAVEL_LABEL = "Sem responsável";
export const SEM_RESPONSAVEL_ID = "sem_responsavel";

export function rotuloResponsavel(id: string | null, nome: string | null): string {
  return id ? (nome ?? RESPONSAVEL_OUTRO_SETOR_LABEL) : SEM_RESPONSAVEL_LABEL;
}

export function podeVerSemResponsavel(papel: string, setorDoAtor: string, setor: string): boolean {
  return papel === "admin" || (papel === "lider_setor" && setorDoAtor === setor);
}
