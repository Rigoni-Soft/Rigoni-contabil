import {
  adminDoBanco,
  atribuirResponsaveis,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import {
  casoDeAcesso,
  CASOS_DE_ACESSO,
} from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJS = ["42600003000106"];
const pdf = () => new Blob(["%PDF-1.4"], { type: "application/pdf" });

let clienteId: string;
const enviados: string[] = [];
const documentos = () => adminDoBanco().storage.from("documentos-clientes");

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores();
  clienteId = await criarClienteDeTeste(CNPJS[0], "simples_nacional");
  await atribuirResponsaveis(clienteId);
  const contrato = `${clienteId}/contrato-social/c.pdf`;
  const { error } = await documentos().upload(contrato, pdf());
  if (error) throw new Error(`Falha ao subir o contrato: ${error.message}`);
  enviados.push(contrato);
});

afterAll(async () => {
  if (enviados.length) await documentos().remove(enviados);
  await removerClientesDeTeste(CNPJS);
  await removerAtores();
});

describe("paridade da matriz de acesso ao Cliente com o Storage de documentos", () => {
  it.each(CASOS_DE_ACESSO)("$nome", async (caso) => {
    const supabase = await entrarComoAtor(caso);
    const bucket = supabase.storage.from("documentos-clientes");

    const lido = await bucket.createSignedUrl(enviados[0], 60);
    expect(lido.error === null).toBe(caso.pode.includes("ver_documentos_contratuais"));

    const caminho = `${clienteId}/alteracoes-contratuais/${crypto.randomUUID()}.pdf`;
    const enviado = await bucket.upload(caminho, pdf());
    if (!enviado.error) enviados.push(caminho);
    expect(enviado.error === null).toBe(caso.pode.includes("anexar_alteracao_contratual"));
  });

  it("o ADM só apaga o arquivo órfão de alteração: contrato e alteração gravada ficam", async () => {
    const caso = casoDeAcesso("Funcionário do ADM");
    const bucket = (await entrarComoAtor(caso)).storage.from("documentos-clientes");
    const gravada = `${clienteId}/alteracoes-contratuais/9-gravada.pdf`;
    const orfa = `${clienteId}/alteracoes-contratuais/10-orfa.pdf`;
    for (const caminho of [gravada, orfa]) {
      expect((await documentos().upload(caminho, pdf())).error).toBeNull();
      enviados.push(caminho);
    }
    const linha = await adminDoBanco().from("cliente_alteracoes_contratuais").insert({
      id: crypto.randomUUID(),
      cliente_id: clienteId,
      numero: 9,
      data: "2026-03-10",
      arquivo_caminho: gravada,
    });
    expect(linha.error).toBeNull();

    const doSn = await entrarComoAtor(casoDeAcesso("Funcionário do SN Responsável"));
    const peloSn = await doSn.storage.from("documentos-clientes").remove([orfa]);
    const { data } = await bucket.remove([enviados[0], gravada, orfa]);

    expect(peloSn.data).toEqual([]);
    expect(data?.map((arquivo) => arquivo.name)).toEqual([orfa]);
  });

  it("o ADM não sobe contrato social", async () => {
    const adm = await entrarComoAtor(casoDeAcesso("Funcionário do ADM"));
    const caminho = `${clienteId}/contrato-social/${crypto.randomUUID()}.pdf`;

    const { error } = await adm.storage.from("documentos-clientes").upload(caminho, pdf());
    if (!error) enviados.push(caminho);

    expect(error).not.toBeNull();
  });
});
