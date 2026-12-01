import type { SetorRepository } from "@/modules/setores/application/ports/out/setor.repository";
import type { Setor } from "@/modules/setores/domain/entities/setor.entity";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ListarSetores } from "./listar-setores.use-case";

class SetorRepositoryEmMemoria implements SetorRepository {
  constructor(private readonly setores: Setor[]) {}
  async listarTodos(): Promise<Result<Setor[], AppError>> {
    return ok(this.setores);
  }
}

const erros = { registrar: () => undefined };

const setor = (slug: string, nome: string, extras: Partial<Setor> = {}): Setor => ({
  slug,
  nome,
  ativo: true,
  recepcao: false,
  ...extras,
});

describe("ListarSetores", () => {
  it("ordena os ativos em ordem alfabética pt-BR, sem diferenciar acento nem caixa", async () => {
    const listar = new ListarSetores(
      new SetorRepositoryEmMemoria([
        setor("tributario", "Tributário"),
        setor("contabil", "Contábil"),
        setor("zeladoria", "zeladoria"),
        setor("administrativo", "Administrativo"),
        setor("condominios", "Condomínios"),
        setor("arquivo", "ÁRVORE"),
      ]),
      erros,
    );

    const resultado = await listar.execute();

    expect(resultado.ok && resultado.value.ativos.map((s) => s.nome)).toEqual([
      "Administrativo",
      "ÁRVORE",
      "Condomínios",
      "Contábil",
      "Tributário",
      "zeladoria",
    ]);
  });

  it("deixa os inativos só na leitura de rótulos, para o histórico", async () => {
    const listar = new ListarSetores(
      new SetorRepositoryEmMemoria([
        setor("rh", "RH"),
        setor("extinto", "Extinto", { ativo: false }),
      ]),
      erros,
    );

    const resultado = await listar.execute();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.value.ativos.map((s) => s.slug)).toEqual(["rh"]);
    expect(resultado.value.rotulos).toEqual({ rh: "RH", extinto: "Extinto" });
  });

  it("marca a recepção ativa e a devolve como atributo", async () => {
    const listar = new ListarSetores(
      new SetorRepositoryEmMemoria([
        setor("rh", "RH"),
        setor("recepcao", "Recepção", { recepcao: true }),
      ]),
      erros,
    );

    const resultado = await listar.execute();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.value.recepcao).toBe("recepcao");
    expect(resultado.value.ativos.find((s) => s.slug === "recepcao")?.recepcao).toBe(true);
    expect(resultado.value.ativos.find((s) => s.slug === "rh")?.recepcao).toBe(false);
  });

  it("devolve recepção nula quando nenhum Setor ativo é a recepção", async () => {
    const listar = new ListarSetores(new SetorRepositoryEmMemoria([setor("rh", "RH")]), erros);

    const resultado = await listar.execute();

    expect(resultado.ok && resultado.value.recepcao).toBeNull();
  });

  it("repassa a falha de leitura do repositório e a registra", async () => {
    const falha = new PersistenciaError("banco fora");
    const registrar = jest.fn();
    const listar = new ListarSetores({ listarTodos: async () => err(falha) }, { registrar });

    const resultado = await listar.execute();

    expect(resultado.ok).toBe(false);
    expect(registrar).toHaveBeenCalledWith("Falha ao ler os Setores.", falha);
  });
});
