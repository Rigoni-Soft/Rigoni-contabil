import type {
  AplicadorDeFichaNoClientePort,
  FichaConcluidaDto,
} from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";

import {
  DocumentoDaFichaRepositoryEmMemoria,
  EMPRESA_DE_TRANSFERENCIA,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  fichaDeTransferencia,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  NotificadorEspiao,
  ProvidenciaRepositoryEmMemoria,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";
import { ConcluirFicha } from "./concluir-ficha.use-case";

const CNPJ = "11.222.333/0001-81";

function montar(ator = FUNCIONARIO_SOCIETARIO, estado = "confirmada") {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado));
  const aplicadas: FichaConcluidaDto[] = [];
  const aplicador: AplicadorDeFichaNoClientePort = {
    aplicar: async (ficha) => {
      aplicadas.push(ficha);
      return ok({ clienteId: "cliente-1" });
    },
  };
  const providencias = new ProvidenciaRepositoryEmMemoria();
  providencias.lidas = {
    catalogo: providencias.lidas.catalogo,
    registros: providencias.lidas.catalogo.map((modelo) => ({
      chave: modelo.chave,
      estado: "feito" as const,
      data: null,
      observacao: null,
      valor: null,
      setorDoAcesso: null,
      responsavel: null,
      marcadoEm: null,
    })),
  };
  const documentos = new DocumentoDaFichaRepositoryEmMemoria();
  const notificador = new NotificadorEspiao();
  const concluir = new ConcluirFicha(
    sessaoDe(ator),
    fichas,
    aplicador,
    providencias,
    documentos,
    notificador,
  );
  return {
    notificador,
    aplicadas,
    providencias,
    documentos,
    executar: (cnpj = CNPJ, fichaId = "ficha-1") => concluir.execute({ fichaId, cnpj }),
  };
}

