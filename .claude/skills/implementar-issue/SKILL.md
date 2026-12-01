---
name: implementar-issue
description: Estação 3 da esteira de desenvolvimento — cria a branch do ticket (empilhada sobre outro ticket/branch, ou sobre a develop), implementa com TDD e deixa commitado, sem push. Aceita uma issue ou uma lista delas (`[386,387,388]`), caso em que tudo vai numa única branch e vira uma única PR. Uso — /implementar-issue <issue | [a,b,c]> [base], onde base é um nº de issue ou nome de branch; sem base, parte da develop.
argument-hint: <issue | [a,b,c]> [issue-ou-branch-base]
disable-model-invocation: true
---

Argumentos: `$ARGUMENTS` → 1º token = issue alvo (`#123` ou `123`) **ou uma lista** de issues; 2º (opcional) = base (nº de issue ou nome de branch). Sem issue, pergunte e pare.

**Lista de issues** = um só token, sem espaço: `[386,387,388]`, `386,387,388` ou `#386,#387,#388`. Espaço separa a base, então `386 387` continua sendo a issue 386 sobre a base 387. Com lista, vale o **modo lote** (seção "Modo lote" abaixo): **uma única branch** para todas as issues, que depois vira **uma única PR**; sem pilha de branches.

## 1. Resolver a base

