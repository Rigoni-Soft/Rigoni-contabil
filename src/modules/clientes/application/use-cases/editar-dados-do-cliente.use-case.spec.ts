import type { RegistrarAcaoAuditoria } from "@/modules/clientes/application/ports/out/auditoria.provider";
import type { ClienteQueryPort } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { ClienteRepository } from "@/modules/clientes/application/ports/out/cliente.repository";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { EditarDadosDoCliente } from "./editar-dados-do-cliente.use-case";

const CLIENTE = "11111111-1111-1111-1111-111111111111";
const LIDO = { empresa: "Padaria Ltda", cnpj: "11222333000181", email: null };
const ENTRADA = {
  lido: LIDO,
  clienteId: CLIENTE,
  empresa: "  Padaria Nova Ltda ",
  cnpj: "11.222.333/0001-81",
  email: " contato@padaria.com.br ",
};
const ADM = { papel: "funcionario", setor: "administrativo" };
const FALHA = {
  ator: "u1",
  setor: "administrativo",
  acao: "cliente.editar-dados",
  alvo: "11222333000181",
  resultado: "falha",
};

function montar(
  ator: { papel: string; setor: string } | null = ADM,
  resposta: Result<void, AppError> = ok(undefined),
) {
  const gravados: unknown[][] = [];
  const auditados: RegistrarAcaoAuditoria[] = [];
  const sessao: SessaoPort = { usuarioAtual: async () => (ator ? { id: "u1", ...ator } : null) };
  const consulta = {
    buscarDadosDoCliente: async () =>
      ok({ id: CLIENTE, ...LIDO, regime: "simples_nacional", contatos: [] }),
  } as unknown as ClienteQueryPort;
  const clientes = {
    atualizarDados: async (cliente: Cliente, lido: unknown) => {
      gravados.push([
        cliente.id,
        {
          empresa: cliente.empresa,
          cnpj: cliente.cnpj.valor,
          email: cliente.email?.valor ?? null,
        },
        lido,
      ]);
      return resposta;
    },
  } as unknown as ClienteRepository;
  const auditoria = {
    registrar: async (registro: RegistrarAcaoAuditoria) => void auditados.push(registro),
  };
  const caso = new EditarDadosDoCliente(sessao, consulta, clientes, auditoria);
  return { caso, gravados, auditados };
}

describe("EditarDadosDoCliente", () => {
  it.each([
    ["admin", "administrativo"],
    ["lider_setor", "administrativo"],
    ["funcionario", "administrativo"],
  ])("%s de %s grava os dados normalizados", async (papel, setor) => {
    const { caso, gravados } = montar({ papel, setor });

    const r = await caso.execute(ENTRADA);

    const normalizados = {
      empresa: "Padaria Nova Ltda",
      cnpj: "11222333000181",
      email: "contato@padaria.com.br",
    };
    expect(r.ok && r.value).toEqual(normalizados);
    expect(gravados).toEqual([[CLIENTE, normalizados, LIDO]]);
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
    const { caso, gravados, auditados } = montar();

    const r = await caso.execute({ ...ENTRADA, ...invalido });
    expect(auditados).toEqual([FALHA]);

    expect(!r.ok && r.error).toBeInstanceOf(ValidationError);
    expect(!r.ok && Object.keys((r.error as ValidationError).fields ?? {})).toEqual([campo]);
    expect(gravados).toEqual([]);
  });

  it("resultado sem confirmação volta ao chamador, sem auditar falha", async () => {
    const incerto = new ResultadoIncertoError("Não foi possível confirmar a gravação.");
    const { caso, auditados } = montar(ADM, err(incerto));

    const r = await caso.execute(ENTRADA);

    expect(!r.ok && r.error).toBe(incerto);
    expect(auditados).toEqual([]);
  });

  it("devolve a recusa do CNPJ já usado por outro Cliente", async () => {
    const repetido = new ValidationError("CNPJ já cadastrado para outro Cliente.", {
      cnpj: ["já cadastrado"],
    });
    const { caso, auditados } = montar(ADM, err(repetido));

    const r = await caso.execute(ENTRADA);

    expect(!r.ok && r.error).toBe(repetido);
    expect(auditados).toEqual([FALHA]);
  });
});
