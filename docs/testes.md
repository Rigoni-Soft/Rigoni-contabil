# Estratégia de Testes

Fonte única das regras de teste do projeto. O `arquitetura.md` define camadas, portas e nomes e **remete a este documento** sem repetir regras de teste; este documento remete de volta às seções de arquitetura de que depende, também sem repeti-las.

**Depende de** (definido em `arquitetura.md`):

- as **portas OUT** da `application` são os pontos de substituição nos testes, e a `application` nunca importa `infra` (seções 3.4 e 3.6);
- Server Actions são a única borda do cliente, e o handler de webhook é o único endpoint HTTP (seção 3.13);
- nomes dos arquivos de teste: `*.spec.ts(x)`, `*.test.ts` e `e2e/*.e2e.ts` (seção 0.2);
- arquivos de teste ficam fora da análise de dependências (Anexo A).

## 1. TDD e definição de pronto

### 1.1 TDD é obrigatório em toda feature

Nenhuma linha de implementação de produção é escrita sem um teste anterior que falhe primeiro (Red → Green → Refactor). Vale para toda unidade de trabalho: caso de uso, entidade, value object, Builder, view, hook/ViewModel, presenter e repositório.

- O ciclo TDD é a prática dentro da fase de implementação do ciclo de desenvolvimento assistido por IA, não uma etapa separada.
- As fases de planejamento e de geração de tarefas produzem as tarefas de teste **antes** das tarefas de implementação correspondentes.
- Tarefa ou PR que entrega implementação sem teste commitado antes (ou junto, na mesma unidade lógica) viola esta regra. Teste escrito depois só para "bater cobertura" não é TDD.

### 1.2 Definição de pronto

Uma tarefa só termina quando:

1. o teste unitário existe e passa, para toda peça com lógica (seção 3);
2. existe teste de integração para **cada fronteira entre camadas que a tarefa criou ou alterou** (seção 4.2);
3. o cenário principal da mudança tem um `*.e2e.ts` **no mesmo diff** (seção 4.3);
4. cobertura e qualidade cumprem a seção 6.

## 2. Pirâmide de testes

```
        /\
       /E2E\          <- Playwright CLI: do diff e regressão completa
      /------\
     /Integr. \       <- Jest (+ Supertest nos webhooks): fronteiras entre camadas
    /----------\
   / Unit/Compo \     <- Jest + RTL: prioridade, maior volume, base da pirâmide
  /--------------\
```

O unitário é o nível priorizado: toda classe, função e método com lógica tem teste (getters triviais não). Integração e E2E cobrem o que o unitário não alcança por definição:

- **Unitário** prova que cada lado se comporta corretamente **isolado**.
- **Integração** prova que os dois lados **se encaixam** quando conectados de verdade.
- **E2E** prova o comportamento observável pelo usuário.

## 3. O que testar, onde e com quê

