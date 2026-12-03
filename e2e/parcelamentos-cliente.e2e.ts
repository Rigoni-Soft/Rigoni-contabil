import type { Page } from "@playwright/test";

import { esperarHidratacao, expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import {
  atribuirResponsavelComoLider,
  criarClienteComoAdmin,
  login,
} from "./support/criar-cliente";

const pdf = (nome: string, marcador = "") => ({
  name: nome,
  mimeType: "application/pdf",
  buffer: Buffer.from(`%PDF-1.4 teste ${marcador}`),
});

async function anexarEEsperarSugestao(page: Page, indice: number, arquivo: ReturnType<typeof pdf>) {
  await page.locator(`[id='parcelamentos.${indice}.arquivo']`).setInputFiles(arquivo);
  await expect(page.locator(`[id='parcelamentos.${indice}.codigo']`)).toHaveValue("FALSO-123456");
}

async function abrirComoFuncionarioSn(page: Page, empresa: string) {
  const cnpj = await criarClienteComoAdmin(page, empresa);
  await atribuirResponsavelComoLider(cnpj);
  const { data } = await adminLocal().from("clientes").select("id").eq("cnpj", cnpj).single();
  const clienteId = data!.id as string;

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, "funcionario.sn@rigonicontabil.local", "func123");
  await expect(page).toHaveURL("/simples-nacional");
  await page.goto(`/clientes/${clienteId}`);
  await expect(page.getByRole("heading", { name: "Editar cadastro operacional" })).toBeVisible();
  await esperarHidratacao(page);
  return clienteId;
}

async function segurarProximaAcao(page: Page) {
  let liberar = () => {};
  const espera = new Promise<void>((resolver) => (liberar = resolver));
  let segurou = false;
  await page.route("**/clientes/**", async (rota) => {
    const requisicao = rota.request();
    if (!segurou && requisicao.method() === "POST" && requisicao.headers()["next-action"]) {
      segurou = true;
      await espera;
    }
    await rota.fallback();
  });
  return liberar;
}

