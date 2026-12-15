import { createHmac } from "node:crypto";

import type { APIRequestContext } from "@playwright/test";

import { MENU_DA_URA } from "../src/modules/atendimento/application/mensagens/textos-da-ura";
import { estaAbertoEm } from "../src/modules/atendimento/domain/services/expediente.service";
import {
  SETORES_POR_PAGINA,
  setoresDaUra,
} from "../src/modules/atendimento/domain/services/setores-da-ura.service";
import { ordenarSetoresPorNome } from "../src/modules/setores/domain/services/ordem-dos-setores.service";
import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";

const SEGREDO = process.env.MENSAGERIA_SEGREDO_ASSINATURA ?? "segredo-falso";
const admin = adminLocal();

const TELEFONE = "61955573091";
const CLIENTE = crypto.randomUUID();
const CNPJ = `8${Date.now()}`.slice(0, 14);
const OPCAO_ATENDENTE = MENU_DA_URA.numeroDe("atendente");

let sequencia = 0;

function notificacao(texto: string): string {
  sequencia += 1;
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "1",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "15550783881", phone_number_id: "1" },
              messages: [
                {
                  from: `55${TELEFONE}`,
                  timestamp: "1749416383",
                  id: `wamid.E2E-URA-${CLIENTE}-${sequencia}`,
                  type: "text",
                  text: { body: texto },
                },
              ],
            },
          },
        ],
      },
    ],
  });
}

async function receber(request: APIRequestContext, texto: string) {
  const corpo = notificacao(texto);
  const assinatura = `sha256=${createHmac("sha256", SEGREDO).update(corpo).digest("hex")}`;
  const resposta = await request.post("/api/webhooks/whatsapp", {
    data: corpo,
    headers: { "content-type": "application/json", "x-hub-signature-256": assinatura },
  });
  expect(resposta.status()).toBe(200);
}

async function numeroDoSetorNaLista(slug: string): Promise<string> {
  const { data, error } = await admin
    .from("setores")
    .select("slug, nome, ativo, recepcao")
    .eq("ativo", true);
  if (error) throw error;
  const oferecidos = setoresDaUra(ordenarSetoresPorNome(data), "simples_nacional");
  const posicao = oferecidos.findIndex((setor) => setor.slug === slug);
  expect(posicao).toBeGreaterThanOrEqual(0);
  expect(posicao).toBeLessThan(SETORES_POR_PAGINA);
  return String(posicao + 1);
}

async function escritorioAberto(): Promise<boolean> {
  const { data, error } = await admin.from("feriados").select("data");
  if (error) throw error;
  return estaAbertoEm(new Date(), new Set(data.map((feriado) => feriado.data)));
}

async function atendimentoDoCliente() {
  const { data, error } = await admin
    .from("atendimentos")
    .select("setor, mensagens(autor, texto)")
    .eq("cliente_id", CLIENTE);
  if (error) throw error;
  return data;
}

test.describe("URA: falar com atendente lista os Setores", () => {
  test.beforeAll(async () => {
    const cliente = await admin
      .from("clientes")
      .insert({ id: CLIENTE, empresa: "Ura E2E Ltda", cnpj: CNPJ, regime: "simples_nacional" });
    if (cliente.error) throw cliente.error;
    const contato = await admin.from("cliente_contatos").insert({
      id: crypto.randomUUID(),
      cliente_id: CLIENTE,
      nome: "Dona Ura",
      telefone: "(61) 95557-3091",
    });
    if (contato.error) throw contato.error;
  });

  test.beforeEach(async () => {
    await admin.from("atendimentos").delete().eq("cliente_id", CLIENTE);
    await admin.from("atendimento_sessoes").delete().eq("chave", TELEFONE);
  });

  test.afterAll(async () => {
    await admin.from("atendimentos").delete().eq("cliente_id", CLIENTE);
    await admin.from("atendimento_sessoes").delete().eq("chave", TELEFONE);
    await admin.from("clientes").delete().eq("id", CLIENTE);
  });

  test("o número escolhido na lista abre o Atendimento no Setor @smoke", async ({ request }) => {
    // Fora do expediente (8h-18h SP, dia útil) a URA só avisa que está fechado e não abre Atendimento.
    test.skip(!(await escritorioAberto()), "Escritório fechado: a URA não abre Atendimento agora.");
    await receber(request, OPCAO_ATENDENTE);
    expect(await atendimentoDoCliente()).toEqual([]);

    await receber(request, await numeroDoSetorNaLista("contabil"));

    const atendimentos = await atendimentoDoCliente();
    expect(atendimentos).toHaveLength(1);
    expect(atendimentos[0].setor).toBe("contabil");
    const textos = atendimentos[0].mensagens;
    expect(textos).toContainEqual({ autor: "contato", texto: "Contábil" });
    expect(textos.some((m) => m.autor === "ura" && m.texto.includes("setor Contábil"))).toBe(true);
  });

  test("0 na lista de Setores abre o Atendimento na recepção", async ({ request }) => {
    test.skip(!(await escritorioAberto()), "Escritório fechado: a URA não abre Atendimento agora.");
    await receber(request, OPCAO_ATENDENTE);
    await receber(request, "0");

    const atendimentos = await atendimentoDoCliente();
    expect(atendimentos).toHaveLength(1);
    expect(atendimentos[0].setor).toBe("recepcao");
    expect(atendimentos[0].mensagens).toContainEqual({
      autor: "contato",
      texto: "Não sei o setor",
    });
  });
});
