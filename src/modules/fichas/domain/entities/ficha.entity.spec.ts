import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import { ConflictError } from "@/shared/errors/conflict.error";

import { EMPRESA_COMPLETA, fichaDeAbertura } from "../../../../../test-support/fichas-falsas";

const passo = (nome: string) => {
  const criado = PassoDaFicha.criar(nome);
  if (!criado.ok) throw new Error(criado.error.message);
  return criado.value;
};

describe("Ficha", () => {
  it("nasce em rascunho e exige id, tipo e autor", () => {
    const sem = Ficha.builder().build();

    expect(!sem.ok && sem.error.message).toContain("Ficha sem id.");
    expect(!sem.ok && sem.error.message).toContain("Ficha sem autor.");
    expect(!sem.ok && sem.error.message).toContain("Tipo de Ficha inválido");
  });

  it("recusa estado e passo desconhecidos ao restaurar", () => {
    const estado = Ficha.builder()
      .restaurar({ id: "a", tipo: "abertura", estado: "x", criadaPor: "b", passos: {} })
      .build();
    const passoInvalido = Ficha.builder()
      .restaurar({
        id: "a",
        tipo: "abertura",
        estado: "rascunho",
        criadaPor: "b",
        passos: { y: {} },
      })
      .build();

    expect(estado.ok).toBe(false);
    expect(passoInvalido.ok).toBe(false);
  });

  it("salvar um passo devolve outra Ficha e deixa a original intacta", () => {
    const original = fichaDeAbertura();

    const alterada = original.salvarPasso(passo("empresa"), EMPRESA_COMPLETA);

    expect(alterada.ok && alterada.value.passos.empresa).toEqual(EMPRESA_COMPLETA);
    expect(original.passos.empresa).toBeUndefined();
  });

  it("o rascunho não exige nada, e enviar exige nome, data e Regime", () => {
    const ficha = fichaDeAbertura();

    expect(ficha.pendenciasParaEnviar()).toHaveLength(3);
    expect(ficha.enviar().ok).toBe(false);
  });

  it("enviar muda o estado e não deixa mais alterar nem enviar de novo", () => {
    const enviada = fichaDeAbertura({ empresa: EMPRESA_COMPLETA }).enviar();

    expect(enviada.ok && enviada.value.estado.valor).toBe("enviada");
    if (!enviada.ok) return;
    const alteracao = enviada.value.salvarPasso(passo("endereco"), {});
    const reenvio = enviada.value.enviar();
    expect(!alteracao.ok && alteracao.error).toBeInstanceOf(ConflictError);
    expect(!reenvio.ok && reenvio.error).toBeInstanceOf(ConflictError);
  });

  it("os outros tipos ainda não têm mínimos de envio", () => {
    const baixa = Ficha.builder()
      .restaurar({ id: "a", tipo: "baixa", estado: "rascunho", criadaPor: "b", passos: {} })
      .build();

    expect(baixa.ok && baixa.value.pendenciasParaEnviar()).toEqual([]);
  });
});
