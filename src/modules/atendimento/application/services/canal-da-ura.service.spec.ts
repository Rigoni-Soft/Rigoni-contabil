import { AVISO_RECEPCAO_SEM_CADASTRO } from "@/modules/atendimento/application/mensagens/textos-da-ura";
import { CanalDaUra } from "@/modules/atendimento/application/services/canal-da-ura.service";
import { AVISO_AGUARDE } from "@/modules/atendimento/domain/services/aviso-fila.service";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok } from "@/shared/kernel/result";

import { setoresDeTeste } from "../../../../../test-support/setores-de-teste";

const origem = {
  telefone: "5511912345678",
  chave: "chave-1",
  idExterno: "wamid.1",
  textoDoContato: "preciso de ajuda",
  clienteId: null,
};

function montar() {
  const envio = {
    enviar: jest.fn().mockResolvedValue(ok(undefined)),
    enviarDocumento: jest.fn().mockResolvedValue(ok(undefined)),
  };
  const sessoes = { limpar: jest.fn().mockResolvedValue(ok(undefined)) };
  const atendimentos = { execute: jest.fn().mockResolvedValue(ok(undefined)) };
  const mensagens = { execute: jest.fn().mockResolvedValue(ok(undefined)) };
  const canal = new CanalDaUra(
    envio as never,
    sessoes as never,
    atendimentos as never,
    mensagens as never,
    setoresDeTeste(),
  );
  return { canal, envio, sessoes, atendimentos, mensagens };
}

describe("CanalDaUra", () => {
  it("enviar e despacharDocumento viram ServicoExternoError quando o provedor lança", async () => {
    const { canal, envio } = montar();
    envio.enviar.mockRejectedValue(new Error("fora do ar"));
    envio.enviarDocumento.mockRejectedValue(new Error("fora do ar"));

    const texto = await canal.enviar(origem.telefone, "oi");
    const documento = await canal.despacharDocumento({
      telefone: origem.telefone,
      url: "https://x/y.pdf",
      nomeArquivo: "y.pdf",
    });

    expect(texto.ok).toBe(false);
    expect(!texto.ok && texto.error).toBeInstanceOf(ServicoExternoError);
    expect(documento.ok).toBe(false);
    expect(!documento.ok && documento.error).toBeInstanceOf(ServicoExternoError);
  });

  it("encaminhar abre o atendimento na Recepção, limpa a sessão e registra o aviso de espera", async () => {
    const { canal, atendimentos, sessoes, mensagens, envio } = montar();

    const resultado = await canal.encaminhar(origem, { resumo: "Pediu atendente" });

    expect(resultado.ok).toBe(true);
    expect(atendimentos.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        chave: origem.chave,
        setor: "recepcao",
        resumo: "Pediu atendente",
        mensagens: [
          { autor: "contato", texto: origem.textoDoContato, idExterno: origem.idExterno },
          { autor: "ura", texto: AVISO_RECEPCAO_SEM_CADASTRO },
        ],
      }),
    );
    expect(sessoes.limpar).toHaveBeenCalledWith(origem.chave);
    expect(envio.enviar).toHaveBeenLastCalledWith({
      telefone: origem.telefone,
      texto: AVISO_AGUARDE,
    });
    expect(mensagens.execute).toHaveBeenCalledWith({
      chave: origem.chave,
      mensagem: { autor: "ura", texto: AVISO_AGUARDE },
    });
  });

  it("encaminhar sem Setor de recepção ativo devolve estado inconsistente e não abre atendimento", async () => {
    const { atendimentos, envio, mensagens, sessoes } = montar();
    const canal = new CanalDaUra(
      envio as never,
      sessoes as never,
      atendimentos as never,
      mensagens as never,
      setoresDeTeste([{ slug: "financeiro", nome: "Financeiro", recepcao: false }]),
    );

    const resultado = await canal.encaminhar(origem, { resumo: "Pediu atendente" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(EstadoInconsistenteError);
    expect(atendimentos.execute).not.toHaveBeenCalled();
  });

  it.each([
    [
      "o aviso inicial falha",
      (m: ReturnType<typeof montar>) =>
        m.envio.enviar.mockResolvedValueOnce(err(new ServicoExternoError("x"))),
    ],
    [
      "abrir o atendimento falha",
      (m: ReturnType<typeof montar>) =>
        m.atendimentos.execute.mockResolvedValue(err(new ServicoExternoError("x"))),
    ],
    [
      "limpar a sessão falha",
      (m: ReturnType<typeof montar>) =>
        m.sessoes.limpar.mockResolvedValue(err(new ServicoExternoError("x"))),
    ],
    [
      "o aviso de espera falha",
      (m: ReturnType<typeof montar>) =>
        m.envio.enviar
          .mockResolvedValueOnce(ok(undefined))
          .mockResolvedValueOnce(err(new ServicoExternoError("x"))),
    ],
    [
      "registrar o aviso de espera falha",
      (m: ReturnType<typeof montar>) =>
        m.mensagens.execute.mockResolvedValue(err(new ServicoExternoError("x"))),
    ],
  ])("encaminhar devolve a falha quando %s", async (_nome, falhar) => {
    const montado = montar();
    falhar(montado);

    const resultado = await montado.canal.encaminhar(origem, { resumo: "r" });

    expect(resultado.ok).toBe(false);
  });
});
