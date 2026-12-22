import { render, screen } from "@testing-library/react";

import { BaixaDoClienteContainer } from "./baixa-do-cliente.container";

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
    tamanhoDoMotivo: 1000,
    pendente: false,
    aoMudar: jest.fn(),
    aoAbrir: jest.fn(),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
  }),
  useReativacaoDoCliente: () => ({ abrindo: false, aoReativar: jest.fn() }),
}));

const CLIENTE = "11111111-1111-4111-8111-111111111111";

const montar = (props: Partial<React.ComponentProps<typeof BaixaDoClienteContainer>>) =>
  render(<BaixaDoClienteContainer clienteId={CLIENTE} situacao="sem_baixa" {...props} />);

describe("BaixaDoClienteContainer", () => {
  it("Cliente sem baixa: oferece abrir a Ficha de baixa", () => {
    montar({});

    expect(screen.getByRole("button", { name: "Abrir Ficha de baixa" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reativar" })).toBeNull();
  });

  it("Cliente baixado: oferece Reativar, não a baixa", () => {
    montar({ situacao: "baixada", dataDeFim: "31/01/2026" });

    expect(screen.getByRole("button", { name: "Reativar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Abrir Ficha de baixa" })).toBeNull();
  });

  it("baixa futura: oferece Cancelar baixa", () => {
    montar({ situacao: "agendada", dataDeFim: "31/12/2099" });

    expect(screen.getByRole("button", { name: "Cancelar baixa" })).toBeInTheDocument();
  });
});
