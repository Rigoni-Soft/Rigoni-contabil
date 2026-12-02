import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { SETOR_ADM, SETOR_RH, SETOR_SN } from "@/shared/kernel/setores";

const RESPONSAVEL_OUTRO_SETOR_LABEL = "Responsável de outro setor";

export const PAPEIS = ["admin", "lider_setor", "funcionario"] as const;
export type Papel = (typeof PAPEIS)[number];
export const PAPEL_ADMIN: Papel = "admin";

export const PAPEL_LABEL: Record<string, string> = {
  admin: "Admin",
  lider_setor: "Líder de setor",
  funcionario: "Funcionário",
};

export type PapelCadastravel = "lider_setor" | "funcionario";

export const SEM_RESPONSAVEL_LABEL = "Sem responsável";
export const SEM_RESPONSAVEL_ID = "sem_responsavel";

export function rotuloResponsavel(id: string | null, nome: string | null): string {
  return id ? (nome ?? RESPONSAVEL_OUTRO_SETOR_LABEL) : SEM_RESPONSAVEL_LABEL;
}

// Líder e Funcionário do setor Administrativo, com o mesmo poder sobre Setores e pessoas
// (ADR 0014 e 0015). O Papel Admin não conta. O banco repete em `e_do_adm()`.
export function ehDoAdm(papel: string, setor: string): boolean {
  return setor === SETOR_ADM && (papel === "lider_setor" || papel === "funcionario");
}

export function podeEditarCadastroOperacional(papel: string, setor: string): boolean {
  return pode({ papel, setor }, "editar_cadastro_operacional");
}

export function podeGerirParcelamento(papel: string, setorDoAtor: string, setor: string): boolean {
  return pode({ papel, setor: setorDoAtor }, "gerir_parcelamento", { setorDoParcelamento: setor });
}

export function podeOperarParcelamento(papel: string, setor: string): boolean {
  return (
    podeGerirParcelamento(papel, setor, SETOR_SN) || podeGerirParcelamento(papel, setor, SETOR_RH)
  );
}

export function podeVerDashboardDoSetor(
  papel: string,
  setorDoAtor: string,
  setor: string,
): boolean {
  return papel === "admin" || setorDoAtor === setor;
}

export function usaCadastroDoRh(papel: string, setor: string): boolean {
  return papel !== "admin" && setor === SETOR_RH;
}

export function podeEditarCadastroRh(papel: string, setor: string): boolean {
  return pode({ papel, setor }, "editar_cadastro_rh");
}

export function podeAtribuirResponsavel(papel: string, setorEhRecepcao: boolean): boolean {
  return pode({ papel, setor: "", setorEhRecepcao }, "atribuir_responsavel");
}

export function veCarteiraInteira(papel: string): boolean {
  return papel === "admin" || papel === "lider_setor";
}

export function podeAnexarAlteracaoContratual(papel: string): boolean {
  return pode({ papel, setor: "" }, "anexar_alteracao_contratual");
}

export function podeVerAcompanhamentoRh(papel: string, setor: string): boolean {
  return papel === "admin" || setor === SETOR_RH;
}

export function podeMarcarAcompanhamentoRh(papel: string, setor: string): boolean {
  return papel === "funcionario" && setor === SETOR_RH;
}

export function ehResponsavelRhDoCliente(
  ator: { id: string; papel: string; setor: string },
  responsavelId: string | null | undefined,
): boolean {
  return podeMarcarAcompanhamentoRh(ator.papel, ator.setor) && responsavelId === ator.id;
}

export function podeGerirServicosRh(papel: string, setor: string): boolean {
  return papel === "lider_setor" && setor === SETOR_RH;
}

export function podeVerAcompanhamentoDosFuncionariosRh(papel: string, setor: string): boolean {
  return papel === "admin" || (papel === "lider_setor" && setor === SETOR_RH);
}

export function podeGerirConvencaoRh(papel: string, setor: string): boolean {
  return papel === "admin" || (papel === "lider_setor" && setor === SETOR_RH);
}
