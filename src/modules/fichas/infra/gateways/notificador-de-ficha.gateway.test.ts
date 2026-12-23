/** @jest-environment node */
import { createClient } from "@supabase/supabase-js";

import { NotificadorDeFichaGateway } from "@/modules/fichas/infra/gateways/notificador-de-ficha.gateway";

import { URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";

const NOMES = [
  "Admin",
  "Funcionário do ADM",
  "Funcionário do Societário",
  "Líder do Societário",
  "Funcionário do SN não Responsável",
  "Funcionário da Recepção Responsável",
] as const;
type Nome = (typeof NOMES)[number];

const ator = (nome: Nome) => CASOS_DA_FICHA.find((caso) => caso.nome === nome && !caso.delegado)!;

const ids = {} as Record<Nome, string>;
const fichasCriadas: string[] = [];

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
  const { data, error } = await adminDoBanco().from("perfis").select("id, email");
  if (error) throw new Error(error.message);
  for (const nome of NOMES) ids[nome] = data.find((p) => p.email === ator(nome).email)!.id;
});

afterAll(async () => {
  await adminDoBanco().from("fichas").delete().in("id", fichasCriadas);
  await removerAtores(CASOS_DA_FICHA);
});

async function fichaCom(evento: string, autor: Nome | null, extra: Record<string, unknown> = {}) {
  const id = crypto.randomUUID();
  fichasCriadas.push(id);
  const banco = adminDoBanco();
  const gravacoes = [
    await banco
      .from("fichas")
      .insert({ id, tipo: "abertura", criada_por: ids["Funcionário do ADM"], ...extra }),
    await banco.from("ficha_passos").insert({
      ficha_id: id,
      passo: "empresa",
      dados: { razaoSocial: ["Padaria Pão Quente Ltda"] },
      atualizado_por: ids["Funcionário do ADM"],
    }),
    await banco.from("ficha_linha_do_tempo").insert({
      ficha_id: id,
      evento,
      ator_id: autor ? ids[autor] : null,
      ator_nome: autor ?? "Prospect",
      motivo: "Falta o telefone.",
    }),
  ];
  const falha = gravacoes.find(({ error }) => error);
  if (falha?.error) throw new Error(falha.error.message);
  return id;
}

async function notificarComo(autor: Nome | null, fichaId: string) {
  const cliente = autor ? await entrarComoAtor(ator(autor)) : adminDoBanco();
  return new NotificadorDeFichaGateway(cliente).notificar(fichaId);
}

async function avisos(fichaId: string) {
  const { data, error } = await adminDoBanco()
    .from("notificacoes")
    .select("destinatario_id, tipo, mensagem")
    .eq("ficha_id", fichaId);
  if (error) throw new Error(error.message);
  return data;
}

const quemRecebeu = (linhas: { destinatario_id: string }[]) =>
  NOMES.filter((nome) => linhas.some((linha) => linha.destinatario_id === ids[nome]));

const DESCRICAO = "Abertura de empresa: Padaria Pão Quente Ltda";
const ADM: Nome = "Funcionário do ADM";
const SOCIETARIO: Nome[] = ["Funcionário do Societário", "Líder do Societário"];

describe("notificar_ficha: os destinatários por tipo", () => {
  it.each<[string, Nome | null, string, Nome[]]>([
    ["link_gerado", ADM, "formulario_link_gerado", ["Admin"]],
    ["link_gerado", "Admin", "formulario_link_gerado", [ADM]],
    ["enviada_pelo_prospect", null, "formulario_enviado_pelo_prospect", ["Admin", ADM]],
    ["enviada_ao_adm", "Admin", "formulario_enviado_ao_adm", [ADM]],
    ["enviada", ADM, "formulario_para_confirmar", ["Admin"]],
    ["confirmada", "Admin", "formulario_confirmado", [ADM, ...SOCIETARIO]],
    ["devolvida", "Admin", "formulario_devolvido", [ADM]],
    ["devolvida", "Líder do Societário", "formulario_devolvido", ["Admin", ADM]],
    ["cancelamento_pedido", "Admin", "formulario_cancelamento_pedido", SOCIETARIO],
    [
      "cancelamento_anuido",
      "Líder do Societário",
      "formulario_cancelamento_anuido",
      ["Admin", ADM],
    ],
    [
      "cancelamento_negado",
      "Líder do Societário",
      "formulario_cancelamento_negado",
      ["Admin", ADM],
    ],
  ])("%s por %s vira %s", async (evento, autor, tipo, esperados) => {
    const id = await fichaCom(evento, autor);

    expect((await notificarComo(autor, id)).ok).toBe(true);

    const linhas = await avisos(id);
    expect(new Set(linhas.map((linha) => linha.tipo))).toEqual(new Set([tipo]));
    expect(quemRecebeu(linhas)).toEqual(NOMES.filter((nome) => esperados.includes(nome)));
  });

  it("o delegado recebe o que está para confirmar", async () => {
    const id = await fichaCom("enviada", ADM, { delegado_id: ids["Líder do Societário"] });

    await notificarComo(ADM, id);

    expect(quemRecebeu(await avisos(id))).toEqual(["Admin", "Líder do Societário"]);
  });

  it("a mensagem diz a Ficha, quem gerou o link e o motivo da devolução", async () => {
    const link = await fichaCom("link_gerado", ADM);
    const devolvida = await fichaCom("devolvida", "Admin");
    await notificarComo(ADM, link);
    await notificarComo("Admin", devolvida);

    expect((await avisos(link))[0].mensagem).toBe(`${DESCRICAO} (por ${ADM})`);
    expect((await avisos(devolvida))[0].mensagem).toBe(`${DESCRICAO}. Motivo: Falta o telefone.`);
  });

  it("cada evento avisa uma vez, e só a pedido de quem o fez", async () => {
    const id = await fichaCom("confirmada", "Admin");

    await notificarComo(ADM, id);
    expect(await avisos(id)).toEqual([]);

    await notificarComo("Admin", id);
    const primeira = (await avisos(id)).length;
    await notificarComo("Admin", id);

    expect(primeira).toBeGreaterThan(0);
    expect(await avisos(id)).toHaveLength(primeira);
  });

  it("delegar não avisa", async () => {
    const id = await fichaCom("delegada", "Admin");

    await notificarComo("Admin", id);

    expect(await avisos(id)).toEqual([]);
  });

  it("anon não chama", async () => {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    const { error } = await anon.rpc("notificar_ficha", { p_ficha_id: crypto.randomUUID() });

    expect(error?.code).toBe("42501");
  });
});
