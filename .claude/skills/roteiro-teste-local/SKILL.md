---
name: roteiro-teste-local
description: Executa no navegador o teste local (yarn dev) de um grupo de issues antes da PR e entrega em PDF, na pasta Downloads, o print de cada tela com o resultado, para o usuário confirmar ou pedir mudança. Só roda se houver UI no grupo. Uso — /roteiro-teste-local [base].
argument-hint: [base]
disable-model-invocation: true
---

Argumento: `$ARGUMENTS` = base do diff. Sem base: `gh pr view --json baseRefName` se já existe PR; senão `develop` (em branch empilhada, a branch do ticket anterior). Roda **depois do `/gate-qualidade` e antes do push e da PR**. Não edita código, não faz commit nem push.

## 1. O grupo e a UI

1. Issues do grupo: os `#n` das mensagens de `git log <base>..HEAD` (inclua o corpo) e do nome da branch; confirme a lista com o usuário se ficar ambígua.
2. UI no grupo? `git diff --name-only <base>...HEAD` com `*.tsx`, `*.css` ou arquivos de `src/app`/`presentation`. **Sem UI: diga "sem UI neste grupo, teste manual dispensado" e pare.**

## 2. Levantar os fatos

Chame o subagent `levantador-de-roteiro` (modo `local`) com a base e as issues. Ele só lê e devolve telas, papéis, campos com valor válido e inválido, gatilhos e SQLs, e critérios de aceitação. Use o retorno; não releia o que ele já trouxe.

## 3. Escrever o `capturar.js` (em `.claude/state/<branch com / trocado por ->/`)

O roteiro é **executado**: você faz cada ação no navegador e entrega o print de cada tela, para o usuário só confirmar ou pedir mudança. O `capturar.js` (Playwright, `require` de `node_modules/@playwright/test`) é a fonte única: executa os passos, grava os prints em `prints/` e gera o `roteiro.md`. Ele fica ao lado do ledger (ignorado pelo git): se já existe, edite os passos que mudaram.

Passos a cobrir, por critério de aceitação: caminho feliz, borda e **o que não pode acontecer** (papel sem acesso, valor inválido com a mensagem exata). Valor inválido só entra se o campo o deixar chegar (`maxLength`, `min`, `max`, `required`). Um passo **Responsivo** por tela: 320 px, sem rolagem horizontal e botões de 44 px.

Contexto do navegador com `permissions: ["clipboard-read", "clipboard-write"]`, senão todo "copiar" falha só no teste.

Cada passo tem: id, a ação em uma frase, o resultado esperado com o texto da tela, a verificação automática (`expect`) e o print. No `roteiro.md`, cada passo é:

```
### A1 · <título curto>
**Ação:** ... (quem fez)
**Esperado:** ...
**Obtido:** passou | falhou: <motivo> | não executado: <motivo>
![A1](prints/A1.jpg)
[ ] Confirmo    [ ] Modificar: ______________________
```

O documento abre com a tabela-resumo (id, ação, obtido) e fecha com como repetir à mão: URL, logins, comandos. Dado digitado e arquivo anexado aparecem com o valor concreto.

## 4. Executar

1. Use o `yarn dev` já aberto; sem servidor no ar, peça ao usuário para subir.
2. Banco: rode o `preparo.sql` (usuários que o `seed.sql` não tem) e a migration pendente (`npx supabase migration up --local --include-all`). `db reset` apaga os dados do usuário: só com ordem dele. Gatilho externo (tempo, job, webhook) você mesmo simula, por `docker exec` no banco local ou `curl`.
3. `node capturar.js`. Passo que falhou: confira se é o roteiro (seletor, texto velho) e corrija o script, ou se é o sistema, e então o registro fica "falhou" e vai para o relatório. Não edita código do produto, não faz commit nem push.
4. Líder de Setor criado pelo preparo ocupa a vaga única e derruba `yarn check:int-local` (`perfis_um_lider_ativo_por_setor`): ao terminar, avise ou desative.

Critério de fim: todo passo com um dos três "Obtido" e, sendo tela, com print.

## 5. PDF

`python -I .claude/scripts/gerar_pdf.py <roteiro.md> "C:\Users\csbet\Downloads\Roteiro_Teste_Local_<branch-sem-barra>_Rigoni_Contabil.pdf" --titulo "Roteiro de teste manual" --subtitulo "<branch> • issues #a, #b" --status "TESTE LOCAL ANTES DA PR" --tipo "teste manual local" --rotulo "Teste manual"`. Confira com `Read` alguns prints (um por tela) antes de entregar: print sem a coisa que o passo descreve não vale.

Reporte: caminho do PDF, quantos passaram, o que falhou ou não rodou, e o que ficou no banco. A decisão de cada tela é do usuário.
