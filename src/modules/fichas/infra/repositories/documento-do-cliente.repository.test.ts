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

  it("o banco recusa categoria que não existe, até para o Societário", async () => {
    const supabase = await clienteDoCaso("Funcionário do Societário");

    const { error } = await supabase.rpc("registrar_documento_do_cliente", {
      p_id: crypto.randomUUID(),
      p_cliente_id: clienteId,
      p_categoria: "qualquer_coisa",
      p_socio_ref: null,
      p_rotulo: null,
      p_caminho: `${clienteId}/${crypto.randomUUID()}.pdf`,
      p_nome: "p.pdf",
      p_mime: "application/pdf",
      p_tamanho: 10,
    });

    expect(error?.code).toBe("42501");
  });

  it.each([
    ["documento de sócio com um sócio que não é do Cliente", "rg_e_cpf", crypto.randomUUID()],
    ["documento de sócio sem sócio", "cnh", null],
    ["documento da empresa com sócio", "alvara", crypto.randomUUID()],
  ])("o banco recusa %s", async (_caso, categoria, socioRef) => {
    const supabase = await clienteDoCaso("Funcionário do Societário");

    const { error } = await supabase.rpc("registrar_documento_do_cliente", {
      p_id: crypto.randomUUID(),
      p_cliente_id: clienteId,
      p_categoria: categoria,
      p_socio_ref: socioRef,
      p_rotulo: null,
      p_caminho: `${clienteId}/${crypto.randomUUID()}.pdf`,
      p_nome: "p.pdf",
      p_mime: "application/pdf",
      p_tamanho: 10,
    });

    expect(error?.code).toBe("23514");
  });

  it("o arquivo legado do contrato social conta como em uso e não se apaga", async () => {
    const { data } = await adminDoBanco().rpc("documento_do_cliente_usa_caminho", {
      p_caminho: `${clienteId}/contrato-social/c.pdf`,
    });

    expect(data).toBe(true);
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

  it("contrato social novo passa a ser o contrato social do Cliente", async () => {
    const { anexar } = await servicosComo("Funcionário do Societário");

    const anexado = await anexar.execute({
      clienteId,
      categoria: "contrato_social",
      arquivo: arquivoDeIntegracao("contrato-novo.pdf"),
    });

    expect(anexado.ok).toBe(true);
    const documentos = await linhas("cliente_documentos", {
      cliente_id: clienteId,
      categoria: "contrato_social",
    });
    const [cliente] = await linhas("clientes", { id: clienteId });
    expect(cliente.contrato_social_caminho).toBe(documentos.at(-1)?.caminho);
    await adminDoBanco()
      .from("cliente_documentos")
      .delete()
      .eq("cliente_id", clienteId)
      .eq("categoria", "contrato_social");
  });

  it("o documento cumpre a providência postergável, anexado antes ou depois dela", async () => {
    const providencia = (chave: string, documento: string) => ({
      cliente_id: clienteId,
      chave,
      nome: chave,
      estado: "a_fazer",
      documento,
    });
    const admin = adminDoBanco();
    await admin.from("cliente_providencias").insert(providencia("antes", "alvara"));
    await admin.from("cliente_providencias").insert(providencia("depois", "e_bef"));

    const { anexar } = await servicosComo("Funcionário do Societário");
    await anexar.execute({ clienteId, categoria: "e_bef", arquivo: arquivoDeIntegracao() });

    const estados = Object.fromEntries(
      (await linhas("cliente_providencias", { cliente_id: clienteId })).map((linha) => [
        linha.chave,
        linha.estado,
      ]),
    );
    expect(estados).toMatchObject({ antes: "feito", depois: "feito" });
  });

  it("o próximo número de alteração contratual é o seguinte ao último", async () => {
    const { documentos } = await servicosComo("Funcionário do Societário");

    expect(await documentos.proximoNumeroDeAlteracao(clienteId)).toEqual({ ok: true, value: 6 });
  });

  it("os documentos da Ficha de alteração chegam ao Cliente quando ela é concluída", async () => {
    const admin = adminDoBanco();
    const fichaId = crypto.randomUUID();
    const [{ enviado_por: autor }] = await linhas("cliente_documentos", {
      cliente_id: clienteId,
      categoria: "e_bef",
    });
    const criada = await admin.from("fichas").insert({
      id: fichaId,
      tipo: "alteracao",
      estado: "confirmada",
      verificada_em: new Date().toISOString(),
      cliente_id: clienteId,
      criada_por: autor,
    });
    if (criada.error) throw new Error(criada.error.message);
    const anexada = await admin.from("ficha_documentos").insert(
      [1, 2].map((versao) => ({
        id: crypto.randomUUID(),
        ficha_id: fichaId,
        categoria: "alvara",
        versao,
        caminho: `${fichaId}/${crypto.randomUUID()}.pdf`,
        nome_do_arquivo: `da-ficha-${versao}.pdf`,
        tipo_mime: "application/pdf",
        tamanho_em_bytes: 10,
        enviado_por: autor,
      })),
    );
    if (anexada.error) throw new Error(anexada.error.message);

    const antes = await linhas("cliente_documentos", {
      cliente_id: clienteId,
      categoria: "alvara",
    });
    const concluida = await admin.from("fichas").update({ estado: "concluida" }).eq("id", fichaId);
    if (concluida.error) throw new Error(concluida.error.message);

    const depois = await linhas("cliente_documentos", {
      cliente_id: clienteId,
      categoria: "alvara",
    });
    expect(depois.map((linha) => linha.versao).sort()).toEqual([1, 2, 3, 4]);
    expect(antes).toHaveLength(2);
    await admin.from("fichas").delete().eq("id", fichaId);
  });

  it.each(["alteracao", "transferencia"])(
    "a alteração contratual e o contrato social da Ficha de %s entram no cadastro com a referência dela",
    async (tipo) => {
      const admin = adminDoBanco();
      const fichaId = crypto.randomUUID();
      const { data: sessao } = await (
        await clienteDoCaso("Funcionário do Societário")
      ).auth.getUser();
      const autor = sessao.user?.id;
      const criada = await admin.from("fichas").insert({
        id: fichaId,
        tipo,
        estado: "confirmada",
        verificada_em: new Date().toISOString(),
        cliente_id: clienteId,
        criada_por: autor,
      });
      if (criada.error) throw new Error(criada.error.message);
      const anteriores = await linhas("cliente_alteracoes_contratuais", { cliente_id: clienteId });
      const seguinte = Math.max(0, ...anteriores.map((linha) => Number(linha.numero))) + 1;
      const [alteracao, contrato] = ["alteracoes_contratuais", "contrato_social"].map(
        (categoria) => ({
          id: crypto.randomUUID(),
          ficha_id: fichaId,
          categoria,
          versao: 1,
          caminho: `${fichaId}/${crypto.randomUUID()}.pdf`,
          nome_do_arquivo: `${categoria}.pdf`,
          tipo_mime: "application/pdf",
          tamanho_em_bytes: 10,
          enviado_por: autor,
        }),
      );
      const anexada = await admin.from("ficha_documentos").insert([alteracao, contrato]);
      if (anexada.error) throw new Error(anexada.error.message);

      const concluida = await admin
        .from("fichas")
        .update({ estado: "concluida" })
        .eq("id", fichaId);
      if (concluida.error) throw new Error(concluida.error.message);

      expect(
        await linhas("cliente_alteracoes_contratuais", {
          cliente_id: clienteId,
          arquivo_caminho: alteracao.caminho,
        }),
      ).toEqual([expect.objectContaining({ numero: seguinte })]);
      expect(await linhas("mudancas_de_cadastro", { ficha_id: fichaId })).toEqual(
        expect.arrayContaining([expect.objectContaining({ cliente_id: clienteId })]),
      );
      await admin.from("cliente_documentos").delete().eq("caminho", contrato.caminho);
      await admin.from("fichas").delete().eq("id", fichaId);
    },
  );

  describe("caminho da alteração contratual fora da pasta do Cliente", () => {
    const registrarDocumento = async (categoria: string) => {
      const caminho = `${crypto.randomUUID()}/${crypto.randomUUID()}.pdf`;
      const { error } = await adminDoBanco().from("cliente_documentos").insert({
        id: crypto.randomUUID(),
        cliente_id: clienteId,
        categoria,
        rotulo: caminho,
        versao: 1,
        caminho,
        nome_do_arquivo: "x.pdf",
        tipo_mime: "application/pdf",
        tamanho_em_bytes: 10,
        enviado_por: "00000000-0000-0000-0000-000000000000",
        enviado_em: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
      return caminho;
    };
    const tentar = async (dono: string, caminho: string) => {
      const { error } = await adminDoBanco().from("cliente_alteracoes_contratuais").insert({
        id: crypto.randomUUID(),
        cliente_id: dono,
        numero: 999,
        data: "2026-11-30",
        arquivo_caminho: caminho,
      });
      return error?.code;
    };

    it("é recusado quando o documento registrado é de outra categoria", async () => {
      expect(await tentar(clienteId, await registrarDocumento("outros"))).toBe("23514");
    });

    it("é recusado quando o documento está registrado para outro Cliente", async () => {
      expect(
        await tentar(crypto.randomUUID(), await registrarDocumento("alteracoes_contratuais")),
      ).toBe("23514");
    });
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

    it("o Responsável de um Setor fora do SN e do RH lê os contratuais", async () => {
      const responsavel = await clienteDoCaso("Funcionário do Tributário Responsável");
      const { data } = await responsavel.auth.getUser();
      const { error } = await adminDoBanco().from("cliente_responsaveis").insert({
        cliente_id: clienteId,
        setor: "tributario",
        responsavel_id: data.user?.id,
      });
      if (error) throw new Error(error.message);

      expect(await categoriasLidasPor("Funcionário do Tributário Responsável")).toEqual([
        "alteracoes_contratuais",
        "contrato_social",
      ]);
    });

    it("quem não é Líder nem Responsável não lê nada", async () => {
      expect(await categoriasLidasPor("Funcionário do SN não Responsável")).toEqual([]);
    });
  });
});
