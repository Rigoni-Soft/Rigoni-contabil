import { recusarNoFormulario } from "./recusar-no-formulario";

type Valores = { empresa: string; cnpj: string };

const CAMPOS = ["empresa", "cnpj"] as const;

describe("recusarNoFormulario", () => {
  const setError = jest.fn();
  const setErroServidor = jest.fn();
  const recusar = (fields?: Record<string, string[]>) =>
    recusarNoFormulario<Valores>(
      { message: "Dados inválidos.", fields },
      CAMPOS,
      setError,
      setErroServidor,
    );

  beforeEach(() => jest.resetAllMocks());

  it("marca os campos recusados e foca o primeiro da tela", () => {
    recusar({ cnpj: ["CNPJ repetido"], empresa: ["Informe a Empresa"] });

    expect(setError.mock.calls).toEqual([
      ["empresa", { message: "Informe a Empresa" }, { shouldFocus: true }],
      ["cnpj", { message: "CNPJ repetido" }, { shouldFocus: false }],
    ]);
    expect(setErroServidor).not.toHaveBeenCalled();
  });

  it.each([
    ["sem campos", undefined],
    ["só com campo que a tela não desenha", { clienteId: ["Cliente inválido"] }],
    ["com campo sem mensagem", { cnpj: [] }],
  ])("recusa %s mostra a mensagem geral", (_caso, fields) => {
    recusar(fields);

    expect(setErroServidor).toHaveBeenCalledWith("Dados inválidos.");
    expect(setError).not.toHaveBeenCalled();
  });
});
