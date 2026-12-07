import { ConsultaError } from "@/shared/errors/consulta.error";
import type { ConsultaDeBusca, FonteDeBuscaPort, ItemDaBusca } from "@/shared/kernel/busca";
import { err, ok } from "@/shared/kernel/result";
import { semAcento } from "@/shared/kernel/texto";

import { Buscar, LIMITE_POR_TIPO } from "./buscar.use-case";

function fonteEmMemoria(tipo: string, titulos: string[]) {
  const consultas: ConsultaDeBusca[] = [];
  const fonte: FonteDeBuscaPort = {
    tipo,
    async buscar(consulta) {
      consultas.push(consulta);
      const itens: ItemDaBusca[] = titulos
        .filter((titulo) =>
          consulta.padroes.every((padrao) => new RegExp(padrao, "i").test(semAcento(titulo))),
        )
        .map((titulo) => ({ id: titulo, titulo }));
      return ok(itens.slice(0, consulta.limite));
    },
  };
  return { fonte, consultas };
}

const titulosDe = async (buscar: Buscar, termo: string) => {
  const resultado = await buscar.execute(termo);
  if (!resultado.ok) throw new Error(resultado.error.message);
  return resultado.value.flatMap((grupo) => grupo.itens.map((item) => item.titulo));
};

describe("Buscar", () => {
  it("casa sem acento nem caixa, com todas as palavras em qualquer ordem", async () => {
    const { fonte } = fonteEmMemoria("pessoa", ["João da Conceição", "Joana Silva"]);

    expect(await titulosDe(new Buscar([fonte]), "CONCEICAO joao")).toEqual(["João da Conceição"]);
  });

  it.each(["", "  ", "ab", "  ab  ", "\u0301\u0301\u0301", "Jo\u0303"])(
    "não consulta fonte alguma com o termo curto %p",
    async (termo) => {
      const { fonte, consultas } = fonteEmMemoria("pessoa", ["abacate"]);

      expect(await new Buscar([fonte]).execute(termo)).toEqual(ok([]));
      expect(consultas).toEqual([]);
    },
  );

  it("agrupa por tipo, na ordem de registro, e omite o tipo sem resultado", async () => {
    const buscar = new Buscar([
      fonteEmMemoria("setor", ["Fiscal"]).fonte,
      fonteEmMemoria("cliente", ["Padaria"]).fonte,
      fonteEmMemoria("pessoa", ["Fiscalina"]).fonte,
    ]);

    expect(await buscar.execute("fiscal")).toEqual(
      ok([
        { tipo: "setor", itens: [{ id: "Fiscal", titulo: "Fiscal" }], temMais: false },
        { tipo: "pessoa", itens: [{ id: "Fiscalina", titulo: "Fiscalina" }], temMais: false },
      ]),
    );
  });

  it.each([
    [LIMITE_POR_TIPO, false],
    [LIMITE_POR_TIPO + 1, true],
  ])("corta no limite por tipo e avisa quando há mais (%i encontrados)", async (total, temMais) => {
    const titulos = Array.from({ length: total }, (_, indice) => `Maria ${indice}`);

    const resultado = await new Buscar([fonteEmMemoria("pessoa", titulos).fonte]).execute("maria");

    if (!resultado.ok) throw new Error(resultado.error.message);
    expect(resultado.value[0].itens).toHaveLength(LIMITE_POR_TIPO);
    expect(resultado.value[0].temMais).toBe(temMais);
  });

  it("devolve a falha de uma fonte, sem resultado parcial", async () => {
    const falha = new ConsultaError("Falha na fonte.");
    const quebrada: FonteDeBuscaPort = { tipo: "cliente", buscar: async () => err(falha) };

    const resultado = await new Buscar([
      fonteEmMemoria("pessoa", ["Maria"]).fonte,
      quebrada,
    ]).execute("maria");

    expect(resultado).toEqual(err(falha));
  });
});
