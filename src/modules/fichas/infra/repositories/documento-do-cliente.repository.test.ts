import {
  AnexarDocumentoDoCliente,
  ListarDocumentosDoCliente,
} from "@/modules/fichas/application/use-cases/documentos-do-cliente.use-case";
import { SupabaseDocumentoDoClienteRepository } from "@/modules/fichas/infra/repositories/documento-do-cliente.repository";
import { ForbiddenError } from "@/shared/errors/forbidden.error";

import {
  adminDoBanco,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import {
  arquivoDeIntegracao,
  clienteDoCaso,
  sessaoDoCaso,
} from "../../../../../test-support/documentos-da-ficha-de-integracao";
import { ArquivoDaFichaStorageEmMemoria } from "../../../../../test-support/fichas-falsas";

const CNPJ = "11222333001396";

let clienteId: string;

async function servicosComo(nome: string) {
  const supabase = await clienteDoCaso(nome);
  const sessao = sessaoDoCaso(nome);
  const documentos = new SupabaseDocumentoDoClienteRepository(supabase);
  return {
    documentos,
    anexar: new AnexarDocumentoDoCliente(sessao, documentos, new ArquivoDaFichaStorageEmMemoria()),
    listar: new ListarDocumentosDoCliente(sessao, documentos),
  };
}

const linhas = async (tabela: string, filtro: Record<string, string>) => {
  let consulta = adminDoBanco().from(tabela).select("*");
  for (const [coluna, valor] of Object.entries(filtro)) consulta = consulta.eq(coluna, valor);
  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return data as Record<string, unknown>[];
};

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
});

afterAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  await removerAtores(CASOS_DA_FICHA);
});

describe("documentos do Cliente depois da conclusão", () => {
  it("anexar de novo gera a versão seguinte e a anterior continua no histórico", async () => {
    const { anexar, listar } = await servicosComo("Funcionário do Societário");
    const entrada = { clienteId, categoria: "alvara", arquivo: arquivoDeIntegracao("alvara.pdf") };

    const v1 = await anexar.execute(entrada);
    const v2 = await anexar.execute(entrada);

    expect(v1.ok && v1.value.versao).toBe(1);
    expect(v2.ok && v2.value.versao).toBe(2);
    const lidos = await listar.execute(clienteId);
    expect(
      lidos.ok && lidos.value.filter((d) => d.categoria === "alvara").map((d) => d.versao),
    ).toEqual([1, 2]);
  });

  it("o ADM e o Admin anexam só o primeiro grupo; o Societário, qualquer um", async () => {
    for (const nome of ["Líder do ADM", "Admin"]) {
      const { anexar } = await servicosComo(nome);
      const livre = await anexar.execute({
        clienteId,
        categoria: "outros",
        rotulo: `Foto de ${nome}`,
        arquivo: arquivoDeIntegracao(),
      });
      const legal = await anexar.execute({
        clienteId,
        categoria: "procuracoes",
        arquivo: arquivoDeIntegracao(),
      });

      expect(livre.ok).toBe(true);
      expect(!legal.ok && legal.error).toBeInstanceOf(ForbiddenError);
    }
  });

  it("o banco também recusa o ADM numa categoria do Societário", async () => {
    const supabase = await clienteDoCaso("Líder do ADM");

    const { error } = await supabase.rpc("registrar_documento_do_cliente", {
      p_id: crypto.randomUUID(),
      p_cliente_id: clienteId,
      p_categoria: "procuracoes",
      p_socio_ref: null,
      p_rotulo: null,
      p_caminho: `${clienteId}/${crypto.randomUUID()}.pdf`,
      p_nome: "p.pdf",
      p_mime: "application/pdf",
      p_tamanho: 10,
    });

    expect(error?.code).toBe("42501");
  });

  it("a alteração contratual anexada cria a Alteração contratual com número e data", async () => {
    const { anexar } = await servicosComo("Funcionário do Societário");

    const anexada = await anexar.execute({
      clienteId,
      categoria: "alteracoes_contratuais",
      numeroDaAlteracao: 4,
      dataDaAlteracao: "2026-11-30",
      arquivo: arquivoDeIntegracao("alteracao.pdf"),
    });

    expect(anexada.ok).toBe(true);
    const [registro] = await linhas("cliente_alteracoes_contratuais", { cliente_id: clienteId });
    expect(registro).toMatchObject({ numero: 4, data: "2026-11-30" });
    expect(String(registro.arquivo_caminho)).toContain(`${clienteId}/alteracoes-contratuais/`);
    const eventos = await linhas("mudancas_de_cadastro", {
      cliente_id: clienteId,
      campo: "alteracao_contratual",
    });
    expect(eventos).toHaveLength(1);
  });

  it("sem número informado, sugere o seguinte ao último", async () => {
    const { anexar } = await servicosComo("Funcionário do Societário");

    await anexar.execute({
      clienteId,
      categoria: "alteracoes_contratuais",
      arquivo: arquivoDeIntegracao("outra.pdf"),
    });

    const numeros = (await linhas("cliente_alteracoes_contratuais", { cliente_id: clienteId }))
      .map((r) => r.numero)
      .sort();
    expect(numeros).toEqual([4, 5]);
  });

  describe("matriz de leitura por categoria", () => {
    beforeAll(async () => {
      const { error } = await adminDoBanco()
        .from("cliente_documentos")
        .insert(
          [
            ["contrato_social", null],
            ["rg_e_cpf", "s1"],
          ].map(([categoria, socio]) => ({
            id: crypto.randomUUID(),
            cliente_id: clienteId,
            categoria,
            socio_ref: socio,
            versao: 1,
            caminho: `${clienteId}/${crypto.randomUUID()}.pdf`,
            nome_do_arquivo: "x.pdf",
            tipo_mime: "application/pdf",
            tamanho_em_bytes: 10,
            enviado_por: "00000000-0000-0000-0000-000000000000",
            enviado_em: new Date().toISOString(),
          })),
        );
      if (error) throw new Error(error.message);
    });

    const categoriasLidasPor = async (nome: string) => {
      const { listar } = await servicosComo(nome);
      const lidos = await listar.execute(clienteId);
      return lidos.ok ? [...new Set(lidos.value.map((d) => d.categoria))].sort() : null;
    };

    it.each(["Admin", "Líder do ADM", "Funcionário do Societário"])(
      "%s lê todas as categorias",
      async (nome) => {
        const categorias = await categoriasLidasPor(nome);

        expect(categorias).toEqual(
          expect.arrayContaining([
            "alvara",
            "contrato_social",
            "rg_e_cpf",
            "alteracoes_contratuais",
          ]),
        );
      },
    );

    it("o Líder de outro Setor lê só contrato social, alterações e cartão CNPJ", async () => {
      const categorias = await categoriasLidasPor("Líder do RH");

      expect(categorias).toEqual(["alteracoes_contratuais", "contrato_social"]);
    });

    it("quem não é Líder nem Responsável não lê nada", async () => {
      expect(await categoriasLidasPor("Funcionário do SN não Responsável")).toEqual([]);
    });
  });
});
