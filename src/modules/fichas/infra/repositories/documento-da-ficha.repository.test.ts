import { AnexarDocumentoDaFicha } from "@/modules/fichas/application/use-cases/anexar-documento-da-ficha.use-case";
import { ListarDocumentosDaFicha } from "@/modules/fichas/application/use-cases/listar-documentos-da-ficha.use-case";
import { RemoverDocumentoDaFicha } from "@/modules/fichas/application/use-cases/remover-documento-da-ficha.use-case";
import { SupabaseDocumentoDaFichaRepository } from "@/modules/fichas/infra/repositories/documento-da-ficha.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import {
  CATEGORIAS_DE_DOCUMENTO,
  podeAnexarDocumentoNaFicha,
} from "@/shared/kernel/documentos-da-ficha";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  arquivoDeIntegracao as arquivo,
  caso,
  clienteDoCaso,
  criarFichaDeIntegracao as criarFicha,
  limparFichasDeIntegracao,
  sessaoDoCaso,
} from "../../../../../test-support/documentos-da-ficha-de-integracao";
import { ArquivoDaFichaStorageEmMemoria } from "../../../../../test-support/fichas-falsas";

async function servicosComo(nome: string) {
  const supabase = await clienteDoCaso(nome);
  const sessao = sessaoDoCaso(nome);
  const fichas = new SupabaseFichaRepository(supabase);
  const documentos = new SupabaseDocumentoDaFichaRepository(supabase);
  const storage = new ArquivoDaFichaStorageEmMemoria();
  return {
    storage,
    documentos,
    anexar: new AnexarDocumentoDaFicha(sessao, fichas, documentos, storage),
    remover: new RemoverDocumentoDaFicha(sessao, fichas, documentos, storage),
    listar: new ListarDocumentosDaFicha(sessao, fichas, documentos),
  };
}

async function idDoUsuario(nome: string): Promise<string> {
  const { data } = await adminDoBanco()
    .from("perfis")
    .select("id")
    .eq("email", caso(nome).email)
    .single();
  return String(data?.id);
}

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  await limparFichasDeIntegracao();
  await removerAtores(CASOS_DA_FICHA);
});

describe("anexar, versionar e remover (integração)", () => {
  it("o ADM anexa o RG de um sócio: o registro nasce na versão 1", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");

    const anexado = await adm.anexar.execute({
      fichaId,
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      arquivo: arquivo(),
    });

    expect(anexado.ok && anexado.value.versao).toBe(1);
    const listado = await adm.listar.execute(fichaId);
    expect(listado.ok && listado.value.documentos).toMatchObject([
      { categoria: "rg_e_cpf", socioRef: "s-1", versao: 1, nomeDoArquivo: "rg.pdf" },
    ]);
    expect(adm.storage.enviados).toEqual([`${fichaId}/${anexado.ok ? anexado.value.id : ""}.pdf`]);
  });

  it("anexar de novo é nova versão e a anterior fica no histórico", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");
    const entrada = { fichaId, categoria: "rg_e_cpf", socioRef: "s-1" };

    await adm.anexar.execute({ ...entrada, arquivo: arquivo("a.pdf") });
    const segunda = await adm.anexar.execute({
      ...entrada,
      arquivo: arquivo("b.png", "image/png"),
    });

    expect(segunda.ok && segunda.value.versao).toBe(2);
    const listado = await adm.listar.execute(fichaId);
    expect(listado.ok && listado.value.documentos.map((doc) => doc.versao)).toEqual([1, 2]);
  });

  it("remove antes da confirmação; depois dela só entra nova versão", async () => {
    const fichaId = await criarFicha("transferencia");
    const adm = await servicosComo("Líder do ADM");
    const entrada = { fichaId, categoria: "contrato_social", arquivo: arquivo("contrato.pdf") };
    const primeiro = await adm.anexar.execute(entrada);
    const idPrimeiro = primeiro.ok ? primeiro.value.id : "";

    const removido = await adm.remover.execute({ fichaId, documentoId: idPrimeiro });
    const outro = await adm.anexar.execute(entrada);
    await adminDoBanco().from("fichas").update({ estado: "confirmada" }).eq("id", fichaId);
    const depois = await adm.remover.execute({
      fichaId,
      documentoId: outro.ok ? outro.value.id : "",
    });
    const novaVersao = await adm.anexar.execute(entrada);

    expect(removido.ok).toBe(true);
    expect(adm.storage.removidos).toEqual([`${fichaId}/${idPrimeiro}.pdf`]);
    expect(!depois.ok && depois.error).toBeInstanceOf(ConflictError);
    expect(novaVersao.ok && novaVersao.value.versao).toBe(2);
    const listado = await adm.listar.execute(fichaId);
    expect(listado.ok && listado.value.documentos).toHaveLength(2);
  });

  it("o banco também recusa remover depois da confirmação, sem passar pelo caso de uso", async () => {
    const fichaId = await criarFicha("transferencia");
    const adm = await servicosComo("Líder do ADM");
    const anexado = await adm.anexar.execute({
      fichaId,
      categoria: "cartao_cnpj",
      arquivo: arquivo(),
    });
    await adminDoBanco()
      .from("fichas")
      .update({ estado: "concluida", verificada_em: new Date().toISOString() })
      .eq("id", fichaId);

    const removido = await adm.documentos.remover(anexado.ok ? anexado.value.id : "");

    expect(!removido.ok && removido.error).toBeInstanceOf(ConflictError);
  });

  it("o limite de 50 MB por formulário vale no banco, não só no caso de uso", async () => {
    const fichaId = await criarFicha("abertura");
    const quem = await idDoUsuario("Líder do ADM");
    const linhas = Array.from({ length: 5 }, (_, indice) => ({
      id: crypto.randomUUID(),
      ficha_id: fichaId,
      categoria: "outros",
      rotulo: `Antigo ${indice}`,
      versao: 1,
      caminho: `${fichaId}/${crypto.randomUUID()}.pdf`,
      nome_do_arquivo: "x.pdf",
      tipo_mime: "application/pdf",
      tamanho_em_bytes: 10 * 1024 * 1024,
      enviado_por: quem,
    }));
    const inseridas = await adminDoBanco().from("ficha_documentos").insert(linhas);
    expect(inseridas.error).toBeNull();
    const adm = await servicosComo("Líder do ADM");

    const registrado = await adm.documentos.registrar({
      id: crypto.randomUUID(),
      fichaId,
      categoria: "outros",
      socioRef: null,
      rotulo: "Mais um",
      caminho: `${fichaId}/${crypto.randomUUID()}.pdf`,
      nomeDoArquivo: "y.pdf",
      tipoMime: "application/pdf",
      tamanhoEmBytes: 1024,
    });
    const pelaTela = await adm.anexar.execute({
      fichaId,
      categoria: "outros",
      rotulo: "Mais um",
      arquivo: arquivo(),
    });

    expect(!registrado.ok && registrado.error).toBeInstanceOf(ValidationError);
    expect(!pelaTela.ok && pelaTela.error).toBeInstanceOf(ValidationError);
    expect(adm.storage.enviados).toEqual([]);
  });
});