test.describe("Parcelamentos no Editar cliente (#122)", () => {
  test("Funcionário SN cadastra parcelamentos com PDF, edita e remove @smoke", async ({ page }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Parcelamentos E2E Ltda");
    await expect(page.getByText("Tem parcelamento")).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Tem parcelamento: Não" }),
    ).toBeVisible();

    await page.locator("[id='parcelamentos.0.codigo']").fill("PARC-100");
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveAttribute(
      "min",
      "1",
    );
    await page.locator("[id='parcelamentos.0.parcelasRestantes']").fill("24");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Anexe o PDF do parcelamento")).toBeVisible();

    await anexarEEsperarSugestao(page, 0, pdf("acordo-100.pdf"));
    await page.locator("[id='parcelamentos.0.codigo']").fill("PARC-100");
    await page.locator("[id='parcelamentos.0.parcelasRestantes']").fill("24");
    await page.getByRole("button", { name: "Adicionar parcelamento" }).click();
    await anexarEEsperarSugestao(page, 1, pdf("acordo-200.pdf"));
    await page.locator("[id='parcelamentos.1.codigo']").fill("");
    await page.locator("[id='parcelamentos.1.parcelasRestantes']").fill("6");
    await page.getByRole("checkbox", { name: "É interno" }).nth(1).check();
    await expect(
      page.getByRole("status").filter({ hasText: "Tem parcelamento: Não" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByRole("status").filter({ hasText: "Sim (2)" })).toBeVisible();
    await expect(page.locator("[id='parcelamentos.0.codigo']")).toHaveValue("PARC-100");
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("24");
    await expect(page.locator("[id='parcelamentos.1.codigo']")).toHaveValue(/^PARC-[0-9A-F]{8}$/);
    await expect(page.getByRole("checkbox", { name: "É interno" }).nth(1)).toBeChecked();
    await expect(page.getByText("Pendente no mês")).toHaveCount(2);
    await expect(page.getByText(/PDF anexado: acordo-100\.pdf/)).toBeVisible();

    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toBeDisabled();
    await page.getByRole("button", { name: "Remover parcelamento 2" }).click();
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByRole("status").filter({ hasText: "Sim (1)" })).toBeVisible();
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("24");
    const { data: objetos } = await adminLocal()
      .storage.from("parcelamentos-clientes")
      .list(clienteId);
    expect(objetos?.map((o) => o.name).join(",")).toContain("acordo-100.pdf");
    expect(objetos?.map((o) => o.name).join(",")).not.toContain("acordo-200.pdf");
  });

  test("PDF lido vira sugestão: corrige e salva; PDF sem código ganha um interno (#125)", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Leitura PDF E2E Ltda");
    await anexarEEsperarSugestao(page, 0, pdf("acordo-lido.pdf"));
    await expect(page.getByText("Sugerido pelo PDF: confira")).toBeVisible();
    await expect(
      page.getByText(/PGFN · 12 parcelas · R\$\s316,20 · adesão 27\/08\/2026/),
    ).toBeVisible();
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("12");

    await page.getByRole("button", { name: "Adicionar parcelamento" }).click();
    await page
      .locator("[id='parcelamentos.1.arquivo']")
      .setInputFiles(pdf("recibo.pdf", "[leitor:sem-codigo]"));
    await expect(page.getByText(/O PDF não traz código/)).toBeVisible();
    await expect(page.locator("[id='parcelamentos.1.parcelasRestantes']")).toHaveValue("7");
    await expect(page.locator("[id='parcelamentos.1.codigo']")).toHaveValue(/^PARC-[0-9A-F]{8}$/);

    await page.locator("[id='parcelamentos.0.parcelasRestantes']").fill("10");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.locator("[id='parcelamentos.0.codigo']")).toHaveValue("FALSO-123456");
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("10");
    await expect(page.locator("[id='parcelamentos.1.parcelasRestantes']")).toHaveValue("7");
    await expect(page.getByText(/PGFN · 12 parcelas/)).toBeVisible();
    await expect(page.getByText(/Receita Federal · 7 parcelas/)).toBeVisible();
  });

  test("PDF de outra empresa avisa para conferir, sem bloquear o salvar (#125)", async ({
    page,
  }) => {
    await abrirComoFuncionarioSn(page, "Leitura CNPJ E2E Ltda");
    await page
      .locator("[id='parcelamentos.0.arquivo']")
      .setInputFiles(pdf("outra-empresa.pdf", "[leitor:cnpj-outro]"));

    await expect(
      page.getByRole("alert").filter({ hasText: /CNPJ do PDF é diferente/ }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar", exact: true })).toBeEnabled();
  });

  test("leitura que falha libera os campos para digitar à mão (#125)", async ({ page }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Leitura Falha E2E Ltda");
    await page
      .locator("[id='parcelamentos.0.arquivo']")
      .setInputFiles(pdf("ilegivel.pdf", "[leitor:falha]"));

    await expect(page.getByText("não consegui ler: digite à mão")).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar", exact: true })).toBeEnabled();
    await page.locator("[id='parcelamentos.0.codigo']").fill("MANUAL-1");
    await page.locator("[id='parcelamentos.0.parcelasRestantes']").fill("3");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.locator("[id='parcelamentos.0.codigo']")).toHaveValue("MANUAL-1");
  });

  test("parcelamento com guia enviada mostra o selo Enviado e não pode ser removido", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Parcelamento Enviado E2E Ltda");
    await anexarEEsperarSugestao(page, 0, pdf("acordo-300.pdf"));
    await page.locator("[id='parcelamentos.0.codigo']").fill("PARC-300");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    const admin = adminLocal();
    const { data } = await admin
      .from("cliente_parcelamentos")
      .select("id")
      .eq("cliente_id", clienteId)
      .single();
    const agora = new Date();
    const parcela = `${agora.getFullYear()}${String(agora.getMonth() + 1).padStart(2, "0")}`;
    await admin.from("cliente_parcelamento_envios").insert({ parcelamento_id: data!.id, parcela });

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByText("Enviado no mês")).toBeVisible();
    await expect(page.getByRole("button", { name: "Remover parcelamento 1" })).toBeDisabled();
    await expect(page.getByText("Já teve guia enviada: não pode ser removido.")).toBeVisible();
  });
  test("editar outro parcelamento não é barrado pelo quitado da lista, que volta intacto", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Parcelamento Quitado E2E Ltda");
    const admin = adminLocal();
    const mk = async (codigo: string, parcelas: number, situacao: string) => {
      const id = crypto.randomUUID();
      await admin.from("cliente_parcelamentos").insert({
        id,
        setor: "simples_nacional",
        cliente_id: clienteId,
        codigo,
        parcelas_restantes: parcelas,
        situacao,
        arquivo_caminho: `${clienteId}/${id}-${codigo}.pdf`,
      });
    };
    await mk("QUITADO-1", 0, "quitado");
    await mk("ABERTO-2", 5, "em_aberto");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByText("Quitado", { exact: true })).toBeVisible();
    await page.locator("[id='parcelamentos.1.parcelasRestantes']").fill("4");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.locator("[id='parcelamentos.1.parcelasRestantes']")).toHaveValue("4");
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("0");
  });
});

