import {
  atorParaOpcao,
  orientacaoDoTermo,
  registroAcaoParaView,
} from "@/modules/auditoria/presentation/view-models/feed/feed.presenter";

const BASE = {
  id: "1",
  ator: "11111111-1111-1111-1111-111111111111",
  atorNome: "Ana Admin",
  setor: "administrativo",
  acao: "usuario.criar",
  alvo: "usuário x",
  resultado: "sucesso",
  dataHora: "2026-09-25T12:00:00.000Z",
};

describe("registroAcaoParaView", () => {
  it("formata dataHora em pt-BR no timezone de negócio (América/São Paulo), preservando os demais campos", () => {
    const view = registroAcaoParaView(BASE);

    expect(view.dataHora).toBe("25/09/2026, 09:00:00");
    expect(view).toMatchObject({ id: "1", acao: "usuario.criar", resultado: "sucesso" });
  });

  it("mostra o nome do ator na coluna, nunca o id", () => {
    const view = registroAcaoParaView(BASE);

    expect(view.ator).toBe("Ana Admin");
    expect(JSON.stringify(view)).not.toContain(BASE.ator);
  });

  it("troca o slug do Setor pelo nome, inclusive de Setor inativo, e mantém o slug sem rótulo", () => {
    const rotulos = { simples_nacional: "Simples Nacional", extinto: "Extinto" };

    expect(registroAcaoParaView({ ...BASE, setor: "simples_nacional" }, rotulos).setor).toBe(
      "Simples Nacional",
    );
    expect(registroAcaoParaView({ ...BASE, setor: "extinto" }, rotulos).setor).toBe("Extinto");
    expect(registroAcaoParaView({ ...BASE, setor: "sem_rotulo" }, rotulos).setor).toBe(
      "sem_rotulo",
    );
  });

  it("um instante que é dia seguinte em UTC mostra o dia correto em São Paulo, perto da virada", () => {
    const view = registroAcaoParaView({ ...BASE, id: "2", dataHora: "2026-09-30T02:30:00.000Z" });

    expect(view.dataHora).toBe("29/09/2026, 23:30:00");
  });
});

describe("atorParaOpcao", () => {
  const ATOR = { id: "a1", nome: "Ana", setor: "contabil", papel: "funcionario" };

  it("monta o detalhe com o nome do Setor e o Papel", () => {
    expect(atorParaOpcao(ATOR, { contabil: "Fiscal" })).toEqual({
      id: "a1",
      nome: "Ana",
      detalhe: "Fiscal · Funcionário",
    });
  });

  it("o ator de sistema, sem Setor nem Papel, diz que são ações automáticas", () => {
    expect(atorParaOpcao({ id: "0", nome: "Sistema" }, {}).detalhe).toBe("Ações automáticas");
  });
});

describe("orientacaoDoTermo", () => {
  it.each([
    ["", false, false, ""],
    ["an", false, false, "Digite ao menos 3 letras."],
    ["ana", false, false, ""],
    ["ana", true, true, ""],
    ["ana", true, false, "Nenhum usuário encontrado."],
  ])("termo %j (buscou %s, achou %s) orienta com %j", (termo, buscou, achou, texto) => {
    expect(orientacaoDoTermo(termo, buscou, achou)).toBe(texto);
  });
});
