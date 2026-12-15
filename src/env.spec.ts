const BASE = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};

const ORIGINAL = { ...process.env };
const SEGREDO_DO_LINK = "segredo-do-link-de-teste-com-mais-de-32-caracteres";

async function carregarEnv(variaveis: Record<string, string>) {
  jest.resetModules();
  process.env = { ...ORIGINAL, ...BASE, ...variaveis };
  await import("@/env");
}

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("env: Serpro trial em Production da Vercel", () => {
  const LEITORES_ESCOLHIDOS = {
    LEITURA_CARTAO_MODO: "indisponivel",
    EXTRACAO_CONVENCAO_MODO: "indisponivel",
  };

  it("recusa SERPRO_AMBIENTE=trial com o modo serpro ligado", async () => {
    await expect(
      carregarEnv({
        VERCEL_ENV: "production",
        ...LEITORES_ESCOLHIDOS,
        OBRIGACOES_FISCAIS_MODO: "serpro",
        SERPRO_AMBIENTE: "trial",
        SERPRO_CNPJ_ESCRITORIO: "12345678000195",
      }),
    ).rejects.toThrow(/SERPRO_AMBIENTE=trial/);
  });

  it("aceita o trial enquanto o modo serpro está desligado", async () => {
    await expect(
      carregarEnv({
        VERCEL_ENV: "production",
        FICHA_LINK_SEGREDO: SEGREDO_DO_LINK,
        ...LEITORES_ESCOLHIDOS,
        SERPRO_AMBIENTE: "trial",
      }),
    ).resolves.toBeUndefined();
  });
});

describe("env: leitores falsos em Production da Vercel", () => {
  it("recusa LEITURA_CARTAO_MODO=falso, inclusive o padrão herdado", async () => {
    await expect(
      carregarEnv({ VERCEL_ENV: "production", EXTRACAO_CONVENCAO_MODO: "indisponivel" }),
    ).rejects.toThrow(/LEITURA_CARTAO_MODO=falso/);
  });

  it("recusa EXTRACAO_CONVENCAO_MODO=falso, inclusive o padrão herdado", async () => {
    await expect(
      carregarEnv({ VERCEL_ENV: "production", LEITURA_CARTAO_MODO: "indisponivel" }),
    ).rejects.toThrow(/EXTRACAO_CONVENCAO_MODO=falso/);
  });

  it("aceita os dois em indisponivel", async () => {
    await expect(
      carregarEnv({
        VERCEL_ENV: "production",
        FICHA_LINK_SEGREDO: SEGREDO_DO_LINK,
        LEITURA_CARTAO_MODO: "indisponivel",
        EXTRACAO_CONVENCAO_MODO: "indisponivel",
      }),
    ).resolves.toBeUndefined();
  });

  it("deixa o falso valer fora de Production (dev, CI e Preview)", async () => {
    await expect(carregarEnv({ VERCEL_ENV: "preview" })).resolves.toBeUndefined();
    await expect(carregarEnv({})).resolves.toBeUndefined();
  });
});

describe("env: procurador CPF do Serpro (AutenticaProcurador)", () => {
  const PROCURADOR_COMPLETO = {
    SERPRO_PROCURADOR_CPF: "12345678901",
    SERPRO_PROCURADOR_NOME: "Teste Procurador",
    SERPRO_CONTRATANTE_NOME: "EMPRESA TESTE LTDA",
    SERPRO_PROCURADOR_CERTIFICADO_P12_BASE64: "c12=",
    SERPRO_PROCURADOR_CERTIFICADO_SENHA: "senha",
  };
  const OMITIDAS = {
    SERPRO_PROCURADOR_CPF: undefined,
    SERPRO_PROCURADOR_NOME: undefined,
    SERPRO_CONTRATANTE_NOME: undefined,
    SERPRO_PROCURADOR_CERTIFICADO_P12_BASE64: undefined,
    SERPRO_PROCURADOR_CERTIFICADO_SENHA: undefined,
  };

  async function carregarEnvCom(variaveis: Record<string, string | undefined>) {
    jest.resetModules();
    const ambiente: typeof process.env = { ...ORIGINAL, ...BASE };
    for (const [chave, valor] of Object.entries(variaveis)) {
      if (valor === undefined) delete ambiente[chave];
      else ambiente[chave] = valor;
    }
    process.env = ambiente;
    return import("@/env");
  }

  it("aceita o CPF com máscara e normaliza para 11 dígitos", async () => {
    const modulo = await carregarEnvCom({
      ...OMITIDAS,
      ...PROCURADOR_COMPLETO,
      SERPRO_PROCURADOR_CPF: "123.456.789-01",
    });

    expect(modulo.SERPRO_PROCURADOR_CPF).toBe("12345678901");
  });

  it("recusa CPF inválido mesmo após normalizar", async () => {
    await expect(
      carregarEnvCom({
        ...OMITIDAS,
        ...PROCURADOR_COMPLETO,
        SERPRO_PROCURADOR_CPF: "123.456",
      }),
    ).rejects.toThrow(/SERPRO_PROCURADOR_CPF/);
  });

  it("recusa conjunto parcial das variáveis do procurador", async () => {
    await expect(
      carregarEnvCom({ ...OMITIDAS, SERPRO_PROCURADOR_CPF: "12345678901" }),
    ).rejects.toThrow(/juntas ou nenhuma/);
  });

  it("aceita o conjunto completo e o caminho sem procurador", async () => {
    await expect(carregarEnvCom({ ...OMITIDAS, ...PROCURADOR_COMPLETO })).resolves.toBeDefined();
    const semProcurador = await carregarEnvCom({ ...OMITIDAS });
    expect(semProcurador.SERPRO_PROCURADOR_CPF).toBeUndefined();
  });
});