describe("pendências de documento por tipo (integração)", () => {
  it("a transferência pede os da empresa e o RG de cada sócio, e anexar tira da lista", async () => {
    const fichaId = await criarFicha("transferencia", [{ id: "s-1", nome: "Maria" }]);
    const adm = await servicosComo("Líder do ADM");

    const antes = await adm.listar.execute(fichaId);
    await adm.anexar.execute({ fichaId, categoria: "cartao_cnpj", arquivo: arquivo() });
    await adm.anexar.execute({
      fichaId,
      categoria: "rg_e_cpf",
      socioRef: "s-1",
      arquivo: arquivo(),
    });
    const depois = await adm.listar.execute(fichaId);

    expect(antes.ok && antes.value.pendencias.map((p) => p.categoria)).toEqual([
      "contrato_social",
      "cartao_cnpj",
      "documento_de_mudanca_de_escritorio",
      "rg_e_cpf",
    ]);
    expect(depois.ok && depois.value.pendencias.map((p) => p.categoria)).toEqual([
      "contrato_social",
      "documento_de_mudanca_de_escritorio",
    ]);
  });

  it("a abertura pede RG e comprovante de residência do sócio", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);

    const listado = await (await servicosComo("Líder do ADM")).listar.execute(fichaId);

    expect(listado.ok && listado.value.pendencias.map((p) => p.categoria)).toEqual([
      "rg_e_cpf",
      "comprovante_de_residencia",
    ]);
  });
});

describe("quem anexa o quê por papel (integração)", () => {
  it("a regra do código e a do banco concordam para todo ator e toda categoria", async () => {
    const fichas = {
      abertura: await criarFicha("abertura"),
      transferencia: await criarFicha("transferencia"),
    };
    const divergencias: string[] = [];

    for (const ator of CASOS_DA_FICHA.filter((item) => !item.delegado)) {
      const supabase = await entrarComoAtor(ator);
      for (const [tipo, fichaId] of Object.entries(fichas)) {
        for (const categoria of CATEGORIAS_DE_DOCUMENTO) {
          const { data } = await supabase.rpc("pode_anexar_na_ficha", {
            p_ficha_id: fichaId,
            p_categoria: categoria,
          });
          const noCodigo =
            pode(ator.ator, "ver_ficha") && podeAnexarDocumentoNaFicha(ator.ator, categoria, tipo);
          if (data !== noCodigo) divergencias.push(`${ator.nome} / ${tipo} / ${categoria}`);
        }
      }
    }

    expect(divergencias).toEqual([]);
  });

  it("o ADM não anexa o alvará e o Societário sim", async () => {
    const fichaId = await criarFicha("transferencia");

    const adm = await (
      await servicosComo("Líder do ADM")
    ).anexar.execute({
      fichaId,
      categoria: "alvara",
      arquivo: arquivo("alvara.pdf"),
    });
    const societario = await (
      await servicosComo("Funcionário do Societário")
    ).anexar.execute({
      fichaId,
      categoria: "alvara",
      arquivo: arquivo("alvara.pdf"),
    });

    expect(!adm.ok && adm.error).toBeInstanceOf(ForbiddenError);
    expect(societario.ok).toBe(true);
  });

  it("quem não vê Ficha não lê o registro do documento", async () => {
    const fichaId = await criarFicha("abertura", [{ id: "s-1", nome: "Maria" }]);
    await (
      await servicosComo("Líder do ADM")
    ).anexar.execute({ fichaId, categoria: "rg_e_cpf", socioRef: "s-1", arquivo: arquivo() });

    const doSn = await (
      await clienteDoCaso("Líder do SN")
    )
      .from("ficha_documentos")
      .select("id")
      .eq("ficha_id", fichaId);
    const doSocietario = await (
      await clienteDoCaso("Funcionário do Societário")
    )
      .from("ficha_documentos")
      .select("id")
      .eq("ficha_id", fichaId);

    expect(doSn.data).toEqual([]);
    expect(doSocietario.data).toHaveLength(1);
  });
});
