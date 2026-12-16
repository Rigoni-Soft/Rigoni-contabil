import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

const sel = (v, message) => ({ selector: `ExpressionStatement > Literal[value='${v}']`, message });
const CLIENT = sel(
  "use client",
  "'use client' só em *.container.tsx, providers/, ui/ (shadcn) e error.tsx",
);
const SERVER = sel("use server", "'use server' só em *.actions.ts");
const CACHE = sel("use cache", "'use cache' só em *.server.ts");
const HOOK_CALL = {
  selector: "CallExpression[callee.name=/^use[A-Z]/]",
  message: "View burra: sem hooks.",
};
const HOOK_IMPORT = {
  selector: "ImportDeclaration[source.value='react'] ImportSpecifier[imported.name=/^use[A-Z]/]",
  message: "View burra: sem hooks.",
};
const HOST_ELEMENT = {
  selector: "JSXOpeningElement[name.type='JSXIdentifier'][name.name=/^[a-z]/]",
  message:
    "Elemento HTML cru só em atoms/ e ui/: componha um átomo (Caixa, Texto, ...). Exceção rara: eslint-disable com o motivo.",
};
const SLICE_DE_LINHAS_NOVAS = {
  selector: "CallExpression[callee.property.name='slice'][arguments.0.name=/^antes/]",
  message: "Separe as linhas novas por id: select sem ordem fixa quebra no CI (docs/testes.md).",
};
const ASSERCAO_COM_E = {
  selector:
    "CallExpression[callee.property.name='toBeDefined'][callee.object.callee.name='expect'][callee.object.arguments.0.type='LogicalExpression']",
  message:
    "expect(a && b).toBeDefined() passa com false: afirme o valor com toEqual ou toBe (docs/testes.md §6).",
};
const SMOKE_EM_DESCRIBE = {
  selector:
    "CallExpression:matches([callee.property.name='describe'], [callee.object.property.name='describe']) > ObjectExpression > Property[key.name='tag'] Literal[value='@smoke']",
  message: "@smoke é amostra por área: marque um teste, não o describe (docs/testes.md §5).",
};
const CHAVE_LITERAL = {
  selector: "Property[key.name='queryKey'] > ArrayExpression",
  message: "queryKey vem da fábrica de chaves em *.queries.ts (docs/arquitetura.md, seção 4).",
};
const LEITURA_DESABILITADA = {
  selector:
    "JSXOpeningElement:has(> JSXAttribute[name.name='readOnly']):has(> JSXAttribute[name.name='disabled'])",
  message:
    "Campo só de leitura não leva disabled (fica esmaecido e fora do Tab): use readOnly com visualizacao.",
};
const restringe = (...s) => ({ "no-restricted-syntax": ["error", ...s] });
const rule = (...s) => restringe(...s, CHAVE_LITERAL);

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
    ".claude/**",
    ".agents/**",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "import/first": "error",
      "import/no-duplicates": "error",
    },
  },
  { files: ["src/**/*.{ts,tsx}"], rules: rule(CLIENT, SERVER, CACHE) },
  { files: ["src/**/*.queries.ts"], rules: restringe(CLIENT, SERVER, CACHE) },
  {
    files: [
      "**/*.container.tsx",
      "src/presentation/providers/**",
      "src/presentation/components/ui/**",
      "src/app/**/error.tsx",
      "src/app/**/global-error.tsx",
    ],
    rules: rule(SERVER, CACHE),
  },
  { files: ["**/*.actions.ts"], rules: rule(CLIENT, CACHE) },
  { files: ["**/*.server.ts"], rules: rule(CLIENT, SERVER) },
  {
    files: ["src/presentation/components/{atoms,molecules,organisms,templates,pages}/**/*.tsx"],
    // spec.tsx testa a View com um wrapper (ex.: useForm) por fora dela; não é a própria View com hook.
    ignores: ["**/*.spec.tsx"],
    rules: rule(CLIENT, SERVER, CACHE, HOOK_CALL, HOOK_IMPORT),
  },
  {
    // Pirâmide: só atoms/ e ui/ têm elemento HTML cru; os níveis acima compõem o de baixo.
    files: ["src/presentation/components/{molecules,organisms,templates,pages}/**/*.tsx"],
    ignores: ["**/*.spec.tsx"],
    rules: rule(CLIENT, SERVER, CACHE, HOOK_CALL, HOOK_IMPORT, HOST_ELEMENT, LEITURA_DESABILITADA),
  },
  {
    // Dívida anterior à regra: só encolhe.
    files: [
      "src/presentation/components/molecules/campo-responsavel.component.tsx",
      "src/presentation/components/molecules/linha-do-cartao-de-ponto.component.tsx",
      "src/presentation/components/organisms/cabecalho-do-cadastro.component.tsx",
      "src/presentation/components/organisms/dados-do-cliente-form.component.tsx",
      "src/presentation/components/organisms/das-do-cadastro.component.tsx",
      "src/presentation/components/organisms/passo-transferencia.component.tsx",
    ],
    rules: rule(CLIENT, SERVER, CACHE, HOOK_CALL, HOOK_IMPORT, HOST_ELEMENT),
  },
  {
    // Container e page do Next só montam Views: markup vive em atoms/ e ui/.
    files: ["**/*.container.tsx", "src/app/**/page.tsx"],
    ignores: ["**/*.spec.tsx"],
    rules: rule(SERVER, CACHE, HOST_ELEMENT),
  },
  {
    files: ["src/**/*.test.ts"],
    rules: rule(CLIENT, SERVER, CACHE, SLICE_DE_LINHAS_NOVAS, ASSERCAO_COM_E),
  },
  { files: ["src/**/*.spec.{ts,tsx}"], rules: rule(CLIENT, SERVER, CACHE, ASSERCAO_COM_E) },
  { files: ["e2e/**/*.ts"], rules: rule(SMOKE_EM_DESCRIBE) },
  {
    // Variável de ambiente só entra por src/env.ts (servidor) e src/env.client.ts (público), que a
    // validam com Zod. process.env espalhado pelo código fura a validação e os defaults.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/env.ts", "src/env.client.ts", "**/*.{spec,test}.{ts,tsx}"],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Leia a variável por @/env (ou @/env.client), que a valida com Zod.",
        },
      ],
    },
  },
  {
    // A chave service_role ignora a RLS: só a fábrica do cliente admin a lê (arquitetura.md, seção 3.10).
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/env.ts", "src/main/supabase-admin.factory.ts", "**/*.{spec,test}.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/env",
              importNames: ["SUPABASE_SERVICE_ROLE_KEY"],
              message: "service_role só pela supabase-admin.factory (docs/arquitetura.md, 3.10).",
            },
          ],
        },
      ],
    },
  },
  {
    // Object Calisthenics 1 (arquitetura.md, seção 2): um nível de indentação por método em domain e
    // application. `max-depth: 1` reprova `if` dentro de `for`/`if`; extraia o corpo para um método.
    files: ["src/modules/*/{domain,application}/**/*.ts"],
    ignores: ["**/*.{spec,test}.ts"],
    rules: { "max-depth": ["error", 1] },
  },
  {
    // Dívida anterior à regra: só encolhe. Arquivo novo não entra aqui; ao corrigir um, tire-o da lista.
    files: [
      "src/modules/atendimento/application/jobs/alertas-da-rodada.ts",
      "src/modules/atendimento/application/jobs/atribuir-guias-parcelamento.ts",
      "src/modules/atendimento/application/use-cases/entregar-das-na-ura.use-case.ts",
      "src/modules/atendimento/application/use-cases/entregar-parcelamento-na-ura.use-case.ts",
      "src/modules/atendimento/application/use-cases/preparar-anexo-para-envio.use-case.ts",
      "src/modules/atendimento/application/use-cases/receber-midia.use-case.ts",
      "src/modules/atendimento/domain/services/expediente.service.ts",
      "src/modules/clientes/application/mappers/comparativos-sn.mapper.ts",
      "src/modules/clientes/application/mappers/resumo-setor-sn.mapper.ts",
      "src/modules/clientes/application/use-cases/editar-cadastro-rh-cliente.use-case.ts",
      "src/modules/clientes/application/use-cases/remover-guia-parcela-pgfn.use-case.ts",
      "src/modules/clientes/application/use-cases/salvar-parcelamentos-cliente.use-case.ts",
      "src/modules/clientes/application/use-cases/trocar-guia-parcela-pgfn.use-case.ts",
      "src/modules/rh/application/use-cases/gerir-quadro-de-funcionarios.use-case.ts",
      "src/modules/rh/application/use-cases/gerir-servico-acompanhamento.use-case.ts",
      "src/modules/rh/application/use-cases/ler-atestado-de-ponto.use-case.ts",
      "src/modules/rh/application/use-cases/ler-cartao-de-ponto.use-case.ts",
      "src/modules/rh/application/use-cases/obter-acompanhamento-funcionarios.use-case.ts",
      "src/modules/rh/domain/services/leitura-do-cartao.service.ts",
      "src/modules/rh/domain/services/regras-de-calculo.service.ts",
      "src/modules/rh/domain/services/totalizacao.service.ts",
      "src/modules/rh/domain/services/validar-regras-da-convencao.service.ts",
      "src/modules/usuarios/application/use-cases/alterar-papel-usuario.use-case.ts",
      "src/modules/usuarios/application/use-cases/trocar-senha.use-case.ts",
    ],
    rules: { "max-depth": "off" },
  },
  prettier,
  {
    // Depois do `prettier`, que desliga o max-len: ele não reflowa comentário, só este limite pega
    // (aviso: 19 comentários antigos passam de 120; vira erro depois de reformatá-los).
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "max-len": [
        "warn",
        { code: 100000, comments: 120, ignoreUrls: true, ignorePattern: "eslint-disable" },
      ],
    },
  },
]);
