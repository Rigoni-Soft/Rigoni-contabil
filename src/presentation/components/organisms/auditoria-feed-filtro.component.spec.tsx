import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import type { CampoDeAtorProps } from "@/presentation/components/molecules/campo-de-ator.component";

import { AuditoriaFeedFiltro, type FiltroValues } from "./auditoria-feed-filtro.component";

const CAMPO_DE_ATOR: CampoDeAtorProps = {
  termo: "",
  onTermoChange: () => {},
  onKeyDown: () => {},
  buscando: false,
  orientacao: "",
  opcoes: [],
  indiceAtivo: null,
  onDestacar: () => {},
  onEscolher: () => {},
  escolhido: null,
  onRemover: () => {},
  idLista: "lista",
  idOpcao: (indice) => `opcao-${indice}`,
};

const REGISTER_VAZIO = (() => ({})) as unknown as ReturnType<
  typeof useForm<FiltroValues>
>["register"];

function Wrapper({ onSubmit }: { onSubmit: (v: FiltroValues) => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FiltroValues>();

  return (
    <AuditoriaFeedFiltro
      setores={[]}
      campoDeAtor={CAMPO_DE_ATOR}
      register={register}
      errors={errors}
      onSubmit={handleSubmit(onSubmit)}
      onLimpar={() => {}}
    />
  );
}

describe("AuditoriaFeedFiltro", () => {
  it("submete os valores preenchidos", async () => {
    const onSubmit = jest.fn();
    const usuario = userEvent.setup();
    render(<Wrapper onSubmit={onSubmit} />);

    await usuario.type(screen.getByLabelText("Ação"), "usuario.criar");
    await usuario.selectOptions(screen.getByLabelText("Resultado"), "sucesso");
    await usuario.click(screen.getByRole("button", { name: "Filtrar" }));

    expect(onSubmit.mock.calls[0][0]).toEqual(
      expect.objectContaining({ acao: "usuario.criar", resultado: "sucesso" }),
    );
  });

  it("mostra o aviso de período incompleto no campo correspondente", () => {
    render(
      <AuditoriaFeedFiltro
        setores={[]}
        campoDeAtor={CAMPO_DE_ATOR}
        register={REGISTER_VAZIO}
        errors={{
          dataFim: { type: "custom", message: "Informe as duas datas do período (De e Até)." },
        }}
        onSubmit={() => {}}
        onLimpar={() => {}}
      />,
    );

    expect(screen.getByText("Informe as duas datas do período (De e Até).")).toBeInTheDocument();
  });

  it("mostra o aviso de ator inválido no campo correspondente", () => {
    render(
      <AuditoriaFeedFiltro
        setores={[]}
        campoDeAtor={CAMPO_DE_ATOR}
        register={REGISTER_VAZIO}
        errors={{
          ator: { type: "custom", message: "Identificador de ator inválido." },
        }}
        onSubmit={() => {}}
        onLimpar={() => {}}
      />,
    );

    expect(screen.getByText("Identificador de ator inválido.")).toBeInTheDocument();
  });

  it("o filtro de Setor lista os recebidos, inclusive o inativo, sem lista fixa no código", () => {
    render(
      <AuditoriaFeedFiltro
        setores={[
          { slug: "contabil", nome: "Contábil" },
          { slug: "juridico_antigo", nome: "Jurídico (inativo)" },
        ]}
        campoDeAtor={CAMPO_DE_ATOR}
        register={REGISTER_VAZIO}
        errors={{}}
        onSubmit={() => {}}
        onLimpar={() => {}}
      />,
    );

    expect(screen.getAllByRole("option").map((opcao) => opcao.textContent)).toEqual(
      expect.arrayContaining(["Todos", "Contábil", "Jurídico (inativo)"]),
    );
    expect(screen.queryByRole("option", { name: "Recepção" })).not.toBeInTheDocument();
  });

  it("tem os campos de período, setor, ator, ação, alvo e resultado", () => {
    render(<Wrapper onSubmit={jest.fn()} />);

    expect(screen.getByLabelText("De")).toBeInTheDocument();
    expect(screen.getByLabelText("Até")).toBeInTheDocument();
    expect(screen.getByLabelText("Setor")).toBeInTheDocument();
    expect(screen.getByLabelText("Ator")).toBeInTheDocument();
    expect(screen.getByLabelText("Ação")).toBeInTheDocument();
    expect(screen.getByLabelText("Alvo")).toBeInTheDocument();
    expect(screen.getByLabelText("Resultado")).toBeInTheDocument();
  });

  it("o campo Ator pede o nome, não o id do usuário", () => {
    render(<Wrapper onSubmit={jest.fn()} />);

    expect(screen.getByLabelText("Ator")).toHaveAttribute(
      "placeholder",
      "Digite ao menos 3 letras do nome",
    );
  });
});
