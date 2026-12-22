import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { BaixaDoClienteContainer } from "./baixa-do-cliente.container";

const mockAoAbrir = jest.fn();
const mockAoReativar = jest.fn();

jest.mock("./use-baixa-do-cliente.hook", () => ({
  useAberturaDeBaixa: () => ({
    painelId: "baixa",
    campos: {
      dataDeFim: "",
      motivo: "",
      escritorioQueAssume: "",
      contatoNome: "",
      contatoTelefone: "",
    },
    tamanhos: { motivo: 1000, escritorioQueAssume: 200, contatoNome: 120, contatoTelefone: 20 },
    pendente: false,
    aoMudar: jest.fn(),
    aoAbrir: (...args: unknown[]) => mockAoAbrir(...args),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
  }),
  useReativacaoDoCliente: () => ({
    abrindo: false,
    aoReativar: (...args: unknown[]) => mockAoReativar(...args),
  }),
}));

const CLIENTE = "11111111-1111-4111-8111-111111111111";

const montar = (props: Partial<React.ComponentProps<typeof BaixaDoClienteContainer>>) =>
  render(<BaixaDoClienteContainer clienteId={CLIENTE} situacao="sem_baixa" {...props} />);

describe("BaixaDoClienteContainer", () => {
  beforeEach(() => jest.clearAllMocks());

  it("Cliente sem baixa: oferece abrir a Ficha de baixa e o clique chama o hook", async () => {
    montar({});

    await userEvent.click(screen.getByRole("button", { name: "Abrir Ficha de baixa" }));

    expect(mockAoAbrir).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Reativar" })).toBeNull();
  });

  it("Cliente baixado: oferece Reativar, não a baixa, e o clique chama o hook", async () => {
    montar({ situacao: "baixada", dataDeFim: "31/01/2026" });

    await userEvent.click(screen.getByRole("button", { name: "Reativar" }));

    expect(mockAoReativar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Abrir Ficha de baixa" })).toBeNull();
  });

  it("baixa futura: oferece Cancelar baixa e o clique chama o hook", async () => {
    montar({ situacao: "agendada", dataDeFim: "31/12/2099" });

    await userEvent.click(screen.getByRole("button", { name: "Cancelar baixa" }));

    expect(mockAoReativar).toHaveBeenCalledTimes(1);
  });
});
