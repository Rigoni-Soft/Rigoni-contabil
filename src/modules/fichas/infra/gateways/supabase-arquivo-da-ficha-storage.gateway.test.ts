import { createClient } from "@supabase/supabase-js";

import { AnexarDocumentoDaFicha } from "@/modules/fichas/application/use-cases/anexar-documento-da-ficha.use-case";
import { RemoverDocumentoDaFicha } from "@/modules/fichas/application/use-cases/remover-documento-da-ficha.use-case";
import { SupabaseArquivoDaFichaStorageGateway } from "@/modules/fichas/infra/gateways/supabase-arquivo-da-ficha-storage.gateway";
import { SupabaseDocumentoDaFichaRepository } from "@/modules/fichas/infra/repositories/documento-da-ficha.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";

import { URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import {
  adminDoBanco,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  arquivoDeIntegracao as arquivo,
  clienteDoCaso,
  criarFichaDeIntegracao as criarFicha,
  limparFichasDeIntegracao,
  sessaoDoCaso,
} from "../../../../../test-support/documentos-da-ficha-de-integracao";

async function servicosComo(nome: string) {
  const supabase = await clienteDoCaso(nome);
  const sessao = sessaoDoCaso(nome);
  const fichas = new SupabaseFichaRepository(supabase);
  const documentos = new SupabaseDocumentoDaFichaRepository(supabase);
  const storage = new SupabaseArquivoDaFichaStorageGateway(supabase);
  return {
    supabase,
    anexar: new AnexarDocumentoDaFicha(sessao, fichas, documentos, storage),
    remover: new RemoverDocumentoDaFicha(sessao, fichas, documentos, storage),
  };
}

async function existeNoStorage(caminho: string): Promise<boolean> {
  const [pasta, nome] = caminho.split("/");
  const { data } = await adminDoBanco().storage.from("fichas").list(pasta);
  return (data ?? []).some((objeto) => objeto.name === nome);
}

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  await limparFichasDeIntegracao();
  await removerAtores(CASOS_DA_FICHA);
});

describe("storage dos documentos da Ficha (integração)", () => {
  it("anexar sobe o arquivo e remover antes da confirmação o apaga", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");

    const anexado = await adm.anexar.execute({
      fichaId,
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      arquivo: arquivo(),
    });
    const id = anexado.ok ? anexado.value.id : "";
    const subiu = await existeNoStorage(`${fichaId}/${id}.pdf`);
    await adm.remover.execute({ fichaId, documentoId: id });

    expect(subiu).toBe(true);
    expect(await existeNoStorage(`${fichaId}/${id}.pdf`)).toBe(false);
  });

  it("quem não vê Ficha não lê nem sobe arquivo; anon não alcança nada", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");
    const anexado = await adm.anexar.execute({
      fichaId,
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      arquivo: arquivo(),
    });
    const caminho = `${fichaId}/${anexado.ok ? anexado.value.id : ""}.pdf`;
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    for (const cliente of [await clienteDoCaso("Líder do SN"), anon]) {
      const subida = await cliente.storage
        .from("fichas")
        .upload(`${fichaId}/${crypto.randomUUID()}.pdf`, arquivo());
      const leitura = await cliente.storage.from("fichas").download(caminho);
      expect(subida.error).not.toBeNull();
      expect(leitura.error).not.toBeNull();
    }
  });

  it("quem vê a Ficha lê o arquivo; o registrado não se apaga direto no storage", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");
    const anexado = await adm.anexar.execute({
      fichaId,
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      arquivo: arquivo(),
    });
    const caminho = `${fichaId}/${anexado.ok ? anexado.value.id : ""}.pdf`;
    const societario = await clienteDoCaso("Funcionário do Societário");

    const leitura = await societario.storage.from("fichas").download(caminho);
    const apagadoDireto = await adm.supabase.storage.from("fichas").remove([caminho]);

    const link = await new SupabaseArquivoDaFichaStorageGateway(societario).link(caminho, 60);

    expect(leitura.error).toBeNull();
    expect(link.ok && link.value).toContain("token=");
    expect(apagadoDireto.data).toEqual([]);
    expect(await existeNoStorage(caminho)).toBe(true);
  });

  it("o arquivo sem registro, quem pode subir pode apagar", async () => {
    const fichaId = await criarFicha("abertura");
    const { supabase } = await servicosComo("Líder do ADM");
    const caminho = `${fichaId}/${crypto.randomUUID()}.pdf`;

    const subida = await supabase.storage.from("fichas").upload(caminho, arquivo());
    const apagado = await supabase.storage.from("fichas").remove([caminho]);

    expect(subida.error).toBeNull();
    expect(apagado.data).toHaveLength(1);
  });

  it("removerTodosDaFicha apaga tudo sob a pasta da Ficha, com ou sem registro, e só dela", async () => {
    const fichaId = await criarFicha("abertura");
    const outraId = await criarFicha("abertura");
    const { supabase } = await servicosComo("Líder do ADM");
    const gateway = new SupabaseArquivoDaFichaStorageGateway(adminDoBanco());
    const daFicha = [1, 2].map(() => `${fichaId}/${crypto.randomUUID()}.pdf`);
    const daOutra = `${outraId}/${crypto.randomUUID()}.pdf`;
    for (const caminho of [...daFicha, daOutra]) {
      await supabase.storage.from("fichas").upload(caminho, arquivo());
    }

    const removida = await gateway.removerTodosDaFicha(fichaId);

    expect(removida.ok).toBe(true);
    expect(await existeNoStorage(daFicha[0])).toBe(false);
    expect(await existeNoStorage(daFicha[1])).toBe(false);
    expect(await existeNoStorage(daOutra)).toBe(true);
  });

  it("o bucket só aceita os tipos, o tamanho e os nomes combinados", async () => {
    const fichaId = await criarFicha("abertura");
    const { supabase } = await servicosComo("Líder do ADM");
    const bucket = supabase.storage.from("fichas");

    const zip = await bucket.upload(
      `${fichaId}/${crypto.randomUUID()}.pdf`,
      arquivo("a.zip", "application/zip"),
    );
    const grande = await bucket.upload(
      `${fichaId}/${crypto.randomUUID()}.pdf`,
      arquivo("g.pdf", "application/pdf", 10 * 1024 * 1024 + 1),
    );
    const nomeLivre = await bucket.upload(`${fichaId}/segredo.txt`, arquivo("a.pdf"));

    expect(zip.error).not.toBeNull();
    expect(grande.error).not.toBeNull();
    expect(nomeLivre.error).not.toBeNull();
  });
});
