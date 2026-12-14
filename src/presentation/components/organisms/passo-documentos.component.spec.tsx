import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { LinhaDoDocumento } from "@/presentation/components/molecules/linha-de-documento.component";

import { PassoDocumentos } from "./passo-documentos.component";

const PENDENTE: LinhaDoDocumento = {
  chave: "contrato_social",
  rotulo: "Contrato social",
  anteriores: [],
  aoEscolher: jest.fn(),
};
const ANEXADO: LinhaDoDocumento = {
  chave: "alvara",
  rotulo: "Alvará",
  atual: {
    id: "d2",
    versao: 2,
    nome: "alvara-novo.pdf",
    quando: "10/12/2026 10:00",
    tamanho: "1,2 MB",
  },
  anteriores: [
    { id: "d1", versao: 1, nome: "alvara.pdf", quando: "09/12/2026 09:00", tamanho: "900 KB" },
  ],
  aoEscolher: jest.fn(),
  aoRemover: jest.fn(),
};

function montar(parcial: Partial<React.ComponentProps<typeof PassoDocumentos>> = {}) {
  const props = {
    grupos: [{ titulo: "Documentos da empresa", linhas: [PENDENTE, ANEXADO] }],
    avulso: { linhas: [], rotulo: "", aoMudarRotulo: jest.fn(), aoEscolher: jest.fn() },
    valores: { certificadoDigital: { tem: false, validade: "" } },
    aoMudar: jest.fn(),
    aceitar: ".pdf",
    ocupado: false,
    ...parcial,
  };
  render(<PassoDocumentos {...props} />);
  return props;
}

describe("PassoDocumentos", () => {
  it("mostra sempre o aviso para não colocar senha, junto dos limites", () => {
    montar();

    expect(screen.getByText(/Não coloque senha nem dados de acesso/)).toBeInTheDocument();
    expect(screen.getByText(/até 10 MB cada e 50 MB por formulário/)).toBeInTheDocument();
  });

  it("a linha mostra pendente, ou anexado com versão, e o histórico das anteriores", () => {
    montar();

    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.getByText(/Anexado: alvara-novo.pdf · versão 2/)).toBeInTheDocument();
    expect(screen.getByText(/Versão 1: alvara.pdf/)).toBeInTheDocument();
    expect(screen.getByLabelText("Anexar nova versão de Alvará")).toBeInTheDocument();
    expect(screen.getByLabelText("Anexar Contrato social")).toBeInTheDocument();
  });

  it("remover só aparece onde o documento pode sair, e dispara a remoção", async () => {
    montar();

    expect(screen.getAllByRole("button", { name: /Remover/ })).toHaveLength(1);
    await userEvent.setup().click(screen.getByRole("button", { name: "Remover Alvará" }));

    expect(ANEXADO.aoRemover).toHaveBeenCalledTimes(1);
  });

  it("depois da confirmação (sem aoRemover) não há botão de remover", () => {
    montar({
      grupos: [{ titulo: "Documentos da empresa", linhas: [{ ...ANEXADO, aoRemover: undefined }] }],
    });

    expect(screen.queryByRole("button", { name: /Remover/ })).not.toBeInTheDocument();
  });

  it("mostra a mensagem de limite ou de tipo recusado", () => {
    montar({ erro: "O arquivo aceita até 10 MB." });

    expect(screen.getByRole("alert")).toHaveTextContent("O arquivo aceita até 10 MB.");
  });

  it("Outros pede o nome antes de aceitar o arquivo", async () => {
    const { avulso } = montar();

    expect(screen.getByLabelText("Anexar documento em Outros")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.setup().type(screen.getByLabelText(/Nome do documento/), "A");

    expect(avulso.aoMudarRotulo).toHaveBeenCalledWith("A");
  });

  it("Outros com nome libera o anexo", () => {
    montar({
      avulso: { linhas: [], rotulo: "Laudo", aoMudarRotulo: jest.fn(), aoEscolher: jest.fn() },
    });

    expect(screen.getByLabelText("Anexar documento em Outros")).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("o certificado digital é só um registro: tem e validade", async () => {
    const { aoMudar } = montar();
    const usuario = userEvent.setup();

    expect(screen.queryByLabelText("Validade do certificado")).not.toBeInTheDocument();
    await usuario.click(screen.getByLabelText("A empresa tem certificado digital"));

    expect(aoMudar).toHaveBeenCalledWith({ certificadoDigital: { tem: true, validade: "" } });
  });

  it("com certificado, pede a validade", () => {
    montar({ valores: { certificadoDigital: { tem: true, validade: "2027-05-01" } } });

    expect(screen.getByLabelText("Validade do certificado")).toHaveValue("2027-05-01");
  });
});
