import { ConflictError } from "@/shared/errors/conflict.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";

import { erroDoBanco, PG_ESTADO_INVALIDO } from "./erro-do-banco.mapper";

const porCodigo = { [PG_ESTADO_INVALIDO]: new ConflictError("Fora do estado.") };

describe("erroDoBanco", () => {
  it("devolve o erro do código conhecido", () => {
    expect(erroDoBanco("55000", porCodigo, "Falhou.")).toEqual(porCodigo["55000"]);
  });

  it.each(["08006", undefined])("o código %s vira falha de gravação", (codigo) => {
    const erro = erroDoBanco(codigo, porCodigo, "Falhou.");

    expect(erro).toBeInstanceOf(PersistenciaError);
    expect(erro.message).toBe("Falhou.");
  });
});
