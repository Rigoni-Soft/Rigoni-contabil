/** Paridade da matriz com as políticas do Storage de documentos (ADR 0026). */
import {
  adminDoBanco,
  atribuirComoResponsavel,
  criarAtorForaDoSeed,
  entrarComoAtor,
  removerAtorForaDoSeed,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DE_ACESSO } from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJS = ["42600003000106"];
const FORA_DO_SEED = CASOS_DE_ACESSO.filter(({ email }) => email.startsWith("teste-"));
const pdf = () => new Blob(["%PDF-1.4"], { type: "application/pdf" });

let clienteId: string;
const enviados: string[] = [];
const documentos = () => adminDoBanco().storage.from("documentos-clientes");

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  for (const caso of FORA_DO_SEED) {
    await removerAtorForaDoSeed(caso.email);
    await criarAtorForaDoSeed(caso);
  }
  clienteId = await criarClienteDeTeste(CNPJS[0], "simples_nacional");
  for (const caso of CASOS_DE_ACESSO.filter(({ responsavel }) => responsavel)) {
    await atribuirComoResponsavel(clienteId, caso);
  }
  const contrato = `${clienteId}/contrato-social/c.pdf`;
  const { error } = await documentos().upload(contrato, pdf());
  if (error) throw new Error(`Falha ao subir o contrato: ${error.message}`);
  enviados.push(contrato);
});

afterAll(async () => {
  if (enviados.length) await documentos().remove(enviados);
  await removerClientesDeTeste(CNPJS);
  for (const caso of FORA_DO_SEED) await removerAtorForaDoSeed(caso.email);
});

describe("paridade da matriz de acesso ao Cliente com o Storage de documentos", () => {
  it.each(CASOS_DE_ACESSO)("$nome", async (caso) => {
    const supabase = await entrarComoAtor(caso);
    const bucket = supabase.storage.from("documentos-clientes");

    const lido = await bucket.createSignedUrl(`${clienteId}/contrato-social/c.pdf`, 60);
    expect(lido.error === null).toBe(caso.pode.includes("ver_documentos_contratuais"));

    const caminho = `${clienteId}/alteracoes-contratuais/${crypto.randomUUID()}.pdf`;
    const enviado = await bucket.upload(caminho, pdf());
    if (!enviado.error) enviados.push(caminho);
    expect(enviado.error === null).toBe(caso.pode.includes("anexar_alteracao_contratual"));
  });
});
