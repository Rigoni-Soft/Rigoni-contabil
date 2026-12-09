import { render, screen } from "@testing-library/react";

import { ResumoDoSetor } from "@/presentation/components/organisms/resumo-do-setor.component";
import { ok } from "@/shared/kernel/result";

import { cartaoSemResponsavel } from "./carteira-sem-responsavel.presenter";
import { carregarContagemSemResponsavel } from "./carteira-sem-responsavel.server";

const contar = jest.fn();

jest.mock("@/main/clientes.factory", () => ({
  makeCarteiraSemResponsavel: async () => ({ contar }),
}));

describe("card Sem responsável", () => {
  beforeEach(() => contar.mockReset().mockResolvedValue(ok(3)));

  it.each([
    ["lider_setor", "rh"],
    ["admin", "administrativo"],
  ])("%s vê o card com a contagem, abrindo a lista", async (papel, setor) => {
    const contagem = await carregarContagemSemResponsavel({ papel, setor }, "rh");
    if (!contagem?.ok) throw new Error("sem contagem");
    const { cards, grupo } = cartaoSemResponsavel(contagem.value, 10);

    render(
      <ResumoDoSetor
        cards={cards}
        grupos={[grupo]}
        totalClientes={10}
        hrefBase="/rh/resumo"
        busca={null}
      />,
    );

    expect(screen.getByRole("link", { name: /Sem responsável — 3 de 10/ })).toHaveAttribute(
      "href",
      "/rh/resumo/sem-responsavel",
    );
  });

  it.each([
    ["funcionario", "rh"],
    ["lider_setor", "contabil"],
  ])("%s de %s não tem card e nada é consultado", async (papel, setor) => {
    expect(await carregarContagemSemResponsavel({ papel, setor }, "rh")).toBeNull();
    expect(contar).not.toHaveBeenCalled();
  });
});
