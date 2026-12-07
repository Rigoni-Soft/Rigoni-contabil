import type { DadosDoClienteRepository } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { EditarDadosDoCliente } from "./editar-dados-do-cliente.use-case";

const CLIENTE = "11111111-1111-1111-1111-111111111111";
const ENTRADA = {
  clienteId: CLIENTE,
  empresa: "  Padaria Nova Ltda ",
  cnpj: "11.222.333/0001-81",
  email: " contato@padaria.com.br ",
};
const ADM = { papel: "funcionario", setor: "administrativo" };

function montar(
  ator: { papel: string; setor: string } | null = ADM,
  resposta: Result<void, ValidationError> = ok(undefined),
) {
  const gravados: unknown[][] = [];
  const sessao: SessaoPort = { usuarioAtual: async () => (ator ? { id: "u1", ...ator } : null) };
  const repositorio: DadosDoClienteRepository = {
    buscar: async () =>
      ok({
        id: CLIENTE,
        empresa: "Padaria Ltda",
        cnpj: "11222333000181",
        regime: "simples_nacional",
        email: null,
        contatos: [],
      }),
    editar: async (...args) => {
      gravados.push(args);
      return resposta;
    },
  };
  return { caso: new EditarDadosDoCliente(sessao, repositorio), gravados };
}

describe("EditarDadosDoCliente", () => {
  it.each([
    ["admin", "administrativo"],
    ["lider_setor", "administrativo"],
    ["funcionario", "administrativo"],
  ])("%s de %s grava os dados normalizados", async (papel, setor) => {
    const { caso, gravados } = montar({ papel, setor });

    const r = await caso.execute(ENTRADA);

    expect(r.ok).toBe(true);
    expect(gravados).toEqual([
      [
        CLIENTE,
        { empresa: "Padaria Nova Ltda", cnpj: "11222333000181", email: "contato@padaria.com.br" },
      ],
    ]);
  });

  it("e-mail vazio apaga o e-mail", async () => {
    const { caso, gravados } = montar();

    await caso.execute({ ...ENTRADA, email: "  " });

    expect(gravados[0][1]).toMatchObject({ email: null });
  });

  it.each([
    null,
    { papel: "lider_setor", setor: "simples_nacional" },
    { papel: "funcionario", setor: "rh" },
    { papel: "lider_setor", setor: "societario" },
  ])("recusa pela política, sem gravar: %j", async (ator) => {
    const { caso, gravados } = montar(ator);

    const r = await caso.execute(ENTRADA);

    expect(r).toMatchObject({ ok: false, error: expect.any(ForbiddenError) });
    expect(gravados).toEqual([]);
  });

  it.each([
    [{ cnpj: "11.222.333/0001-00" }, "cnpj"],
    [{ empresa: "   " }, "empresa"],
    [{ email: "sem-arroba" }, "email"],
  ])("recusa %j com o motivo no campo, sem gravar", async (invalido, campo) => {
    const { caso, gravados } = montar();

    const r = await caso.execute({ ...ENTRADA, ...invalido });

    expect(!r.ok && r.error).toBeInstanceOf(ValidationError);
    expect(!r.ok && Object.keys((r.error as ValidationError).fields ?? {})).toEqual([campo]);
    expect(gravados).toEqual([]);
  });

  it("devolve a recusa do CNPJ já usado por outro Cliente", async () => {
    const repetido = new ValidationError("CNPJ já cadastrado para outro Cliente.", {
      cnpj: ["já cadastrado"],
    });
    const { caso } = montar(ADM, err(repetido));

    const r = await caso.execute(ENTRADA);

    expect(!r.ok && r.error).toBe(repetido);
  });
});
