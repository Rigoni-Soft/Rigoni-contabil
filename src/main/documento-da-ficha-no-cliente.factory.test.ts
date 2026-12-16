import { AplicadorDeFichaNoClienteAdapter } from "@/main/aplicador-de-ficha.factory";
import { SupabaseDocumentosContratuaisClienteGateway } from "@/modules/clientes/infra/gateways/documentos-contratuais-cliente.gateway";
import { SupabaseClienteDaFichaRepository } from "@/modules/clientes/infra/repositories/cliente-da-ficha.repository";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseArquivoDaFichaStorageGateway } from "@/modules/fichas/infra/gateways/supabase-arquivo-da-ficha-storage.gateway";
import { SupabaseDocumentoDaFichaRepository } from "@/modules/fichas/infra/repositories/documento-da-ficha.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA, type CasoDaFicha } from "../../test-support/casos-de-acesso-da-ficha";
import { CATALOGO_INICIAL_DE_PROVIDENCIAS } from "../../test-support/catalogo-de-providencias-inicial";
import { removerClientesDeTeste } from "../../test-support/clientes-de-teste";
import { arquivoDeTeste, FICHA_CONFIRMAVEL } from "../../test-support/fichas-falsas";

const CNPJ = "60701190000104";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const exigir = <T>(resultado: { ok: true; value: T } | { ok: false; error: Error }): T => {
  if (!resultado.ok) throw resultado.error;
  return resultado.value;
};

const fichaId = crypto.randomUUID();
let clienteId: string;
const caminhos: Record<string, string> = {};

async function anexar(categoria: string, socioRef: string | null) {
  const supabase = await entrarComoAtor(ator("Funcionário do Societário"));
  const id = crypto.randomUUID();
  const caminho = `${fichaId}/${id}.pdf`;
  exigir(
    await new SupabaseArquivoDaFichaStorageGateway(supabase).enviar(caminho, arquivoDeTeste()),
  );
  exigir(
    await new SupabaseDocumentoDaFichaRepository(supabase).registrar({
      id,
      fichaId,
      categoria,
      socioRef,
      rotulo: null,
      caminho,
      nomeDoArquivo: "doc.pdf",
      tipoMime: "application/pdf",
      tamanhoEmBytes: 2048,
    }),
  );
  caminhos[categoria] = caminho;
}

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  await prepararAtores(CASOS_DA_FICHA);
  const adm = new SupabaseFichaRepository(await entrarComoAtor(ator("Funcionário do ADM")));
  const ficha = Ficha.builder().comId(fichaId).comTipo("abertura").comCriadaPor("q").build();
  exigir(await adm.criar(exigir(ficha)));
  for (const [passo, dados] of Object.entries(FICHA_CONFIRMAVEL)) {
    exigir(await adm.salvarPasso(fichaId, passo, dados));
  }
  exigir(await adm.enviar(fichaId));
  const admin = new SupabaseFichaRepository(await entrarComoAtor(ator("Admin")));
  exigir(await admin.confirmar(fichaId));
  await anexar("contrato_social", null);
  await anexar("rg_e_cpf", "s1");
  const societario = await entrarComoAtor(ator("Funcionário do Societário"));
  exigir(await new SupabaseFichaRepository(societario).verificar(fichaId));
  const { data: sessao } = await societario.auth.getUser();
  const aplicador = new AplicadorDeFichaNoClienteAdapter(
    new SupabaseFichaRepository(adminDoBanco()),
    new SupabaseClienteDaFichaRepository(adminDoBanco()),
  );
  const { error: falhaNasProvidencias } = await adminDoBanco()
    .from("ficha_providencias")
    .insert(
      CATALOGO_INICIAL_DE_PROVIDENCIAS.filter((modelo) => modelo.obrigatoria).map((modelo) => ({
        ficha_id: fichaId,
        chave: modelo.chave,
        estado: "feito",
        valor: modelo.valor === null ? null : "1234",
        marcado_por: sessao.user!.id,
      })),
    );
  if (falhaNasProvidencias) throw new Error(falhaNasProvidencias.message);
  clienteId = exigir(
    await aplicador.aplicar({
      atorId: sessao.user!.id,
      fichaId,
      tipo: "abertura",
      cnpj: CNPJ,
    }),
  ).clienteId;
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.storage.from("fichas").remove(Object.values(caminhos));
  await removerClientesDeTeste([CNPJ]);
  await admin.from("fichas").delete().eq("id", fichaId);
  await admin.from("registros_auditoria").delete().eq("alvo", fichaId);
  await removerAtores(CASOS_DA_FICHA);
});

describe("documento da Ficha lido pelo Cliente", () => {
  it("o Cliente aponta para o mesmo caminho e o sócio ganha o documento dele", async () => {
    const admin = adminDoBanco();
    const cliente = await admin.from("clientes").select("*").eq("id", clienteId).single();
    const documentos = await admin
      .from("cliente_documentos")
      .select("categoria, caminho, socio_ref")
      .eq("cliente_id", clienteId);
    const socio = await admin.from("cliente_socios").select("id").eq("cliente_id", clienteId);

    expect(cliente.data?.contrato_social_caminho).toBe(caminhos.contrato_social);
    expect(documentos.data).toContainEqual({
      categoria: "rg_e_cpf",
      caminho: caminhos.rg_e_cpf,
      socio_ref: socio.data?.[0].id,
    });
  });

  it("quem lê o contrato social do Cliente abre o arquivo do bucket da Ficha", async () => {
    const supabase = await entrarComoAtor(ator("Líder do SN"));
    const gateway = new SupabaseDocumentosContratuaisClienteGateway(supabase);

    const lista = exigir(await gateway.listar(clienteId));
    const link = await gateway.linkTemporario(lista[0].caminho, 60);

    expect(lista).toEqual([expect.objectContaining({ tipo: "contrato" })]);
    expect(link.ok).toBe(true);
  });

  it("o documento do sócio só abre para Admin, ADM e Societário", async () => {
    const link = async (nome: string) => {
      const supabase = await entrarComoAtor(ator(nome));
      const { data } = await supabase.storage.from("fichas").createSignedUrl(caminhos.rg_e_cpf, 60);
      return !!data;
    };

    expect(await link("Líder do ADM")).toBe(true);
    expect(await link("Líder do SN")).toBe(false);
  });
});
