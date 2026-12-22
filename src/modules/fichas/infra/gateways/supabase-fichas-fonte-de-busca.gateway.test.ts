import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichasFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-fichas-fonte-de-busca.gateway";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";

const MARCA = `zbusca${crypto.randomUUID().slice(0, 8)}`;
const idsCriados: string[] = [];

async function fichaDaBusca(nome: string, verificada: boolean) {
  const adm = CASOS_DA_FICHA.find((caso) => caso.nome === "Funcionário do ADM");
  if (!adm) throw new Error("Caso Funcionário do ADM sumiu");
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const repositorio = new SupabaseFichaRepository(await entrarComoAtor(adm));
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  for (const resultado of [
    await repositorio.criar(ficha.value),
    await repositorio.salvarPasso(id, "empresa", { razaoSocial: [nome] }),
  ]) {
    if (!resultado.ok) throw new Error(resultado.error.message);
  }
  if (verificada) {
    const { error } = await adminDoBanco()
      .from("fichas")
      .update({ verificada_em: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
  }
  return id;
}

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("busca de formulários", () => {
  it("diz se a Ficha foi verificada e acha pelo nome da empresa", async () => {
    const verificada = await fichaDaBusca(`${MARCA} Verificada Ltda`, true);
    const naoVerificada = await fichaDaBusca(`${MARCA} Pendente Ltda`, false);

    const achados = await new SupabaseFichasFonteDeBusca(adminDoBanco()).buscar({
      padroes: [MARCA],
      limite: 10,
    });

    expect(achados.ok).toBe(true);
    const porId = new Map((achados.ok ? achados.value : []).map((item) => [item.id, item]));
    expect(porId.get(verificada)?.dados).toMatchObject({ tipo: "abertura", verificada: "sim" });
    expect(porId.get(naoVerificada)?.dados).toMatchObject({ tipo: "abertura", verificada: "" });
  });
});