- Issue alvo fechada ou com rótulo `wayfinder:*` (mapa de decisão, sem critérios de aceite próprios) → pergunte antes de criar a branch: o trabalho costuma estar numa issue irmã (a "Resolução" do mapa vira ticket, como a #265 virou a #286). `#A, #B` sem base clara também pede confirmação do que cada número é.
- Sem base → `develop`.
- Base é nome de branch existente (`git rev-parse --verify <base>`) → essa branch.
- Base é nº de issue → a branch dela: `git branch --list "*<n>*"` e `gh pr list --search "<n>" --state all --json headRefName,number`; se houver mais de uma candidata ou nenhuma, pergunte. Nunca chute.

## Modo lote (lista de issues)

Vale quando o 1º token é uma lista. As demais seções se aplicam a cada issue; o que muda:

1. **Validar a lista antes de qualquer branch.** `gh issue view <n> --json title,state,labels,body` para cada uma: fechada ou `wayfinder:*` → pergunte (mesma regra da seção 1). Procure trabalho já feito em cada uma (`git log --all --oneline --grep "#<n>"` e a trilha): issue já implementada sai do lote (avise); todas já feitas → pare e sugira `/gate-qualidade`.
2. **Ordem de implementação.** Respeite os bloqueios declarados nas issues ("bloqueado por #x", ticket **par** backend/frontend: backend antes do frontend). Sem dependência, a ordem da lista. Bloqueio por issue **fora** da lista que ainda não esteja na base → avise e pergunte antes de seguir (não puxe a issue sozinho). Ciclo → pare e mostre.
3. **Uma branch só.** `feature/<slug>` (ou `fix/` se todas forem bug) com o slug do **tema comum**: o título da spec pai citada nas issues (`## Parent`), senão o da primeira issue da ordem; ≤ 6 palavras, kebab-case, sem acento. Parte da base da seção 1 (sem base → `develop`) com `git switch -c <nome> <base>`. Não crie uma branch por issue nem empilhe: a PR é uma só.
4. **Implementar uma issue por vez**, na ordem, chamando a Skill `implement` para cada uma. **Todo commit termina com `Refs #<issue>` da issue a que pertence**; um commit nunca mistura issues (arquivo que serve a duas vai no commit da primeira, e a segunda o reaproveita). É o `Refs` que o `/publicar-pr` usa para listar as issues da PR (`Closes #<n>` de cada uma).
5. **Fechar cada issue antes da próxima:** `yarn tsc --noEmit` e `yarn test --testPathPatterns <módulo tocado>` verdes e o diff dela commitado; falha que não se resolve → pare naquela issue, reporte o que ficou feito (commits por issue) e não siga adiante com a base quebrada.
6. **Ao fim do lote** rode a seção 4 **uma vez** sobre o diff inteiro da branch (inclusive `yarn check:int-local` quando houver migration ou teste de integração).
7. **Relatório:** a branch, a base, as issues na ordem com os commits de cada uma, o que ficou de fora e por quê, e o próximo passo `/gate-qualidade [base]` **uma vez** sobre a branch toda, depois `/publicar-pr` (PR única). Nunca `git push` nem PR sem ordem explícita.

## 2. Preparar a branch

(No modo lote, os itens 1 e 2 abaixo valem como estão; o 3 é substituído pela regra de "Uma branch só" acima.)

1. `git status --porcelain`: alteração em arquivo **rastreado** que o ticket vai tocar → pare e avise. Alteração solta do usuário em arquivo fora do diff do ticket (rascunhos de `CONTEXT.md`/`PRODUCT.md`, ADRs novos) e untracked como `supabase/snippets/` podem ficar: avise no relatório e nunca os adicione ao commit. `M` com `git diff` vazio é só fim de linha (CRLF x LF): `git add <arquivo>` normaliza e o status limpa.
2. Sem base explícita, `git fetch origin develop` e parta de `origin/develop` se a local estiver atrás (`git merge --ff-only`); nunca force.
3. `gh issue view <issue> --json title,labels` e monte `feature/<slug-do-título>` (kebab-case, sem acento, ≤ 6 palavras; `fix/` se for bug). Branch já existe → pare e pergunte.
   Antes disso, procure trabalho já feito na issue: `git log --all --oneline --grep "#<n>"` e a linha dela em `docs/trilha-implementacao.md`. Achou commits ou a trilha marcada como feita → pare, mostre a branch e sugira `/gate-qualidade` em vez de reimplementar.
4. `git switch -c <nome> <base>`.

## 3. Implementar

Antes de codar, confira cada critério de aceite da issue: a fonte que ele cita (planilha, PDF, tabela) existe em `docs/` ou no repositório, e todo percentual ou valor dele passa nos validadores do kernel (`src/shared/kernel`). Fonte ausente ou valor recusado por regra escrita → pergunte ao usuário antes de implementar; quem decide é a convenção ou a legislação, não o agente.

Critério que depende de um leitor externo (OCR, visão, extração de PDF) com amostras reais citadas na issue (ex.: "os 19 cartões de exemplo"): **antes de construir**, rode o leitor em 2 ou 3 amostras (script solto no scratchpad, sem commit) e reporte o que ele leu. Se o desenho (leitor, ordem de uma cascata, custo esperado) não se sustenta nas amostras, pare e volte ao usuário antes de implementar; foi o que faltou na #222, em que a cascata OCR→API foi construída inteira e só medida depois (0 de 18 fotos), e a spec original voltou. Antes de afirmar que falta a chave da API, rode o script de medição (`yarn medir:leitura <pasta> [AAAA-MM]`, lê o `.env.local`): a #223 foi dada como sem chave por engano, e ela estava lá. Sem script ainda, crie-o na mesma estação e meça antes de construir.

Chame a Skill `implement` com a issue (ela lê o ticket, usa `tdd` nos pontos acordados, roda typecheck e testes e comita). Se build, teste ou runtime falharem e a causa não for óbvia, chame `diagnosing-bugs` antes de insistir.

Commits em Conventional Commits, atômicos, na branch do ticket. A mensagem em português vai num arquivo do scratchpad (`Write`) e o commit sai por `git commit -F <arquivo>`: o hook barra heredoc com texto em português. **Todo commit termina com `Refs #<issue>`**: é por isso que o `/publicar-pr` junta as issues da pilha numa PR só. Adicione só os arquivos que a estação tocou (`git add <caminhos>`): `git add -A` leva junto a alteração solta do usuário em arquivo rastreado.

Tela de formulário nova parte de `editar-cadastro-operacional.page.tsx` e `cartao-do-cadastro.component.tsx`: largura `cadastro`, cartão com `MOLDURA_DO_CARTAO`, `CampoDeTexto` na malha `1>2>4` e `NotaDeObrigatorio`.

Estado da tela que muda por uma ação do usuário sem dado novo (salvar um formulário vazio, confirmar, "iniciar") não se deriva só da ausência de dados: precisa de marca persistida (tabela ou coluna, com RLS, auditoria e teste de integração). Antes de implementar, confirme com o usuário se esse estado existe; foi o que faltou no "cartão novo" da Folha de ponto (Salvar sem digitar nada não marcava as faltas até criarmos o "cartão iniciado").

Ação em linha que faz o botão clicado sumir (lápis que vira salvar/cancelar, abonar, remover) devolve o foco do teclado a um alvo estável da mesma linha (`autoFocus` no botão que passa a existir, ou no primeiro campo ao abrir a edição) e nunca deixa o foco cair no `<body>`; botão que fica inativo no fim da ação usa `aria-disabled`, não `disabled` (DESIGN.md, "Foco do teclado depois da ação").

Tela que lista itens e os cadastra/edita na própria tela segue a seção "Tela de lista + formulário" do `DESIGN.md` (nota de obrigatório no topo, lista com divisores, ação principal cheia e editar em ícone de contorno, editar substitui o formulário novo, rodapé Salvar / ação de atenção em vermelho / Cancelar, conteúdo de outra natureza em tela própria), sem esperar o pedido.

Antes de criar `route.ts`, Server Action ou arquivo com sufixo de papel novo, leia a seção correspondente do `docs/arquitetura.md` (sufixos §0.2; rotas e Server Actions §3.13): `route.ts` só nas exceções listadas ali, e toda action valida a entrada com Zod (`*.schema.ts`).

Antes de criar um componente de UI, liste `src/presentation/components/{ui,atoms,molecules,organisms}` e leia no `DESIGN.md` a seção da tela; o componente novo só nasce quando nenhum existente serve, e entra no `DESIGN.md` no mesmo commit (`yarn check:design-doc <base>` reprova o que faltar).

Quando o usuário corrigir o **desenho** depois da implementação, atualize na mesma rodada `CONTEXT.md`, `docs/trilha-implementacao.md` e os e2e que citam a tela antiga, antes de reportar; o gate e o roteiro de teste leem esses arquivos.

## 4. Fechar a estação

Rode `yarn ci:local` (encadeia lint, os `check:*`, tsc, format e testes, `check:int-local` por último) e confira o **código de saída 0**, não a leitura da saída: um `check:deps` que imprimiu uma linha vazia foi lido como verde e o import de View num hook só caiu no gate. A lista abaixo é o que ele cobre, mais `check:rotas`, `check:actions` e `check:exports` (rode à parte): `yarn tsc --noEmit`, `yarn lint`, `yarn test`, `yarn check:naming`, `yarn check:refs`, `yarn check:specs`, `yarn check:design-doc <base>`, `yarn check:deps`, `yarn check:guard-senha`, `yarn check:rotas`, `yarn check:actions` e `npx prettier --check` nos arquivos do diff (arquivo novo sem sufixo de papel, `#NN` em comentário, import entre camadas proibido, como presenter importando `domain`, e Container que ganhou spec ainda no `scripts/specs-sem-teste.baseline.txt` reprovam no CI). Depois de editar um `className`, rode `prettier --write` no arquivo e confira a linha: um `Edit` já colou duas classes numa só (`hover:bg-primary/90focus-visible:ring-2`) e tirou o anel de foco sem erro algum. **Critério de saída: código implementado e commitado na branch, com type-safety, testes e checks verdes.**

Reporte: branch, base, commits e o próximo passo: `/gate-qualidade [base]`. **Nunca `git push`, nem abrir PR, sem ordem explícita do usuário** (um hook também pede confirmação). **Nunca `git stash`** (nem `-u`: há arquivos soltos do usuário no repositório, como `supabase/snippets/`); para comparar um teste com a base, use `git show` ou `git worktree`.

Pedido do usuário que mexa em **permissão** (quem lê, marca, edita ou atribui) é conferido antes de codar com os AC da issue e o `CONTEXT.md`; se contradisser algum, pergunte qual vale em vez de implementar (o gate só pega o conflito depois do código).

Ao **refatorar uma peça de UI** que o usuário já ajustou (espaço, ordem, destaque, cor), releia os pedidos de UI dele antes de reportar: o jest não pega CSS, e uma refatoração já perdeu o espaço abaixo do mês de referência.
