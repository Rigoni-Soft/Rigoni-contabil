import { MENSAGEM_CNPJ_DA_TRANSFERENCIA } from "@/shared/kernel/minimos-da-ficha";

import { recusaDoCnpjDigitado, recusaDoServidor } from "./nova-transferencia.presenter";

describe("nova-transferencia.presenter", () => {
  it("CNPJ digitado inválido é recusado antes de ir ao servidor", () => {
    expect(recusaDoCnpjDigitado("11.111.111/1111-11")).toEqual({
      mensagem: MENSAGEM_CNPJ_DA_TRANSFERENCIA,
    });
    expect(recusaDoCnpjDigitado("")).toEqual({ mensagem: MENSAGEM_CNPJ_DA_TRANSFERENCIA });
  });

  it("CNPJ válido, mascarado ou não, passa", () => {
    expect(recusaDoCnpjDigitado("11.222.333/0001-81")).toBeNull();
    expect(recusaDoCnpjDigitado("11222333000181")).toBeNull();
  });

  it("a recusa de CNPJ de Cliente leva ao Cliente", () => {
    const recusa = recusaDoServidor({
      code: "VALIDATION_ERROR",
      message: "Já existe um Cliente com este CNPJ.",
      fields: { clienteId: ["c-1"] },
    });

    expect(recusa).toEqual({
      mensagem: "Já existe um Cliente com este CNPJ.",
      atalho: { href: "/clientes/c-1", rotulo: "Abrir o Cliente" },
    });
  });

  it("a recusa de CNPJ de outra Ficha leva à Ficha, e outro erro não leva a lugar nenhum", () => {
    expect(
      recusaDoServidor({ code: "VALIDATION_ERROR", message: "x", fields: { fichaId: ["f-1"] } })
        .atalho,
    ).toEqual({ href: "/admin/formularios/f-1", rotulo: "Abrir o outro formulário" });
    expect(recusaDoServidor({ code: "FORBIDDEN", message: "Não pode." }).atalho).toBeUndefined();
  });
});
