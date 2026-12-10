import { formatarCnae } from "@/shared/kernel/cnae";

describe("formatarCnae", () => {
  it("põe a pontuação do código", () => {
    expect(formatarCnae("8630504")).toBe("8630-5/04");
  });

  it("aceita o código já formatado e devolve o que não é um CNAE como veio", () => {
    expect(formatarCnae("8630-5/04")).toBe("8630-5/04");
    expect(formatarCnae("12")).toBe("12");
  });
});
