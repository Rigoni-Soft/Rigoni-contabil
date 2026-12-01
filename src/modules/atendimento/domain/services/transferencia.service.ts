import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import type { Papel } from "@/shared/kernel/papeis";
import { SETOR_SN, type SetorSlug } from "@/shared/kernel/setores";

type Ator = { id: string; papel: Papel; setor: SetorSlug };
type AtendimentoDoSetor = { setor: SetorSlug; funcionarioId: string | null };

export function podeSupervisionar(ator: Ator, atendimento: AtendimentoDoSetor): boolean {
  return (
    ator.papel === "admin" ||
    (ator.papel === "lider_setor" && ator.setor === atendimento.setor) ||
    ator.id === atendimento.funcionarioId
  );
}

export function podeAtender(ator: Ator, atendimento: AtendimentoDoSetor): boolean {
  return ator.id === atendimento.funcionarioId;
}

export function atendidoPeloSimplesNacional(regime: string): boolean {
  return regime === "simples_nacional" || regime === "mei";
}

export function setoresDoCliente(
  ativos: readonly SetorOferecido[],
  regimeDoCliente: string | null,
): SetorOferecido[] {
  const simplesNacionalPermitido =
    regimeDoCliente !== null && atendidoPeloSimplesNacional(regimeDoCliente);
  return ativos.filter((setor) => setor.slug !== SETOR_SN || simplesNacionalPermitido);
}

export function setoresDeDestino(
  origem: SetorSlug,
  ativos: readonly SetorOferecido[],
  regimeDoCliente: string | null,
): SetorOferecido[] {
  return setoresDoCliente(ativos, regimeDoCliente).filter((setor) => setor.slug !== origem);
}
