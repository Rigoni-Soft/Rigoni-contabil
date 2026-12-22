import { MENSAGEM_DO_CLIENTE_INATIVO, recusaDoCnpjEmUso } from "./cnpj-em-uso.service";

describe("recusaDoCnpjEmUso", () => {
  it("CNPJ livre não recusa", () => {
    expect(recusaDoCnpjEmUso(null)).toBeNull();
  });

  it("Cliente ativo recusa e devolve onde está", () => {
    const recusa = recusaDoCnpjEmUso({ tipo: "cliente", id: "c-1", ativo: true });

    expect(recusa?.message).toBe("Já existe um Cliente com este CNPJ.");
    expect(recusa?.fields).toEqual({ clienteId: ["c-1"] });
  });

  it("Cliente inativo orienta à Ficha de alteração", () => {
    const recusa = recusaDoCnpjEmUso({ tipo: "cliente", id: "c-2", ativo: false });

    expect(recusa?.message).toBe(MENSAGEM_DO_CLIENTE_INATIVO);
    expect(recusa?.fields).toEqual({ clienteId: ["c-2"], clienteInativo: ["c-2"] });
  });

  it("Ficha em andamento recusa e aponta a Ficha", () => {
    const recusa = recusaDoCnpjEmUso({ tipo: "ficha", id: "f-1" });

    expect(recusa?.message).toBe("Já existe um formulário em andamento com este CNPJ.");
    expect(recusa?.fields).toEqual({ fichaId: ["f-1"] });
  });

  it.each([
    ["Cliente", { tipo: "cliente", ativo: true }],
    ["Ficha", { tipo: "ficha" }],
  ] as const)("%s fora da vista de quem consulta recusa sem apontar o id", (_nome, onde) => {
    expect(recusaDoCnpjEmUso(onde)?.fields).toBeUndefined();
  });
});
