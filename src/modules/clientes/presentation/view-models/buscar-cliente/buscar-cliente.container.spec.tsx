import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { cadastroOperacionalDeTeste } from "../../../../../../test-support/cadastro-de-teste";
import { BuscarClienteContainer } from "./buscar-cliente.container";
import { useBuscaDeCliente } from "./use-busca-de-cliente.hook";

jest.mock("./use-busca-de-cliente.hook", () => ({ useBuscaDeCliente: jest.fn() }));
const mockFormulario = jest.fn();
jest.mock(
  "@/modules/clientes/presentation/view-models/editar-cadastro-operacional/editar-cadastro-operacional.container",
  () => ({
    EditarCadastroOperacionalContainer: (props: object) => {
      mockFormulario(props);
      return <p>formulário</p>;
    },
  }),
);

const BUSCA = {
  termo: "",
  onTermoChange: jest.fn(),
  inativos: false,
  onInativosChange: jest.fn(),
  onKeyDown: jest.fn(),
  buscando: false,
  campoRef: { current: null },
  semResultado: false,
  abrindo: false,
  onTentarNovamente: jest.fn(),
  sugestoes: [],
  indiceAtivo: null,
  onDestacar: jest.fn(),
  onSelecionar: jest.fn(),
  idLista: "lista",
  idOpcao: (indice: number) => `opcao-${indice}`,
};

function renderCom(estado: object) {
  jest.mocked(useBuscaDeCliente).mockReturnValue(estado as ReturnType<typeof useBuscaDeCliente>);
  render(<BuscarClienteContainer papel="funcionario" setor="rh" setorEhRecepcao={false} />);
}

describe("BuscarClienteContainer", () => {
  it("sem painel, mostra a busca do hook e entrega o que é digitado", async () => {
    renderCom({ busca: BUSCA });

    await userEvent.setup().type(screen.getByLabelText(/empresa ou cnpj/i), "P");

    expect(BUSCA.onTermoChange).toHaveBeenCalledWith("P");
  });

  it("com painel, mostra o cadastro no lugar da busca e a nova busca chama o hook", async () => {
    const onNovaBusca = jest.fn();
    const cadastro = {
      dados: cadastroOperacionalDeTeste(),
      ator: { papel: "funcionario", setor: "rh" },
      readOnly: true,
      podeAtribuirResponsavel: false,
      onCancelar: jest.fn(),
      aoSalvar: { tipo: "fechar", executar: jest.fn() },
    };
    renderCom({
      busca: BUSCA,
      painel: { titulo: "Editar cadastro operacional", onNovaBusca, cadastro },
    });

    expect(screen.getByText("formulário")).toBeInTheDocument();
    expect(mockFormulario).toHaveBeenLastCalledWith(cadastro);
    expect(screen.queryByLabelText(/empresa ou cnpj/i)).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Nova busca" }));

    expect(onNovaBusca).toHaveBeenCalled();
  });
});