describe("env: segredo do link do formulário em Production da Vercel", () => {
  const LEITORES = { LEITURA_CARTAO_MODO: "indisponivel", EXTRACAO_CONVENCAO_MODO: "indisponivel" };

  it("recusa o segredo de exemplo, inclusive o padrão herdado, já no boot", async () => {
    await expect(carregarEnv({ VERCEL_ENV: "production", ...LEITORES })).rejects.toThrow(
      /FICHA_LINK_SEGREDO/,
    );
    await expect(
      carregarEnv({
        VERCEL_ENV: "production",
        ...LEITORES,
        FICHA_LINK_SEGREDO: "segredo-link-falso",
      }),
    ).rejects.toThrow(/FICHA_LINK_SEGREDO/);
  });

  it("aceita um segredo próprio", async () => {
    await expect(
      carregarEnv({ VERCEL_ENV: "production", ...LEITORES, FICHA_LINK_SEGREDO: SEGREDO_DO_LINK }),
    ).resolves.toBeUndefined();
  });

  it("o exemplo continua valendo em dev, CI e Preview", async () => {
    await expect(carregarEnv({ VERCEL_ENV: "preview" })).resolves.toBeUndefined();
  });
});

describe("env: procurador CPF do Serpro (AutenticaProcurador)", () => {
  const PROCURADOR_COMPLETO = {
    SERPRO_PROCURADOR_CPF: "12345678901",
    SERPRO_PROCURADOR_NOME: "Teste Procurador",
    SERPRO_CONTRATANTE_NOME: "EMPRESA TESTE LTDA",
    SERPRO_PROCURADOR_CERTIFICADO_P12_BASE64: "c12=",
    SERPRO_PROCURADOR_CERTIFICADO_SENHA: "senha",
  };
  const OMITIDAS = {
    SERPRO_PROCURADOR_CPF: undefined,
    SERPRO_PROCURADOR_NOME: undefined,
    SERPRO_CONTRATANTE_NOME: undefined,
    SERPRO_PROCURADOR_CERTIFICADO_P12_BASE64: undefined,
    SERPRO_PROCURADOR_CERTIFICADO_SENHA: undefined,
  };

  async function carregarEnvCom(variaveis: Record<string, string | undefined>) {
    jest.resetModules();
    const ambiente: typeof process.env = { ...ORIGINAL, ...BASE };
    for (const [chave, valor] of Object.entries(variaveis)) {
      if (valor === undefined) delete ambiente[chave];
      else ambiente[chave] = valor;
    }
    process.env = ambiente;
    return import("@/env");
  }

  it("aceita o CPF com máscara e normaliza para 11 dígitos", async () => {
    const modulo = await carregarEnvCom({
      ...OMITIDAS,
      ...PROCURADOR_COMPLETO,
      SERPRO_PROCURADOR_CPF: "123.456.789-01",
    });

    expect(modulo.SERPRO_PROCURADOR_CPF).toBe("12345678901");
  });

  it("recusa CPF inválido mesmo após normalizar", async () => {
    await expect(
      carregarEnvCom({
        ...OMITIDAS,
        ...PROCURADOR_COMPLETO,
        SERPRO_PROCURADOR_CPF: "123.456",
      }),
    ).rejects.toThrow(/SERPRO_PROCURADOR_CPF/);
  });

  it("recusa conjunto parcial das variáveis do procurador", async () => {
    await expect(
      carregarEnvCom({ ...OMITIDAS, SERPRO_PROCURADOR_CPF: "12345678901" }),
    ).rejects.toThrow(/juntas ou nenhuma/);
  });

  it("aceita o conjunto completo e o caminho sem procurador", async () => {
    await expect(carregarEnvCom({ ...OMITIDAS, ...PROCURADOR_COMPLETO })).resolves.toBeDefined();
    const semProcurador = await carregarEnvCom({ ...OMITIDAS });
    expect(semProcurador.SERPRO_PROCURADOR_CPF).toBeUndefined();
  });
});