test.describe("Parcelamento da Receita cadastrado segue editável (#184)", () => {
  test("edita parcelas e código; só o PGFN ficou imutável", async ({ page }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Parcelamento Receita E2E Ltda");
    const id = crypto.randomUUID();
    const { error } = await adminLocal()
      .from("cliente_parcelamentos")
      .insert({
        id,
        setor: "simples_nacional",
        cliente_id: clienteId,
        codigo: "RFB-100",
        parcelas_restantes: 10,
        interno: false,
        arquivo_caminho: `${clienteId}/${id}-receita.pdf`,
        origem: "receita_federal",
        total_parcelas: 12,
        valor_parcela_centavos: 10000,
        data_adesao: "2026-01-27",
      });
    expect(error).toBeNull();
    await page.goto(`/clientes/${clienteId}`);
    await esperarHidratacao(page);

    await expect(page.locator("[id='parcelamentos.0.codigo']")).toBeEnabled();
    await page.locator("[id='parcelamentos.0.codigo']").fill("RFB-200");
    await page.locator("[id='parcelamentos.0.parcelasRestantes']").fill("8");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.locator("[id='parcelamentos.0.codigo']")).toHaveValue("RFB-200");
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toHaveValue("8");
  });
});

test.describe("Guia anexada da parcela PGFN: trocar, visualizar e remover (#184)", () => {
  test("troca, abre por link temporário, remove e o acordo cadastrado só ganha guias", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Guia Parcela E2E Ltda");
    const { data: cliente } = await adminLocal()
      .from("clientes")
      .select("cnpj")
      .eq("id", clienteId)
      .single();
    const guia = (competencia: string) =>
      pdf(`guia-${competencia}.pdf`, `[leitor:guia=${cliente!.cnpj};FALSO-123456;${competencia}]`);
    await anexarEEsperarSugestao(page, 0, pdf("acordo-guia.pdf"));
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");
    await page.goto(`/clientes/${clienteId}`);
    await esperarHidratacao(page);

    await expect(page.locator("[id='parcelamentos.0.codigo']")).toBeDisabled();
    await expect(page.locator("[id='parcelamentos.0.parcelasRestantes']")).toBeDisabled();
    await expect(page.getByRole("checkbox", { name: "É interno" })).toBeDisabled();

    const regiao = page.getByRole("group", { name: "Guias da parcela" });
    const livre = () => expect(regiao).not.toHaveAttribute("aria-busy", "true");
    await regiao.getByLabel(/pdf da guia/i).setInputFiles(guia("202610"));
    await regiao.getByRole("button", { name: "Anexar guia" }).click();
    await expect(regiao.getByText("Guia anexada e confirmada: liberada ao envio.")).toBeVisible();
    await expect(regiao.getByText(/10\/2026 · conta FALSO-123456/)).toBeVisible();

    await livre();
    await regiao.getByLabel("Trocar guia de 10/2026").setInputFiles(pdf("guia-sem-dados.pdf"));
    await expect(regiao.getByText(/guia trocada, mas ainda não liberada/i)).toBeVisible();
    await expect(regiao.getByText("A confirmar", { exact: true })).toBeVisible();
    await livre();
    await regiao.getByLabel("Trocar guia de 10/2026").setInputFiles(guia("202611"));
    await expect(regiao.getByText(/PDF é de outra competência/i)).toBeVisible();
    await expect(regiao.getByText("A confirmar", { exact: true })).toBeVisible();
    await livre();
    await regiao.getByLabel("Trocar guia de 10/2026").setInputFiles(guia("202610"));
    await expect(regiao.getByText(/guia trocada e confirmada/i)).toBeVisible();
    const { data: parcelamento } = await adminLocal()
      .from("cliente_parcelamentos")
      .select("id")
      .eq("cliente_id", clienteId)
      .single();
    const prefixo = `${clienteId}/guias-pgfn/${parcelamento!.id}`;
    const objetos = () => adminLocal().storage.from("parcelamentos-clientes").list(prefixo);
    expect((await objetos()).data).toHaveLength(1);

    await livre();
    const [requisicao] = await Promise.all([
      page
        .context()
        .waitForEvent("request", (r) => r.url().includes("/object/sign/parcelamentos-clientes/")),
      regiao.getByRole("button", { name: "Ver guia de 10/2026", exact: true }).click(),
    ]);
    expect(requisicao.url()).toContain("token=");

    await livre();
    await regiao.getByRole("button", { name: "Remover guia de 10/2026" }).click();
    await regiao.getByRole("button", { name: "Confirmar remoção da guia de 10/2026" }).click();
    await expect(regiao.getByText("Guia removida.")).toBeVisible();
    await expect(regiao.getByText("Nenhuma guia anexada.")).toBeVisible();
    expect((await objetos()).data).toHaveLength(0);
  });
});

