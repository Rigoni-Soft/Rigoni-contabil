import { fireEvent, render, screen } from "@testing-library/react";

import { dadosIniciais } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";

import { ProspectContainer } from "./prospect.container";
import { useProspect, type FichaAbertaDoProspect } from "./use-prospect.hook";

jest.mock("./use-prospect.hook", () => ({ useProspect: jest.fn() }));

const FICHA = {} as FichaAbertaDoProspect;

function montar(sobrescritas: Record<string, unknown> = {}) {
  jest.mocked(useProspect).mockReturnValue({
    situacao: "aberta",
    aceitou: true,
    consentimento: {
      declarou: false,
      aoDeclarar: jest.fn(),
      aceitando: false,
      aoAceitar: jest.fn(),
      erro: undefined,
    },
    passo: "empresa",
    progresso: "Passo 2 de 8: Empresa",
    refDoPasso: { current: null },
    dados: dadosIniciais({}),
    ehRevisao: false,
    ...sobrescritas,
  } as unknown as ReturnType<typeof useProspect>);
  return render(<ProspectContainer token="t" ficha={FICHA} />);
}

describe("ProspectContainer", () => {
  it("sem o consentimento, não há campo nenhum para preencher", () => {
    montar({ aceitou: false });

    expect(screen.getByRole("checkbox")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Próximo" })).not.toBeInTheDocument();
  });

  it("no passo Empresa, os campos internos não existem", () => {
    montar();

    expect(screen.getByLabelText(/Razão social, 1ª opção/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Regime/)).not.toBeInTheDocument();
  });

  it("Próximo aciona o hook", () => {
    const aoAvancar = jest.fn();
    montar({ aoAvancar });

    fireEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(aoAvancar).toHaveBeenCalledTimes(1);
  });

  it("no Endereço, não há busca de CEP, que exige sessão", () => {
    montar({ passo: "endereco" });

    expect(screen.queryByRole("button", { name: "Buscar CEP" })).not.toBeInTheDocument();
  });

  it("nos Documentos, não há certificado digital", () => {
    montar({
      passo: "documentos",
      documentosDaEmpresa: [],
      avulso: { linhas: [], rotulo: "", aoMudarRotulo: jest.fn(), aoEscolher: jest.fn() },
    });

    expect(screen.queryByText("Certificado digital")).not.toBeInTheDocument();
  });

  it.each([
    ["recebida", "Recebido"],
    ["indisponivel", "Este link não está mais disponível"],
  ])("na situação %s, troca o formulário pelo aviso", (situacao, aviso) => {
    montar({ situacao });

    expect(screen.getByRole("heading", { name: aviso })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
