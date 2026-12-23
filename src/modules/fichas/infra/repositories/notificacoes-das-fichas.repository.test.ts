/** @jest-environment node */
import { NotificarPendenciasDasFichas } from "@/modules/fichas/application/use-cases/notificar-pendencias-das-fichas.use-case";
import { SupabaseNotificacoesDasFichasRepository } from "@/modules/fichas/infra/repositories/notificacoes-das-fichas.repository";

import {
  adminDoBanco,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";

const fichasCriadas: string[] = [];
const ids: Record<string, string> = {};

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
  const { data, error } = await adminDoBanco().from("perfis").select("id, email");
  if (error) throw new Error(error.message);
  for (const caso of CASOS_DA_FICHA) {
    ids[caso.nome] = data.find((perfil) => perfil.email === caso.email)!.id;
  }
});

afterAll(async () => {
  await adminDoBanco().from("fichas").delete().in("id", fichasCriadas);
  await removerAtores(CASOS_DA_FICHA);
});

const DIA_EM_MS = 86_400_000;
const emDias = (dias: number) => new Date(Date.now() + dias * DIA_EM_MS).toISOString().slice(0, 10);

async function gravar(consulta: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await consulta;
  if (error) throw new Error(error.message);
}

async function ficha(
  estado: string,
  empresa: Record<string, unknown>,
  catalogo: unknown = null,
  tipo = "abertura",
) {
  const id = crypto.randomUUID();
  fichasCriadas.push(id);
  const autor = ids["Funcionário do ADM"];
  await gravar(
    adminDoBanco().from("fichas").insert({
      id,
      tipo,
      estado,
      criada_por: autor,
      catalogo_de_providencias: catalogo,
    }),
  );
  await gravar(
    adminDoBanco()
      .from("ficha_passos")
      .insert({ ficha_id: id, passo: "empresa", dados: empresa, atualizado_por: autor }),
  );
  return id;
}

async function avisos(fichaId: string) {
  const { data, error } = await adminDoBanco()
    .from("notificacoes")
    .select("destinatario_id, tipo, mensagem, dados")
    .eq("ficha_id", fichaId);
  if (error) throw new Error(error.message);
  return data;
}

const executar = () =>
  new NotificarPendenciasDasFichas(
    new SupabaseNotificacoesDasFichasRepository(adminDoBanco()),
  ).execute();

const EMPRESA = { razaoSocial: ["Padaria Pão Quente Ltda"] };

describe("jobs de aviso das Fichas no banco", () => {
  it.each([
    ["abertura", "Abertura de empresa"],
    ["transferencia", "Transferência"],
  ])("o link expirado sem envio de %s avisa o ADM uma vez", async (tipo, rotulo) => {
    const id = await ficha("rascunho", EMPRESA, null, tipo);
    await gravar(
      adminDoBanco()
        .from("ficha_links")
        .insert({
          ficha_id: id,
          token_hash: id.replace(/-/g, "").repeat(2),
          gerado_por: ids["Funcionário do ADM"],
          expira_em: new Date(Date.now() - DIA_EM_MS).toISOString(),
        }),
    );

    await executar();
    const primeira = await avisos(id);
    await executar();

    const quem = primeira.map((aviso) => aviso.destinatario_id);
    expect(quem).toContain(ids["Funcionário do ADM"]);
    expect(quem).not.toContain(ids["Admin"]);
    expect(quem).not.toContain(ids["Líder do Societário"]);
    expect(primeira[0]).toMatchObject({
      tipo: "formulario_link_expirado",
      mensagem: `${rotulo}: Padaria Pão Quente Ltda`,
    });
    expect(await avisos(id)).toHaveLength(primeira.length);
  });

  it("o prazo a vencer avisa o Líder do Societário uma vez, e a vencida de novo", async () => {
    const modelo = {
      chave: "procuracao",
      nome: "Procuração da Receita",
      tipos: ["abertura"],
      regimes: null,
      obrigatoria: false,
      documento: null,
      prazoDias: 30,
      ordem: 1,
    };
    const id = await ficha("confirmada", { ...EMPRESA, data: emDias(-25) }, [modelo]);

    await executar();
    await executar();
    const aVencer = await avisos(id);

    expect(aVencer.map((aviso) => aviso.tipo)).toEqual(aVencer.map(() => "providencia_a_vencer"));
    expect(aVencer.map((aviso) => aviso.destinatario_id)).toContain(ids["Líder do Societário"]);
    expect(aVencer.map((aviso) => aviso.destinatario_id)).not.toContain(
      ids["Funcionário do Societário"],
    );
    expect(aVencer[0].dados).toEqual({
      empresa: "Padaria Pão Quente Ltda",
      providencia: "Procuração da Receita",
      prazo: emDias(5),
    });

    await gravar(
      adminDoBanco()
        .from("ficha_passos")
        .update({ dados: { ...EMPRESA, data: emDias(-40) } })
        .eq("ficha_id", id),
    );
    await executar();

    const todos = await avisos(id);
    expect(todos.filter((aviso) => aviso.tipo === "providencia_vencida")).toHaveLength(
      aVencer.length,
    );
    expect(todos).toHaveLength(aVencer.length * 2);

    await gravar(
      adminDoBanco()
        .from("ficha_passos")
        .update({ dados: { ...EMPRESA, data: emDias(-27) } })
        .eq("ficha_id", id),
    );
    await executar();

    expect(await avisos(id)).toHaveLength(aVencer.length * 3);
  });

  it("o job grava o evento que a transição deixou pendente", async () => {
    const id = await ficha("rascunho", EMPRESA);
    await gravar(
      adminDoBanco().from("ficha_linha_do_tempo").insert({
        ficha_id: id,
        evento: "enviada_ao_adm",
        ator_id: ids["Admin"],
        ator_nome: "Admin",
      }),
    );

    await executar();
    const primeira = await avisos(id);
    await executar();

    expect(primeira.map((linha) => linha.destinatario_id)).toContain(ids["Funcionário do ADM"]);
    expect(primeira[0].tipo).toBe("formulario_enviado_ao_adm");
    expect(await avisos(id)).toHaveLength(primeira.length);
  });

  it("lê os prazos além do teto de linhas do PostgREST", async () => {
    const paginas = [1000, 1, 0].map((tamanho, pagina) =>
      Array.from({ length: tamanho }, (_, i) => ({
        ficha_id: `f${pagina}-${i}`,
        chave: "procuracao",
        prazo: "2026-03-09",
      })),
    );
    const consulta = {
      not: () => consulta,
      order: () => consulta,
      range: async () => ({ data: paginas.shift(), error: null }),
    };
    const cliente = { rpc: () => consulta } as unknown as ReturnType<typeof adminDoBanco>;

    const lidas = await new SupabaseNotificacoesDasFichasRepository(cliente).listarPrazosEmAberto();

    expect(lidas.ok && lidas.value).toHaveLength(1001);
  });
});