test.describe("Guia mensal da parcela PGFN: anexar, ver a confirmar e confirmar (#190)", () => {
  test("guia que não confere fica a confirmar, com o motivo, e o Funcionário a confirma", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Guia Confirmar E2E Ltda");
    const { data: cliente } = await adminLocal()
      .from("clientes")
      .select("cnpj")
      .eq("id", clienteId)
      .single();
    await anexarEEsperarSugestao(page, 0, pdf("acordo-confirmar.pdf"));
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");
    await page.goto(`/clientes/${clienteId}`);
    await esperarHidratacao(page);

    const regiao = page.getByRole("group", { name: "Guias da parcela" });
    await regiao
      .getByLabel(/pdf da guia/i)
      .setInputFiles(
        pdf("guia-outra-conta.pdf", `[leitor:guia=${cliente!.cnpj};OUTRA-999;202610]`),
      );
    await regiao.getByRole("button", { name: "Anexar guia" }).click();
    await expect(regiao.getByText(/ainda não liberada/i)).toBeVisible();
    await expect(regiao.getByText("A confirmar", { exact: true })).toBeVisible();

    await regiao
      .getByRole("button", { name: "Confirmar e liberar guia de 10/2026 ao envio" })
      .click();
    await regiao.getByRole("button", { name: "Liberar 10/2026 ao envio" }).click();
    await expect(regiao.getByText(/Guia confirmada e liberada ao envio/)).toBeVisible();
    await expect(regiao.getByText("A confirmar", { exact: true })).toHaveCount(0);
  });

  test("durante outra ação, Remover e Liberar pelo teclado pedem para aguardar e a confirmação ocupada não responde", async ({
    page,
  }) => {
    const clienteId = await abrirComoFuncionarioSn(page, "Guia Aguardar E2E Ltda");
    await anexarEEsperarSugestao(page, 0, pdf("acordo-aguardar.pdf"));
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL("/simples-nacional");
    await page.goto(`/clientes/${clienteId}`);
    await esperarHidratacao(page);

    const regiao = page.getByRole("group", { name: "Guias da parcela" });
    const { data: cliente } = await adminLocal()
      .from("clientes")
      .select("cnpj")
      .eq("id", clienteId)
      .single();
    await regiao
      .getByLabel(/pdf da guia/i)
      .setInputFiles(
        pdf("guia-outra-conta.pdf", `[leitor:guia=${cliente!.cnpj};OUTRA-999;202610]`),
      );
    await regiao.getByRole("button", { name: "Anexar guia" }).click();
    await expect(regiao.getByText("A confirmar", { exact: true })).toBeVisible();
    await expect(regiao).not.toHaveAttribute("aria-busy", "true");

    const aviso = regiao.getByText("Aguarde a ação em andamento terminar.");
    const remover = regiao.getByRole("button", { name: "Remover guia de 10/2026" });
    const liberar = regiao.getByRole("button", {
      name: "Confirmar e liberar guia de 10/2026 ao envio",
    });
    const confirmarRemocao = regiao.getByRole("button", {
      name: "Confirmar remoção da guia de 10/2026",
    });

    const liberarTroca = await segurarProximaAcao(page);
    await regiao.getByLabel("Trocar guia de 10/2026").setInputFiles(pdf("guia-nova.pdf"));
    await expect(regiao).toHaveAttribute("aria-busy", "true");
    await remover.press("Enter");
    await expect(aviso).toBeVisible();
    await expect(confirmarRemocao).toHaveCount(0);
    await liberar.press("Enter");
    await expect(aviso).toBeVisible();
    await expect(regiao.getByRole("button", { name: "Liberar 10/2026 ao envio" })).toHaveCount(0);
    liberarTroca();
    await expect(regiao.getByText(/guia trocada, mas ainda não liberada/i)).toBeVisible();
    await expect(aviso).toHaveCount(0);

    await remover.click();
    const liberarRemocao = await segurarProximaAcao(page);
    await confirmarRemocao.click();
    const emCurso = regiao.getByRole("button", { name: "Removendo…" });
    await expect(emCurso).toBeVisible();
    await regiao
      .getByRole("button", { name: "Cancelar remoção da guia de 10/2026" })
      .press("Enter");
    await expect(emCurso).toBeVisible();
    liberarRemocao();
    await expect(regiao.getByText("Guia removida.")).toBeVisible();
  });
});