describe("ConcluirFicha", () => {
  it("entrega ao aplicador a Ficha, o CNPJ sem máscara e quem concluiu", async () => {
    const { aplicadas, executar } = montar();

    const resultado = await executar();

    expect(resultado.ok && resultado.value).toEqual({ clienteId: "cliente-1" });
    expect(aplicadas).toEqual([
      {
        fichaId: "ficha-1",
        tipo: "abertura",
        cnpj: "11222333000181",
        atorId: FUNCIONARIO_SOCIETARIO.id,
      },
    ]);
  });

  it("avisa o Notificador só quando a conclusão é gravada", async () => {
    const gravada = montar();
    const recusada = montar(LIDER_ADM);

    await gravada.executar();
    await recusada.executar();

    expect(gravada.notificador.avisadas).toEqual(["ficha-1"]);
    expect(recusada.notificador.avisadas).toEqual([]);
  });

  it.each([
    ["quem não é do Societário", () => montar(LIDER_ADM).executar(), ForbiddenError],
    ["um CNPJ inválido", () => montar().executar("11.111.111/1111-11"), ValidationError],
    ["uma Ficha que não existe", () => montar().executar(CNPJ, "outra"), NotFoundError],
  ])("recusa %s", async (_caso, executar, erro) => {
    const resultado = await executar();

    expect(!resultado.ok && resultado.error).toBeInstanceOf(erro);
  });

  describe("transferência recebida", () => {
    function transferencia(passos = { ...FICHA_CONFIRMAVEL, empresa: EMPRESA_DE_TRANSFERENCIA }) {
      const base = montar();
      const fichas = new FichaRepositoryEmMemoria();
      fichas.fichas.set("ficha-1", fichaDeTransferencia(passos, "confirmada"));
      const aplicadas: FichaConcluidaDto[] = [];
      const concluir = new ConcluirFicha(
        sessaoDe(FUNCIONARIO_SOCIETARIO),
        fichas,
        {
          aplicar: async (ficha) => {
            aplicadas.push(ficha);
            return ok({ clienteId: "cliente-1" });
          },
        },
        base.providencias,
        base.documentos,
        new NotificadorEspiao(),
      );
      return {
        aplicadas,
        executar: (cnpj = "11.222.333/0001-81") => concluir.execute({ fichaId: "ficha-1", cnpj }),
      };
    }

    it("aplica com o tipo transferência e o CNPJ do formulário", async () => {
      const { aplicadas, executar } = transferencia();

      const resultado = await executar();

      expect(resultado.ok).toBe(true);
      expect(aplicadas).toEqual([
        {
          fichaId: "ficha-1",
          tipo: "transferencia",
          cnpj: "11222333000181",
          atorId: FUNCIONARIO_SOCIETARIO.id,
        },
      ]);
    });

    it("recusa um CNPJ diferente do que está no formulário", async () => {
      const { aplicadas, executar } = transferencia();

      const resultado = await executar("04.252.011/0001-10");

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
      expect(aplicadas).toEqual([]);
    });

    it("recusa quando falta o escritório antigo", async () => {
      const { aplicadas, executar } = transferencia({
        ...FICHA_CONFIRMAVEL,
        empresa: { ...EMPRESA_DE_TRANSFERENCIA, escritorioAntigo: "" },
      });

      const resultado = await executar();

      expect(resultado.ok).toBe(false);
      expect(aplicadas).toEqual([]);
    });
  });

  it("não aplica a Ficha que ainda não foi confirmada", async () => {
    const { aplicadas, executar } = montar(FUNCIONARIO_SOCIETARIO, "aguardando_confirmacao");

    const resultado = await executar();

    expect(resultado.ok).toBe(false);
    expect(aplicadas).toEqual([]);
  });

  describe("trava das providências obrigatórias", () => {
    it("não conclui com obrigatória a fazer e diz quais faltam", async () => {
      const { aplicadas, providencias, executar } = montar();
      providencias.lidas.registros = providencias.lidas.registros.filter(
        (registro) => registro.chave !== "codigo_do_simples",
      );

      const resultado = await executar();

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
      expect(!resultado.ok && resultado.error.message).toContain("Código do Simples Nacional");
      expect(aplicadas).toEqual([]);
    });

    it("conclui quando a que faltava é marcada como não se aplica", async () => {
      const { aplicadas, providencias, executar } = montar();
      providencias.lidas.registros = providencias.lidas.registros.map((registro) =>
        registro.chave === "codigo_do_simples"
          ? { ...registro, estado: "nao_se_aplica" as const }
          : registro,
      );

      const resultado = await executar();

      expect(resultado.ok).toBe(true);
      expect(aplicadas).toHaveLength(1);
    });

    it("conclui quando o documento da providência está anexado, sem marcar", async () => {
      const { aplicadas, providencias, documentos, executar } = montar();
      providencias.lidas.registros = providencias.lidas.registros.filter(
        (registro) => registro.chave !== "receita_estadual",
      );
      documentos.documentos.push({
        id: "d1",
        categoria: "receita_estadual",
        socioRef: null,
        rotulo: null,
        versao: 1,
        nomeDoArquivo: "re.pdf",
        tipoMime: "application/pdf",
        tamanhoEmBytes: 10,
        enviadoEm: "2026-12-15T10:00:00Z",
      });

      const resultado = await executar();

      expect(resultado.ok).toBe(true);
      expect(aplicadas).toHaveLength(1);
    });

    it("as postergáveis a fazer não travam", async () => {
      const { aplicadas, providencias, executar } = montar();
      providencias.lidas.registros = providencias.lidas.registros.filter(
        (registro) => registro.chave !== "bombeiros" && registro.chave !== "alvara",
      );

      const resultado = await executar();

      expect(resultado.ok).toBe(true);
      expect(aplicadas).toHaveLength(1);
    });

    it("repassa a falha de leitura das providências sem aplicar", async () => {
      const { aplicadas, providencias, executar } = montar();
      providencias.falhaAoLer = new ConsultaError("banco fora");

      const resultado = await executar();

      expect(!resultado.ok && resultado.error).toBe(providencias.falhaAoLer);
      expect(aplicadas).toEqual([]);
    });
  });
});
