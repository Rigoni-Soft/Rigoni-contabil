/** @jest-environment node */
import type { PreencherPeloLinkInput } from "@/modules/fichas/application/ports/in/preencher-pelo-link.provider";
import { AbrirLinkDoProspect } from "@/modules/fichas/application/use-cases/abrir-link-do-prospect.use-case";
import { AnexarPeloLink } from "@/modules/fichas/application/use-cases/anexar-pelo-link.use-case";
import { BuscarAtividadeDoProspect } from "@/modules/fichas/application/use-cases/buscar-atividade-do-prospect.use-case";
import { CancelarFichasAbandonadas } from "@/modules/fichas/application/use-cases/cancelar-fichas-abandonadas.use-case";
import { PreencherPeloLink } from "@/modules/fichas/application/use-cases/preencher-pelo-link.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";
import { gerarToken } from "@/shared/kernel/token-do-link";

import {
  ArquivoDaFichaStorageEmMemoria,
  arquivoDeTeste,
  AtividadeRepositoryEmMemoria,
  NotificadorEspiao,
  ODONTOLOGIA,
  ProspectRepositoryEmMemoria,
} from "../../../../../test-support/fichas-falsas";

const AGORA = new Date("2026-12-14T12:00:00Z");
const TOKEN = gerarToken();

type Ficha = ConstructorParameters<typeof ProspectRepositoryEmMemoria>[0];

function cenario(ficha: Ficha = {}) {
  const prospects = new ProspectRepositoryEmMemoria(ficha);
  const notificador = new NotificadorEspiao();
  const arquivos = new ArquivoDaFichaStorageEmMemoria();
  const relogio = () => AGORA;
  const abrir = new AbrirLinkDoProspect(prospects, relogio);
  const preencher = new PreencherPeloLink(
    prospects,
    new AtividadeRepositoryEmMemoria(),
    notificador,
    relogio,
  );
  const anexar = new AnexarPeloLink(prospects, arquivos, relogio);
  const executar = (input: Record<string, unknown>) =>
    preencher.execute({ token: TOKEN, ...input } as PreencherPeloLinkInput);
  return { prospects, notificador, arquivos, abrir, anexar, executar };
}

const salvar = (passo: string, dados: Record<string, unknown>) => ({
  acao: "salvar_passo",
  passo,
  dados,
});

describe("o token", () => {
  it.each<[string, Ficha]>([
    ["expirado", { expiraEm: "2026-12-14T11:59:59Z" }],
    ["revogado", { revogadoEm: "2026-12-13T00:00:00Z" }],
    ["de Formulário cancelado", { estado: "cancelada" }],
    ["desconhecido", null],
  ])("%s: nada se abre nem se grava", async (_nome, ficha) => {
    const { abrir, executar, prospects } = cenario(ficha);

    const aberta = await abrir.execute(TOKEN);
    const gravada = await executar({ acao: "aceitar", declaraAutorizacao: true });

    expect(aberta.ok && aberta.value).toEqual({ situacao: "indisponivel" });
    expect(!gravada.ok && gravada.error).toBeInstanceOf(NotFoundError);
    expect(prospects.chamadas).toEqual([]);
  });

  it("mal formado nem chega ao banco", async () => {
    const { abrir, prospects } = cenario();

    const aberta = await abrir.execute("curto");

    expect(aberta.ok && aberta.value).toEqual({ situacao: "indisponivel" });
    expect(prospects.consultas).toBe(0);
  });

  it("depois do envio só diz que recebeu", async () => {
    const { abrir, executar } = cenario({ estado: "enviada" });

    const aberta = await abrir.execute(TOKEN);
    const gravada = await executar(salvar("endereco", {}));

    expect(aberta.ok && aberta.value).toEqual({ situacao: "recebida" });
    expect(!gravada.ok && gravada.error).toBeInstanceOf(ConflictError);
  });
});

describe("consentimento e limites", () => {
  it("antes do consentimento nada se vê nem se preenche", async () => {
    const { abrir, executar, anexar } = cenario({ aceitou: false });

    const aberta = await abrir.execute(TOKEN);
    const passo = await executar(salvar("endereco", {}));
    const anexo = await anexar.execute({
      token: TOKEN,
      categoria: "cnh",
      socioRef: "s1",
      arquivo: arquivoDeTeste(),
    });

    expect(aberta.ok && aberta.value).toMatchObject({ aceitou: false, passos: {} });
    expect(!passo.ok && passo.error).toBeInstanceOf(ForbiddenError);
    expect(!anexo.ok && anexo.error).toBeInstanceOf(ForbiddenError);
  });

  it("o aceite exige a declaração dos sócios e grava a versão do texto", async () => {
    const { executar, prospects } = cenario({ aceitou: false });

    const sem = await executar({ acao: "aceitar", declaraAutorizacao: false });
    const com = await executar({ acao: "aceitar", declaraAutorizacao: true });

    expect(!sem.ok && sem.error).toBeInstanceOf(ValidationError);
    expect(com.ok).toBe(true);
    expect(prospects.chamadas).toEqual([["aceitar", "provisoria-2026-12"]]);
  });

  it("passa do limite por minuto e para de gravar", async () => {
    const { executar, prospects } = cenario();
    prospects.dentroDoLimite = false;

    const gravada = await executar(salvar("endereco", {}));

    expect(!gravada.ok && gravada.error.message).toContain("Aguarde um minuto");
    expect(prospects.chamadas).toEqual([]);
    expect(prospects.limites).toEqual([["escrita", 60]]);
  });
});