| Peça ou fronteira | Nível | Ferramenta | Substituições | O que garante |
|---|---|---|---|---|
| `shared`, `domain` (entidades, value objects, Builders, domain services) | Unitário | Jest | nenhuma | Regras e invariantes. Builder e value object rejeitam estado inválido em `build()` / `criar()` e acumulam os erros |
| `application` (casos de uso, mappers de saída) | Unitário | Jest | portas OUT falsas em memória | Orquestração, autorização e DTO de saída |
| Presenter | Unitário | Jest | nenhuma | Formatação e mapeamento (função pura) |
| Views (atoms, molecules, organisms, templates, pages) | Unitário | Jest + RTL | nenhuma (recebem props) | O que é renderizado e como reage a evento. O `ui/` do shadcn **não** é testado |
| ViewModel (hook, store Zustand, schema Zod, queries) | Unitário | Jest + RTL (`renderHook`) | Server Action substituída no limite do módulo `*.actions.ts` | Composição de React Query, Zustand e RHF |
| Container (`*.container.tsx`) | Unitário | Jest + RTL | hook do ViewModel substituído (`jest.mock`) | A View recebe os dados do hook e a ação do usuário chama o hook |
| `presentation` ↔ `application` (Server Action → caso de uso real) | Integração | Jest | o `main` é substituído por uma composição com portas OUT falsas | Input DTO válido e inválido, sessão exigida e `ActionResult` devolvido |
| `application` ↔ `infra` (caso de uso + repositório real) | Integração | Jest | nenhuma; Supabase local | O caso de uso funciona contra a implementação real da porta |
| `infra` ↔ Supabase (repositórios, gateways, mappers Row ↔ entidade, RPC, Realtime, **políticas RLS**) | Integração | Jest (ou Jest + Supertest, o que servir melhor pro caso) | Teste de integração real contra Supabase local, executado dentro da própria suíte — nunca execução manual da ferramenta (ex.: rodar o Supabase CLI à parte). Se for genuinamente impossível rodar, pula o teste e registra uma observação explicando o motivo | SQL, Storage, Auth e Realtime. **Substitui o unitário** desse código |
| Handler de webhook ↔ caso de uso | Integração | Jest + Supertest | provedor externo simulado | Assinatura inválida, idempotência e status HTTP |
| Fluxos afetados pelo diff | E2E do diff | Playwright CLI | nenhuma | A mudança funciona de ponta a ponta |
| Aplicação inteira | E2E completo | Playwright CLI | nenhuma | A mudança não quebrou o que já funcionava |

