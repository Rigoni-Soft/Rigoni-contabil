import { ehDoAdm, PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { SETOR_ADM } from "@/shared/kernel/setores";

export type AcaoSobrePessoa =
  "cadastrar" | "promover" | "rebaixar" | "desativar" | "reativar" | "mover";

export type AtorDaMatriz = { id: string; papel: string; setor: string };

// Em `cadastrar`, papel e Setor são os da conta nova; nas demais ações, os atuais da pessoa.
export type AlvoDaMatriz = { id?: string; papel: string; setor: string; ultimoDoAdm?: boolean };

const SO_O_ADM = "Só o setor Administrativo faz essa ação com pessoas.";

// A única regra de quem age sobre quem (ADR 0015). O banco a repete em `pode_sobre_pessoa()`, e a
// mesma tabela de casos confere as duas pontas.
export function motivoDaRecusa(
  ator: AtorDaMatriz,
  acao: AcaoSobrePessoa,
  alvo: AlvoDaMatriz,
): string | null {
  if (alvo.papel === PAPEL_ADMIN) return "A conta de Admin não é gerida por aqui.";
  const sobreSi = alvo.id === ator.id;
  if (sobreSi && acao === "desativar") return "Você não pode desativar a própria conta.";
  if (sobreSi && (acao === "promover" || acao === "rebaixar")) {
    return "Você não pode alterar o próprio papel.";
  }
  const ehAdmin = ator.papel === PAPEL_ADMIN;
  if (acao === "cadastrar" && alvo.papel === "funcionario") {
    const lidera = ator.papel === "lider_setor" && ator.setor === alvo.setor;
    return lidera || (ehAdmin && alvo.setor === SETOR_ADM)
      ? null
      : "Só o Líder cadastra Funcionário, e só no próprio Setor.";
  }
  if (ehAdmin && (alvo.setor !== SETOR_ADM || acao === "mover")) {
    return "O Admin só age dentro do setor Administrativo.";
  }
  if (!ehAdmin && !ehDoAdm(ator.papel, ator.setor)) return SO_O_ADM;
  if (alvo.ultimoDoAdm && (acao === "desativar" || acao === "mover")) {
    return "Não se desativa nem se move o último usuário ativo do setor Administrativo.";
  }
  return null;
}

// O Admin não conta: sobra quem de fato gere (e `ativos` já exclui os desativados).
export function ehUltimoDoAdm(alvoId: string, ativos: AtorDaMatriz[]): boolean {
  const doAdm = ativos.filter((p) => ehDoAdm(p.papel, p.setor));
  return doAdm.length === 1 && doAdm[0].id === alvoId;
}

// A lista de `/admin/usuarios` segue só do Admin. TODO(#405): a leitura do ADM chega com a tela dele.
export function podeListarPessoas(ator: AtorDaMatriz): boolean {
  return ator.papel === PAPEL_ADMIN;
}

export type PessoaDaMatriz = AlvoDaMatriz & {
  id: string;
  desativado: boolean;
  desativacaoPendente: boolean;
};

type AcaoSobreQuemExiste = Exclude<AcaoSobrePessoa, "cadastrar">;

const CABE_NO_ESTADO: Record<AcaoSobreQuemExiste, (pessoa: PessoaDaMatriz) => boolean> = {
  promover: (p) => !p.desativado && p.papel === "funcionario",
  rebaixar: (p) => !p.desativado && p.papel === "lider_setor",
  desativar: (p) => !p.desativado || p.desativacaoPendente,
  reativar: (p) => p.desativado,
  mover: (p) => !p.desativado && p.papel === "funcionario",
};

export function acoesPermitidas(ator: AtorDaMatriz, pessoa: PessoaDaMatriz): AcaoSobreQuemExiste[] {
  return (Object.keys(CABE_NO_ESTADO) as AcaoSobreQuemExiste[]).filter(
    (acao) => CABE_NO_ESTADO[acao](pessoa) && motivoDaRecusa(ator, acao, pessoa) === null,
  );
}
