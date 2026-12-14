import { atividadesDoPasso } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import { estadoDoLink } from "@/modules/fichas/domain/value-objects/estado-do-link.vo";
import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";

export const VERSAO_DO_CONSENTIMENTO = "provisoria-2026-12";
export const ESCRITAS_POR_MINUTO = 60;
export const UPLOADS_POR_MINUTO = 10;

const CAMPOS_DA_EMPRESA = [
  "razaoSocial",
  "data",
  "porte",
  "nomeFantasia",
  "telefone",
  "email",
] as const;

const CAMPOS_DO_PASSO: Readonly<Record<string, readonly string[]>> = {
  empresa: CAMPOS_DA_EMPRESA,
  endereco: ["cep", "logradouro", "numero", "complemento", "bairro", "cidade", "uf"],
  contatos: ["contatos"],
  socios: ["socios"],
};

export type SituacaoDoProspect = "aberta" | "recebida" | "indisponivel";

export function situacaoDoProspect(
  link: { expiraEm: string; revogadoEm: string | null; estadoDaFicha: string } | null,
  agora: Date,
): SituacaoDoProspect {
  if (!link || link.estadoDaFicha === "cancelada") return "indisponivel";
  if (estadoDoLink(link, agora) !== "ativo") return "indisponivel";
  return link.estadoDaFicha === "rascunho" ? "aberta" : "recebida";
}

function camposDe(tipo: TipoDeFichaValor, passo: string): readonly string[] {
  const campos = CAMPOS_DO_PASSO[passo] ?? [];
  return passo === "empresa" && tipo === "transferencia" ? [...campos, "escritorioAntigo"] : campos;
}

export function camposProibidos(
  tipo: TipoDeFichaValor,
  passo: string,
  dados: Record<string, unknown>,
): string[] {
  const permitidos = camposDe(tipo, passo);
  if (permitidos.length === 0) return [passo];
  return Object.keys(dados).filter((campo) => !permitidos.includes(campo));
}

const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanear(valor: unknown): unknown {
  if (typeof valor === "string") return valor.replace(CONTROLE, "").trim();
  if (Array.isArray(valor)) return valor.map(sanear);
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(Object.entries(valor).map(([chave, item]) => [chave, sanear(item)]));
}

export function passosDoProspect(
  tipo: TipoDeFichaValor,
  passos: DadosDosPassos,
): Record<string, Record<string, unknown>> {
  const visiveis = Object.keys(CAMPOS_DO_PASSO).map((passo) => {
    const permitidos = camposDe(tipo, passo);
    const dados = Object.entries(passos[passo] ?? {}).filter(([campo]) =>
      permitidos.includes(campo),
    );
    return [passo, Object.fromEntries(dados)] as const;
  });
  const atividades = atividadesDoPasso(passos.atividade).map(({ cnae, descricao, principal }) => ({
    cnae,
    descricao,
    principal,
  }));
  return { ...Object.fromEntries(visiveis), atividade: { atividades } };
}