describe("o que o prospect alcança", () => {
  it("vê só os campos dele, sem Regime, anexos, valores nem imóvel", async () => {
    const { abrir } = cenario({
      passos: {
        empresa: { razaoSocial: ["X"], regime: "mei" },
        atividade: { atividades: [{ ...ODONTOLOGIA, principal: true }] },
        valores: { honorariosMensais: 900 },
        imovel: { areaTotal: "10" },
      },
    });

    const aberta = await abrir.execute(TOKEN);

    expect(aberta.ok && aberta.value).toMatchObject({
      passos: {
        empresa: { razaoSocial: ["X"] },
        atividade: {
          atividades: [
            { cnae: ODONTOLOGIA.cnae, descricao: ODONTOLOGIA.descricao, principal: true },
          ],
        },
      },
    });
    expect(JSON.stringify(aberta)).not.toMatch(/regime|anexos|fatorR|honorarios|areaTotal/i);
  });

  it.each([
    ["empresa", { regime: "mei" }],
    ["empresa", { escritorioAntigo: "Outro" }],
    ["valores", { honorariosMensais: 1 }],
    ["imovel", { areaTotal: "1" }],
    ["endereco", { senha: "123" }],
  ])("recusa o passo %s com %o", async (passo, dados) => {
    const { executar, prospects } = cenario();

    const gravada = await executar(salvar(passo, dados));

    expect(!gravada.ok && gravada.error).toBeInstanceOf(ForbiddenError);
    expect(prospects.chamadas).toEqual([]);
  });

  it("saneia o texto antes de gravar", async () => {
    const { executar, prospects } = cenario();

    await executar(salvar("endereco", { cidade: "  Casca\u0000vel  " }));

    expect(prospects.chamadas).toEqual([["salvarPasso", "endereco", { cidade: "Cascavel" }]]);
  });

  it("a atividade é montada pela tabela, não pelo que a tela mandou", async () => {
    const { executar, prospects } = cenario();

    await executar({ acao: "atribuir_atividade", cnae: ODONTOLOGIA.cnae, principal: true });

    expect(prospects.chamadas).toEqual([
      ["salvarPasso", "atividade", { atividades: [{ ...ODONTOLOGIA, principal: true }] }],
    ]);
  });

  it("a escrita das atividades leva o que foi lido, para o banco recusar se mudou no meio", async () => {
    const lidas = [{ ...ODONTOLOGIA, principal: true }];
    const { executar, prospects } = cenario({ passos: { atividade: { atividades: lidas } } });

    await executar({ acao: "remover_atividade", cnae: ODONTOLOGIA.cnae });
    await executar({ acao: "atribuir_atividade", cnae: ODONTOLOGIA.cnae, principal: false });

    expect(prospects.esperados).toEqual([lidas, lidas]);
  });

  it("passo que não é de atividade não leva condição", async () => {
    const { executar, prospects } = cenario();

    await executar(salvar("endereco", { cidade: "Cascavel" }));

    expect(prospects.esperados).toEqual([]);
  });

  it("identifica quem preenche e envia, avisando o escritório", async () => {
    const { executar, prospects, notificador } = cenario();

    const vazio = await executar({ acao: "identificar", nome: " ", contato: "" });
    await executar({ acao: "identificar", nome: "Ana", contato: "45 99999-0000" });
    const enviada = await executar({ acao: "enviar" });

    expect(!vazio.ok && vazio.error).toBeInstanceOf(ValidationError);
    expect(enviada.ok).toBe(true);
    expect(prospects.chamadas.map(([acao]) => acao)).toEqual(["identificar", "enviar"]);
    expect(notificador.eventos).toEqual([{ tipo: "ficha_enviada", fichaId: "ficha-1" }]);
  });

  it("anexa documento de sócio e recusa o que é do Societário", async () => {
    const { anexar, arquivos, prospects } = cenario();
    const base = { token: TOKEN, arquivo: arquivoDeTeste() };

    const cnh = await anexar.execute({ ...base, categoria: "cnh", socioRef: "s1" });
    const alvara = await anexar.execute({ ...base, categoria: "alvara" });

    expect(cnh.ok).toBe(true);
    expect(arquivos.enviados[0]).toMatch(/^ficha-1\/.+\.pdf$/);
    expect(!alvara.ok && alvara.error).toBeInstanceOf(ForbiddenError);
    expect(prospects.limites[0]).toEqual(["upload", 10]);
  });

  it("busca atividade sem regime nem anexos", async () => {
    const { abrir } = cenario();
    const busca = {
      execute: async () =>
        ok([
          {
            tipo: "atividade",
            rotulo: "Atividades",
            itens: [{ id: "8630504", titulo: "Odontologia", dados: { regime: "x" } }],
          },
        ]),
    };

    const achadas = await new BuscarAtividadeDoProspect(abrir, busca as never).execute({
      token: TOKEN,
      termo: "odonto",
    });

    expect(achadas.ok && achadas.value).toEqual([{ cnae: "8630504", descricao: "Odontologia" }]);
  });

  it("o job de abandono devolve quantas cancelou", async () => {
    const { prospects } = cenario();

    const feito = await new CancelarFichasAbandonadas(prospects).execute();

    expect(feito.ok && feito.value).toEqual({ canceladas: 0 });
  });
});