> **Dado que só o sistema grava (#108):** teste de integração que precisa de um DAS `enviado` o
> marca com um cliente `service_role` (como o job faz), nunca como Admin ou Funcionário: o gatilho
> `proteger_das_enviado_do_sistema` barra qualquer sessão de usuário. Os testes do gatilho cobrem as
> duas vias (RPC de edição e DML direto pela Data API).

## 4. Regras por nível

### 4.1 Unitário e componente (`*.spec.ts`, `*.spec.tsx`)

- **Isolamento:** nunca se testa contra o Supabase real, nem client nem server. O ponto de substituição são as portas OUT (`arquitetura.md`, seção 3.6).
- **RTL:** testa comportamento observável pelo usuário (o que é renderizado, o que reage a evento), não detalhe interno do componente.
- **Container:** é um arquivo de poucas linhas que chama o hook do ViewModel e entrega o resultado à View. Todo Container tem **um teste RTL curto**, com o hook substituído por `jest.mock`, que verifica duas coisas: a View recebe os dados que o hook devolve, e uma ação do usuário chama a função do hook. A lógica em si já é testada no hook e na View; este teste só prova que os dois estão ligados. Vale para todo Container, sem exceção. `yarn check:specs` (CI) reprova Container, molecule, organism ou page novo sem `*.spec.tsx` ao lado; os que já existiam sem spec ficam em `scripts/specs-sem-teste.baseline.txt`, que só encolhe. O mesmo check reprova spec de Container que importa `use-*.hook` e não substitui com `jest.mock` nenhum dos que ele importa (dívida em `scripts/specs-sem-mock-do-hook.baseline.txt`, que também só encolhe).

### 4.2 Integração (`*.test.ts`)

- **Critério:** existe sempre que duas camadas se comunicam por uma fronteira real do sistema, e não apenas por um mock.
- **"Sempre":** toda nova fronteira (novo repositório, gateway, mapper, Server Action, webhook) precisa do teste de integração antes de ser considerada completa. Não é opcional mesmo com boa cobertura unitária, porque unitário e integração respondem perguntas diferentes.
- **`infra`:** com frequência não é testável unitariamente, porque existe para encapsular a dependência externa. Não se força um teste unitário mockando o próprio Supabase; o teste de integração é o substituto legítimo, não um extra.
- **Supertest** é uma ferramenta, não um nível: o teste de webhook que o usa é um teste de integração como os demais e usa o sufixo `*.test.ts`. Só entra onde há HTTP real (o handler de webhook).
- **Ambiente:** Supabase local (seção 5); o próprio teste monta o estado inicial de que precisa.
- **Comportamento por tipo de Ficha:** regra ou correção condicionada ao tipo da Ficha (trigger, RPC, conclusão) é testada com `it.each` sobre todos os tipos que aceitam aquela categoria de documento ou aquele passo. Teste de um tipo só deixa o tipo vizinho com o mesmo defeito.
- **Execução serial:** as suítes de integração dividem o mesmo banco e as mesmas regras globais por Setor (a espera), então `yarn test:int` roda uma de cada vez (`--runInBand`), como o E2E.
- **Dados de teste:** nunca um `DELETE` amplo (nem em `globalSetup`). Cada suíte que usa CNPJ fixo declara a lista e a limpa antes e depois com `removerClientesDeTeste` (`test-support/`), que apaga só esses CNPJs e os eventos de auditoria deles, e só no Supabase local; os CNPJs listados nas suítes são reservados para teste. Clientes e usuários de outra origem (seed, teste manual) ficam intactos, e a suíte roda repetidas vezes sem `db reset`. O seed já tem Líder em `contabil`, `simples_nacional` e `rh`, e o banco aceita um Líder ativo por Setor: teste que cria Líder usa outro Setor (ex.: `tributario`). Exceção: `matriz-de-pessoas.repository.test.ts` rebaixa o Líder já existente no ADM e no Financeiro e desativa os demais usuários do ADM, porque a matriz depende de quem lidera e do último usuário ativo do ADM; restaura ao final, e uma rodada interrompida pede `npx supabase db reset`.

### 4.3 E2E (`*.e2e.ts`, Playwright CLI)

Há **duas execuções**, com objetivos diferentes:

1. **E2E do diff:** cobre só o que a mudança alterou. Roda `playwright test --only-changed=<branch-base>` (por exemplo, `develop`), que executa os arquivos `*.e2e.ts` adicionados ou alterados no diff. Roda no ambiente Dev (seção 5).
2. **E2E completo (regressão):** roda toda a suíte `e2e/**/*.e2e.ts` no ambiente de homolog, para provar que o diff não quebrou nada que já funcionava. Bloqueia a promoção para `main`. Se a suíte ficar lenta, divida com `--shard`.

**O que faz o E2E do diff funcionar.** O `--only-changed` seleciona **arquivos de teste alterados**, não código-fonte alterado. Por isso toda mudança de comportamento visível ao usuário cria ou atualiza o `*.e2e.ts` correspondente **no mesmo diff** (definição de pronto, seção 1.2). Uma mudança sem E2E no diff não executa nada no passo 1 e só é pega pela regressão completa.

Todo `*.e2e.ts` entra na suíte da regressão completa e ali permanece.

**Seletor de título e de texto nos e2e.** `getByRole("heading", { name: "Atividade" })` e `getByText("Principal")` casam por substring, sem diferenciar maiúsculas: com "Atividade principal" na mesma tela o Playwright acusa mais de um elemento (strict mode). Quando o texto é prefixo ou parte de outro título ou rótulo da tela, use `exact: true` (ou uma regex ancorada). Sem esse risco, o nome simples basta; o ESLint não sabe distinguir os dois casos, então não há regra.

**E2E no diff.** `yarn check:e2e-diff <base>` falha quando um commit `feat` ou `fix` muda tela (`.tsx` de `src`, fora de spec) e o diff não traz nenhum `*.e2e.ts`, ou quando um commit `feat` ou `fix` cria `page.tsx` ou organismo novo e o diff não traz nenhum `*.e2e.ts` novo; `refactor`, `style` e `test` ficam de fora. Roda no `ci.yml` (PR) e no `ci:local`.

**Grants em migration.** `yarn check:grants <base>` falha quando uma migration do diff cria função (`CREATE FUNCTION`, fora as de trigger) sem `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon` no mesmo arquivo (`arquitetura.md`, seção 3.14). Roda no `ci.yml` (PR) e no `ci:local`.

**Tipo nos specs.** O spec de um organismo importa o tipo da molécula que o define, não do organismo: o organismo não reexporta tipo só para o teste.

**Supabase local.** `yarn check:int-local` e `yarn check:e2e-local` sondam o Supabase antes da rodada e saem com a causa quando ele não responde no host (container no ar sem porta publicada: `npx supabase stop` e `npx supabase start`), em vez de estourar o timeout de hook em dezenas de suítes.

**Login nos e2e.** Depois de `login()`, espere `await expect(page).toHaveURL(...)` antes do próximo `goto`: sem isso a sessão ainda não gravou o cookie e a navegação cai em `/login`. Evite deslogar e logar outro papel no mesmo teste (a segunda hidratação do formulário é frágil); um papel por teste, com o estado de partida semeado pelo banco.

## 5. Ambientes e gitflow

Branches: `main`, `homolog`, `develop` e `feature/*`.

| Ambiente | Onde | Banco | O que roda |
|---|---|---|---|
| **Dev** | Máquina do dev e CI da branch de feature | Supabase local (`supabase start`), com as migrations e o seed do repositório | unitário, integração, E2E do diff |
| **Homolog** | Cópia do ambiente de `main` | Projeto Supabase de homologação, com dados sintéticos | E2E completo |

Fluxo (implementado em `.github/workflows/ci.yml`):

- **PR de `feature/*` para `develop`:** unitário, integração completa e E2E rápido (os `*.e2e.ts` do diff mais todo `@smoke`), todos verdes para o merge. O `@smoke` é uma amostra por área (login, leitura, escrita, Atendimento, URA, RH, Parcelamento; `yarn test:e2e --grep @smoke --list` lista os testes), não uma lista de testes importantes: o resto roda no completo e, no rápido, quando o arquivo está no diff. Teste novo só ganha `@smoke` se a área ainda não tem amostra. O job de E2E roda em `ubuntu-24.04` (o `ubuntu-latest` passou ao 26.04, fora do suporte do Playwright), com o browser em cache e nova tentativa nas libs do sistema.
- **Merge na `develop`, PR e merge na `homolog`:** E2E completo, dividido em 3 shards em paralelo (`--shard`), cada um com o seu Supabase local. Na `homolog`, o `e2e-preview.yml` roda a suíte completa também contra o preview da Vercel. Só o que passa segue para `main`.
- **PR e merge na `main`:** sem E2E; o código já passou no completo da `homolog`.

A integração (`test:int`, menos de 1 min) roda em toda execução; o que pesa é o E2E (serial, `next dev`), por isso só ele muda de tamanho.

**Banco de homologação.** Precisa espelhar o funcionamento real do sistema sem expor dado crítico:

1. **Projeto Supabase separado**, com URL e chaves próprias. Nenhuma chave de homologação vale em produção, nem o contrário.
2. **Mesmo schema de `main`:** as mesmas migrations, aplicadas pelo pipeline, nunca alteração manual.
3. **Dados sintéticos**, gerados por um seed versionado no repositório. Nenhum dado de produção é copiado para homologação.
4. **Usuários de teste por papel e por filial**, cobrindo a matriz de RBAC, para que o E2E exercite autorização e RLS de verdade.
5. **Serviços externos** (pagamento, e-mail, provedor de embeddings) em modo sandbox do provedor ou simulados na porta OUT: mesmo comportamento, sem efeito real.
6. **Estado previsível:** o E2E completo começa do seed, com o banco de homologação restaurado antes da execução, e cada teste cria os dados de que precisa, sem depender de ordem.
7. **Paridade:** o Supabase local usa as mesmas migrations e o mesmo seed, então dev, CI e homologação se comportam do mesmo jeito.

## 6. Cobertura e qualidade

Regras de cobertura do projeto.

- **Mínimo:** 90% de statement, line e function; 85% de branch.
- **Proibido:** teste que não afirma comportamento real (por exemplo, só instancia um componente sem asserção significativa) e teste redundante que cobre a mesma branch de outro sem motivo.
- **Número não basta:** a revisão de PR verifica se o teste exercita a regra de negócio ou o caminho de erro relevante, e não apenas se passa e soma percentual.

## 7. Configuração

### 7.1 Sufixos

| Nível | Sufixo | Runner | Onde fica |
|---|---|---|---|
| Unitário e componente | `*.spec.ts`, `*.spec.tsx` | Jest, projeto `unit` | ao lado do arquivo testado |
| Integração | `*.test.ts` | Jest, projeto `integration` | ao lado do arquivo testado |
| E2E | `*.e2e.ts` | Playwright | em `e2e/` |

Por que assim:

- Cada nível tem um sufixo próprio, então cada runner encontra só os seus arquivos, sem lista de exceções para manter.
- `*.e2e.ts` não é casado pelo padrão padrão do Playwright (`test|spec`); ele só o encontra porque o `testMatch` declara isso. Assim o Jest e o Playwright não se enxergam por acidente.
- Supertest não tem sufixo próprio (ver seção 4.2).

### 7.2 Jest e Playwright

Verificado: o casamento de arquivos do Jest e do Playwright, e o `--only-changed` em um repositório git de teste. Não verificado: a combinação com `next/jest` e a execução real contra Supabase e homologação.

```js
// jest.config.mjs
const ignorar = ["/node_modules/", "/e2e/"];   // e2e/ é do Playwright

export default {
  projects: [
    {
      displayName: "unit",                        // unitário e componente
      testMatch: ["**/*.spec.{ts,tsx}"],
      testPathIgnorePatterns: ignorar,
    },
    {
      displayName: "integration",                 // integração (inclui os de webhook com Supertest)
      testMatch: ["**/*.test.ts"],
      testPathIgnorePatterns: ignorar,
    },
  ],
};
```

```ts
// playwright.config.ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",   // o padrão do Playwright (test|spec) não pega *.e2e.ts
});
```

```json
"test": "jest --selectProjects unit",
"test:int": "jest --selectProjects integration",
"test:e2e": "playwright test",
"test:e2e:diff": "playwright test --only-changed=develop"
```

Para rodar um arquivo só, passe o caminho com `--runTestsByPath` e ponha `--selectProjects` depois: `jest --runTestsByPath <caminho> --selectProjects unit` (no de integração, junto de `--runInBand`). Com `--selectProjects unit <caminho>` o Jest toma o caminho por nome de projeto e roda outras suítes. `--testPathPatterns <trecho>` também filtra. O ambiente jsdom do projeto `unit` não tem `TextEncoder`: monte bytes com `Buffer.from(...)`.

`test:e2e:diff` precisa do histórico do branch base disponível no CI (clone completo, não raso).

`test:int` persiste registros reais no Supabase local (sem limpeza — não é o
papel do teste de integração fazer isso). Rodar `test:e2e` logo em seguida
sobre o mesmo banco arrisca colisão de estado quando o E2E faz asserção por
texto exato que também aparece no seed (ex.: `acao: "usuario.criar"`
inserido por um teste de integração de auditoria colidindo com o mesmo texto
no seed, fazendo `getByText` bater 2 elementos). No CI, integração e E2E rodam em jobs separados, cada um com o seu Supabase recém-subido (seed limpo); no E2E rápido há um `supabase db reset` entre os dois passos. Localmente, rodar `supabase db reset` entre as duas suítes evita isso.

- Migration que relaxa ou troca um gatilho ou uma política leva, na mesma PR, o teste de integração **negativo**: o que continua barrado fora do caminho liberado (ex.: a escrita direta de contatos fora do SN segue negada depois da função do RH).
- Semente de teste de integração por `admin`: inserir `cliente_contatos` com `dono_setor` já cria a linha em `cliente_contato_setores` por gatilho (inserir de novo dá `23505`). O gatilho `BEFORE` de `destinos_de_envio` confere o canal contra os dados do contato e levanta `23514` antes da RLS: para provar a RLS (`42501`), a linha de teste precisa ser válida (canal que o contato tem).
- `select` em teste de integração sem `ORDER BY` não tem ordem: separe as linhas novas das antigas por `id` (guarde o conjunto de ids de antes e filtre), nunca por `slice(antes)` sobre a contagem. A ordem física muda com `UPDATE` e com a ordem das suítes, e o teste passa isolado e falha na suíte inteira do CI.
- O banco local acumula Clientes de e2e e de rodadas anteriores; a carteira do RH aborta acima de 100 páginas e o teste que simula `max_rows` em 1 passa a falhar. O CI nasce limpo; localmente, `npx supabase db reset` e rode o preparo do roteiro de novo.
