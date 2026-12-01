import type { SetoresProvider } from "../src/modules/atendimento/application/ports/out/setores.provider";
import type { SetorOferecido } from "../src/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import { ListarSetores } from "../src/modules/setores/application/use-cases/listar-setores.use-case";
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
  const listarSetores = new ListarSetores(
    { listarTodos: async () => ok(ativos.map((setor) => ({ ...setor, ativo: true }))) },
    { registrar: () => undefined },
  );
  return { listar: () => listarSetores.execute() };
}
