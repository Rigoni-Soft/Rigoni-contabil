import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type * as FabricaDoCampo from "../../../../../../test-support/campo-de-ator-de-teste";
import { FeedContainer } from "./feed.container";

const aoSubmeter = jest.fn((e?: React.BaseSyntheticEvent) => e?.preventDefault());
const aoLimpar = jest.fn();

jest.mock("@/modules/auditoria/presentation/view-models/feed/use-feed.hook", () => ({
  useFeed: () => ({
    register: () => ({}),
    campoDeAtor: jest
      .requireActual<typeof FabricaDoCampo>("../../../../../../test-support/campo-de-ator-de-teste")
      .campoDeAtorDeTeste({ termo: "Ana" }),
    errors: {},
    aoSubmeter,
    aoLimpar,
    registros: [
      {
        id: "1",
        ator: "admin-1",
        setor: "administrativo",
        acao: "usuario.criar",
        alvo: "funcionario@rigonicontabil.local",
        resultado: "sucesso",
        dataHora: "2026-09-25T12:00:00.000Z",
      },
    ],
    carregando: false,
    erro: undefined,
  }),
}));

describe("FeedContainer", () => {
  it("passa os registros e o campo de ator do hook pra View", () => {
    render(<FeedContainer initialData={[]} setores={[]} />);

    expect(screen.getByText("funcionario@rigonicontabil.local")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Ator" })).toHaveValue("Ana");
  });

  it("clicar em Limpar chama a função do hook", async () => {
    const usuario = userEvent.setup();
    render(<FeedContainer initialData={[]} setores={[]} />);

    await usuario.click(screen.getByRole("button", { name: "Limpar" }));

    expect(aoLimpar).toHaveBeenCalledTimes(1);
  });
});
