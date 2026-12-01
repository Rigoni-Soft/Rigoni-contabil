import type { SetoresProvider } from "../src/modules/atendimento/application/ports/out/setores.provider";
import type { SetorOferecido } from "../src/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import { ok } from "../src/shared/kernel/result";

export const SETORES_DE_TESTE: SetorOferecido[] = [
  { slug: "administrativo", nome: "Administrativo", recepcao: false },
  { slug: "condominios", nome: "Condomínios", recepcao: false },
  { slug: "contabil", nome: "Contábil", recepcao: false },
  { slug: "financeiro", nome: "Financeiro", recepcao: false },
  { slug: "recepcao", nome: "Recepção", recepcao: true },
  { slug: "rh", nome: "RH", recepcao: false },
  { slug: "simples_nacional", nome: "Simples Nacional", recepcao: false },
  { slug: "societario", nome: "Societário", recepcao: false },
  { slug: "tributario", nome: "Tributário", recepcao: false },
];

export function setoresDeTeste(ativos: SetorOferecido[] = SETORES_DE_TESTE): SetoresProvider {
  return {
    listar: async () =>
      ok({
        ativos,
        rotulos: Object.fromEntries(ativos.map((s) => [s.slug, s.nome])),
        recepcao: ativos.find((s) => s.recepcao)?.slug ?? null,
      }),
  };
}
