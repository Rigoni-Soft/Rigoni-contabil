
# DESIGN.md — Rigoni Contábil

Sistema de design estabelecido nesta rodada pela primeira UI real do produto
(login + shell autenticado, ticket #28). Toda superfície futura parte destes
tokens e componentes em vez de reabrir a decisão de identidade visual.

## Direção: "Talão de Cheque"

THESIS: cada tela trata a confiança como o guilhochê de um talão de
cheque — a moldura de segurança de um documento financeiro, não o clichê de
cofre/escudo de "SaaS financeiro". Ver `.impeccable/surfaces/dashboard-simples-nacional.md`
para o contrato completo (aprovado pelo usuário; esta rodada aplica a mesma
direção ao login e ao shell).

Modo: **Operate**. Densidade previsível, hierarquia estável, cor reservada
para ação e estado — nunca decoração.

## Tokens

Definidos como CSS variables em `src/app/globals.css`, no formato exigido
pelo shadcn (`docs/arquitetura.md` §5.1). `:root` carrega os valores do tema
dark; a classe `.light` sobrescreve para o tema **claro (padrão do produto,
decisão revisada em 2026-09-30)**. `next-themes`
(`src/presentation/providers/theme.provider.tsx`) alterna a classe em
`<html>`; `enableSystem` fica desligado para não sobrepor "light é o padrão"
com a preferência de SO do visitante.

| Token | Dark | Light (padrão) | Uso |
|---|---|---|---|
| `background` / `foreground` | `#23221f` / `#ece7d8` | `#f4f1e8` / `#16231f` | tela |
| `card` / `card-foreground` | `#2c2a26` / `#ece7d8` | `#faf8f1` / `#16231f` | superfícies elevadas (cartão de login, painel de filtro, cartão de confirmação) |
| `primary` / `primary-foreground` | `#54a292` / `#0a1613` | `#0d3b36` / `#f4f1e8` | verde-cheque — ação principal, e estado "sucesso" em listas/feeds e confirmações |
| `secondary`, `muted`, `accent` | tons de papel/verde desaturados | idem | hierarquia secundária, hover |
| `destructive` / `destructive-foreground` | `#e0968c` / `#2a0f0c` | `#7a2b2b` / `#f4f1e8` | erro/atenção — sempre com ícone, nunca só cor; também estado "falha" em listas/feeds |
| `success` / `success-foreground` | `#d9bd7c` / `#2a1f0c` | `#96742f` / `#2a1f0c` | selo dourado "em dia" — reservado especificamente para as telas de status do Simples Nacional (#35–#37); não usar para resultado sucesso/falha genérico (isso é `primary`/`destructive`, ver Componentes → Indicadores de estado). Só em traço/ícone: no claro tem 3,8:1 sobre `background`, abaixo dos 4,5:1 de texto |
| `warning` / `warning-foreground` | `#e6c35c` / `#2a1f0c` | `#d4a62a` / `#2a1f0c` | amarelo de atenção (tela do Cartão de ponto): botão "Limpar" e o tom de fundo de folga e feriado. Não é o dourado `success` do selo "em dia" do Simples Nacional. Texto escuro sobre o amarelo (≥7:1) nos dois temas |
| `info` | `#8fb4d9` | `#2b5b8a` | azul informativo: só como tom de fundo suave (mistura de 11% com `card`), p.ex. a linha com hora extra no Cartão de ponto; sem `info-foreground`: o texto da linha segue a cor padrão (`foreground` sobre o fundo tingido: 9,4:1 no escuro, 13,0:1 no claro) |
| `border` / `ring` | `#47453e` | tons de contorno derivados do verde | bordas decorativas, foco |
| `input` | `#7a7765` | `#857d66` | contorno de campo, select, textarea, botão outline e painel de emoji: ≥3:1 sobre `background` e `card` nos dois temas (WCAG 1.4.11) |
| `overlay` | `#0f0e0c` a 70% | `#16231f` a 55% | véu atrás de diálogos nativos (`popover`: imagem ampliada, prévia de documento; `<dialog>` modal: sino de avisos) — tinta de cada tema, não preto puro; só escurece o fundo, não carrega texto |

**Dark "leve":** a paleta dark original
(`background` `#0c1512`, luminância relativa ~0,6%) lia como sombria demais —
pedido do usuário foi uma dark mais leve/suave, na mesma identidade da light.

1ª tentativa: subiu a luminância de fundo pra ~1,75% mantendo o matiz
verde-carvão original (hue 156°, sat 15%) — ainda leu "pesado"/contraste
intenso pro usuário, porque o problema não era só luminância, era o matiz
saturado de verde competindo com o `primary`.

2ª tentativa (a vigente): os neutros (`background`, `card`, `secondary`,
`muted`, `accent`, `border`) saem do matiz verde e vão pro mesmo matiz quente
do papel da light (~47°, contra 45° da light) só que quase sem saturação
(~7%, contra os 9-35% da light) — grafite de verdade, não carvão. A
luminância de fundo se mantém em ~1,75% (não mudou de novo, só o matiz/
saturação). `primary`/`destructive`/`success` não mudaram: são os acentos de
cor de propósito, o problema era só nos neutros competindo com eles. Todos
os pares texto/fundo reverificados (WCAG): o pior caso (`primary` como texto
sobre `background`) ficou em 5,27:1, folgado acima do mínimo AA de 4,5:1 pra
texto de corpo.

`primary-foreground` do dark theme usa tinta quase-preta (não branco): o
verde-cheque claro (#54a292) atinge ~6,1:1 de contraste com texto escuro
contra bem menos com branco — medido e escolhido por esse motivo, não por
hábito.

`--radius` = `0.375rem` — deliberadamente mais quadrado que o padrão do
shadcn (0.625rem), reforçando a leitura de "documento oficial" em vez de
pílula arredondada de SaaS.

## Tipografia

Roboto é a única família do projeto (`docs/arquitetura.md` §5.3, regra
técnica não negociável), carregada via `next/font/google` em
`src/app/layout.tsx` e exposta como `--font-sans`. Pesos 400/500/700.

## Guilhochê

`.rc-guilloche-frame` (`src/app/globals.css`) é a moldura de segurança do
mundo "Talão de Cheque": duas grades de linhas finas em ângulos opostos,
recortadas para viver só na faixa de borda via `mask-composite: exclude` —
sem asset de imagem, tileable, 100% CSS. Usada com moderação: cartão de
login e, desde #35, o próprio formulário de cadastro operacional
(`editar-cadastro-operacional-form.component.tsx`) — o painel de cliente
do dashboard Simples Nacional, tanto na página dedicada `/clientes/[id]`
quanto no uso inline da busca (`/`), lê como a folha do talão preenchida,
conforme o contrato de `.impeccable/surfaces/dashboard-simples-nacional.md`.
Qualquer outro painel de cliente futuro reusa a mesma moldura em vez de um
`border` simples.

## Layout

Telas Operate autenticadas (`ShellHeader` + conteúdo) usam um container
centralizado com padding lateral (`px-4 sm:px-6`); a largura é relativa à
tela (`%`, não `max-w-*` fixo), definida pela categoria da tela, não um
valor único fixo do produto (decisão revisada em 2026-10-01: `max-w-*` fixo deixava a tela "sobrando"
em monitores largos):

- **Login e troca de senha**: ficam de fora da regra — `max-w-sm`/`max-w-md`,
  conteúdo único centralizado, por serem telas de entrada/bloqueio, não de
  trabalho. Decisão explícita do usuário: nunca ocupam a tela toda.
- **Perfil** (`/perfil`, #56): `max-w-md`, como login/troca de senha; a foto do avatar abre a tela, seguida dos dados da conta em `<dl>` (rótulo
  `muted-foreground` / valor `font-medium`) e da seção "Trocar
  senha" separada por `border-t`. Sem cartão: são dois blocos de leitura e
  formulário, não superfícies elevadas. **Foto do avatar (#288):** todo usuário, de qualquer Papel (o Admin inclusive), vê a seção "Sua foto"
  (`AvatarDaConta`, no topo, acima dos dados; o `border-t` fica no `<dl>`, que o separa da foto): prévia redonda de `size-20`
  (`Miniatura`), o texto de transparência sempre à vista ("Sua foto fica guardada no sistema e só você a vê.
  Remova quando quiser.", sem checkbox), a dica "JPEG, PNG ou WebP, até 5 MB." e o aviso de formato ou tamanho
  como `AvisoDeStatus` de erro. Sem foto: "Escolher foto" (`BotaoDeArquivo`); com foto: "Trocar foto" e "Remover foto"
  (contorno, só aparece com foto, apaga na hora). Escolher uma foto mostra a prévia recortada com "Salvar foto"
  (foco automático) e "Cancelar" no lugar do seletor; em andamento os botões usam `aria-disabled`. Salvar,
  cancelar e remover devolvem o foco ao "Escolher foto"/"Trocar foto", nunca ao `<body>`.
- **Formulário de cadastro/edição** (de Líder/Funcionário,
  Feriados e edição do cadastro operacional `/clientes/[id]`): largura `cadastro`,
  `w-full max-w-4xl` (56 rem). **Decisão de 21/10/2026, revisa a de `w-[80%]`**: em monitor
  largo 80% esticava campos e botões demais; o formulário passa a ter largura contida e se
  organiza em 2 a 4 colunas (ver "Documentos contratuais"). É a exceção à
  regra de `%` acima, por ser tela de preenchimento: a legibilidade do campo manda.
- **Conteúdo/listagem** (dashboard `/`, resumo do setor e seu drill-down
  `/clientes/resumo/[bucket]`, feed de auditoria `/admin/auditoria`): `w-[90%]` — telas de trabalho
  contínuo (ver, filtrar, navegar entre registros), ocupam a maior parte da
  largura livre da tela.
- **Conversa do Atendimento** (`/atendimento/[id]`, #49): exceção à regra
  de `%`, por decisão do usuário (2026-10-08, "muito apertado no centro"):
  ocupa a tela toda, com só `px-4 sm:px-6 lg:px-8`. Em tela larga (`lg`) a
  página tem exatamente a altura da janela (`h-dvh`) e **não rola em
  nenhum sentido**; só a lista de mensagens rola, por dentro. Em tela
  estreita volta a ser uma página comum.
- **Tela Atendimento** (`/atendimento`, #162): mesma exceção da conversa (tela toda,
  `px-4 sm:px-6 lg:px-8`, `lg:h-dvh` sem rolagem na página). Colunas: lista de 20 rem (22 rem em
  `2xl`) | chat | ações de 19 rem (22 rem em `2xl`); cada uma rola por dentro. A coluna de ações só
  existe com uma conversa aberta e não encerrada (a grade ganha a terceira coluna por
  `has-[[data-acoes]:not(:empty)]`); sem ela o chat ocupa a largura. Abaixo de `xl` as ações vão
  para baixo do chat, com `max-h-[28dvh]` e rolagem própria, para não esmagar as mensagens (a 36% o tablet em paisagem, 1024×768, deixava ~170 px para a conversa). Abaixo
  de `lg` há uma coluna por vez: a lista, ou o chat quando há conversa aberta (a lista se esconde),
  com "← Voltar à lista" e o atalho "Ir para as ações ↓" no topo do chat. Ver Componentes → Tela
  Atendimento.

Formulário com elevação (edição do cadastro operacional do Simples Nacional, #34):
cartão `rounded-lg border bg-card p-5 shadow-sm` dentro do container `cadastro`, em 4 colunas
em tela larga (Documento, DAS, Data de envio e Atividade do mês na mesma linha; ver
"Documentos contratuais").

Painel de filtro: campos em grid (`grid-cols-2 sm:grid-cols-4`), e as ações
(Limpar/Filtrar) ficam numa linha própria abaixo dos campos, separada por
`border-t` — nunca misturadas na mesma linha de grid que um campo de
entrada (ação e dado de filtro são grupos distintos).

## Componentes

Átomos próprios (o que o shadcn não oferece, sem estado nem hooks) vivem em
`src/presentation/components/atoms/` com sufixo `.component.tsx`:
`field-error`, `file-input`, `required-mark`, `titulo-de-grupo`, `grupo-de-acoes`,
`botao-ocupado` (`BotaoOcupado`, ação com rótulo de espera).
Moléculas de formulário reaproveitáveis (`molecules/`): `campo-de-texto`,
`campo-de-opcoes` (rótulo + campo + erro/aviso, `aria-invalid`/`aria-required`
vindos das props), `confirmacao-de-cadastro`, `botao-de-envio`,
`acoes-do-formulario`, `linha-de-contato`,
`campo-responsavel`, `aviso-de-encerramento` (`AvisoDeEncerramento`, o cartão que encerra a tela pública). Formulário novo compõe estas peças em vez de repetir
rótulo + campo + erro à mão. Gráficos do dashboard: `cartao-de-grafico` (átomo),
`donut-de-fatias` e `barras-de-fatias` (moléculas).

**Definição de cada nível (Atomic Design deste produto).** Átomo: o menor componente
da página (`ui/` + `atoms/`: `caixa` (+ `pilha`, `linha`, `grade`), `texto`, `link-de-acao`,
`celula-de-tabela`, `botao-de-emoji`…). Molécula: pequeno componente
reaproveitável **composto por 2 ou mais átomos** (`campo-de-texto`,
`mensagem-balao`, `item-da-fila`, `cabecalho-de-tela`…). Organismo: parte coesa e
especialista da tela, organizando átomos e moléculas (formulários, listas,
painéis). Template: organiza os slots da tela, sem marcação de conteúdo
(`tela-de-trabalho`, `entrada`, `conversa`). Page: só renderiza o template com os
slots preenchidos. **Nenhum elemento HTML cru fora de `atoms/` e `ui/`** (lint): o
contêiner é `Caixa` (`como="section"|"ul"|"li"|"form"…`; `ul`/`ol` levam `role="list"`
automático, porque o reset do Tailwind tira o marcador e o Safari/VoiceOver deixaria de anunciar a
lista), o ritmo vertical é
`Pilha espaco={1|2|3|4|6|8|"campo"|"formulario"}`, a linha é `Linha`
(`alinhar`, `justificar`, `espaco`, `quebra`), a malha é `Grade colunas="1>2"|"1>3"|…`,
e o texto é `Texto` com um
papel (variantes em `atoms/texto.component.tsx`: `destaque`, `corpo`, `apoio`, `alerta`,
`nota`, `titulo`, `tela`…). Trecho que só agrupa ou quebra
linha é `Caixa`, não `Texto`. Cabeçalho e navegação da aplicação ficam fora do
`<main>` (landmarks de topo).

`password-input` e `theme-toggle` ficam em `ui/` de propósito: guardam estado
visual efêmero (mostrar/ocultar, tema) e `'use client'` é permitido ali
(arquitetura.md 4.7).

`src/presentation/components/ui/` — primitivas estilo shadcn (kebab-case,
sem sufixo `.component`, isentas de teste por convenção —
`docs/testes.md`):

Checkboxes/radios nativos (`src/app/globals.css`): `accent-color:
var(--primary)` global — sem isso, o navegador pinta o azul padrão do SO,
brigando com o verde-cheque do resto do produto. Primeiro uso real em
`editar-cadastro-operacional-form.component.tsx` (#34: "Tem parcelamento",
"Atividade do mês"); a regra é global porque
`accent-color` é herdado por elemento nativo, não por componente — qualquer
`<input type="checkbox">`/`type="radio"` futuro herda o token automaticamente,
sem precisar de classe.

- `button.tsx` — variantes `default`/`destructive`/`outline`/`ghost`,
  tamanhos `default` (36px), `sm` (32px), `icon` (36px), `icon-sm` (32px); em aparelho de toque
  (`pointer-coarse:`) todos sobem para 44px, o alvo de toque. Exporta
  `buttonVariants` (a função `cva` por trás do componente) para qualquer
  elemento que precise da mesma aparência sem ser um `<button>` de verdade —
  o link "Meu perfil" do `ShellHeader` é o primeiro consumidor
  (`buttonVariants({ variant: "ghost", size: "sm" })` num `<Link>`), evitando
  reimplementar as classes do ghost/sm à mão. Qualquer link estilizado como
  botão reusa `buttonVariants` em vez de duplicar classes.

  **Tamanho `icon-sm` (32px; 44px em toque)** é o botão só-ícone das linhas de
  tabela e de formulário. **Botão ocupado** (`aria-disabled`) já nasce esmaecido
  e sem ponteiro no próprio `Button`: nenhuma tela repete `aria-disabled:opacity-50`
  nem `pointer-coarse:h-11` (o `sm` e o `default` já sobem a 44px em toque).

  **Botões de ação (`BotoesDeAcao`, `atoms/botoes-de-acao.component.tsx`).** Salvar, Cancelar,
  Remover (lixeira) e Editar são átomos, não `Button` montado à mão: a cor e o
  ícone são da ação, nunca de quem a usa. `BotaoSalvar` é verde (`primary`,
  `Check`), `BotaoCancelar` é vermelho (`destructive`, `X`), `BotaoExcluir` é
  vermelho (`destructive`, `Trash2`) e `BotaoEditar` é neutro (`outline`,
  `Pencil`). Cada um tem `modo="texto"` (rótulo visível; `tamanho` `default` ou
  `sm`) e `modo="icone"` (só ícone em `icon-sm`, com o rótulo em `aria-label` e
  `title`). `ocupado` deixa o botão focável em `aria-disabled`, ignora o clique e,
  no Salvar em ícone, troca o `Check` pelo giro de carregamento. Tela nova usa
  estes átomos; o `Button` cru fica para ações que não são dessas quatro.


  **Rótulo de ação oculto abaixo de `lg` (#32; subiu de `sm` para `lg` em
  13/10/2026, quando a sonda de reflow mostrou rolagem horizontal do Admin a 320 e 768 px;
  abaixo de `lg` a identidade e as ações quebram em duas linhas quando não cabem lado a lado, e
  dividem a linha quando cabem — Funcionário e Líder em tablet, #168; o Admin segue empilhado; o
  reflow a 320 px é preservado). **Abaixo de `sm` (celular, #168) o cabeçalho é uma barra de uma
  linha (~70 px): logo e nome truncados, o sino sempre à vista e o botão `Menu` (`popoverTarget`).
  As ações viram um menu — o mesmo painel com `popover="auto"` (Esc e clique fora fecham, o foco
  volta ao botão; o estado vai em `aria-expanded`, espelhando o evento `toggle`; sem fallback para
  navegador sem popover, como nos demais popovers do projeto), que de `sm` para cima perde a posição de camada e a moldura e volta a ser a linha
  de ações. No menu cada item mostra o rótulo e ocupa a largura toda (Perfil, tema, Sair e, no Admin
  e no Líder, os cadastros); o rótulo "Tema escuro/claro" só aparece ali. Na `ShellNav` do Admin
  (9 Setores) os chips viram, abaixo de `sm`, um `Select` "Ir para o Setor" ao lado do link
  Atendimento (sempre à vista, com o contador); o Setor sem tela fica fora do `Select` e dos
  chips, e Funcionário e Líder mantêm os chips (são 1 ou 2). O ramo do `Select` só aparece com mais
  de 3 Setores com tela: o Admin, com o chip do Administrativo, RH e Simples Nacional, mantém os
  chips até a 4ª rota de Setor.** Os
  links de ação do `ShellHeader` (hoje "Cadastrar Líder"/"Cadastrar
  Funcionário", "Usuários" e "Meu perfil") escondem o texto do rótulo em telas
  estreitas (`Texto variante="soDesktop"`, `hidden lg:inline`) mantendo só o ícone —
  necessário porque o header ganhou um terceiro link de ação neste ticket, e
  o rótulo completo dos três (mais o toggle de tema e "Sair") não cabe em
  larguras de celular sem rolagem horizontal. `aria-label` no próprio
  `<Link>` preserva o nome acessível igual ao texto visível em telas largas;
  o ícone sozinho nunca carrega o significado sem esse rótulo. Qualquer novo
  link de ação no header segue o mesmo padrão em vez de forçar o texto
  sempre visível.

  **Identidade do usuário no header (#56):** abaixo de `sm` o nome e o escopo
  (`Papel · Setor: <rótulo>`) quebram linha em vez de truncar — truncar
  escondia o Setor do usuário no celular. De `sm` pra cima volta o
  `truncate`. **Avatar-link (#265):** o avatar fica visível em todas as larguras e é um link para
  `/` (que resolve a home do Papel), com `aria-label` e `title` "Ir para o início", foco visível,
  borda `border-input` (3:1 nos dois temas: a logo é preta e sumiria no `bg-card` escuro), hover e pressionado só na opacidade da imagem (`hover:opacity-90`, `active:opacity-80`) e o mesmo alvo de toque das ações (`size-9`, `size-11` em toque). Não abre
  menu; com a troca obrigatória de senha pendente o cabeçalho sai sem avatar. **Logo (#287):** o
  avatar é a logo redonda (`Miniatura`, `alt=""` porque o link já tem `aria-label`, sem inicial de reserva):
  a do Setor ou a do escritório, que é a do Admin e a de todo Setor sem logo (arquivos em `public/logos/`,
  mapa em `shared/kernel/escopo-do-usuario.ts`). O Setor é sempre o rótulo legível, nunca o slug. **Foto (#288):**
  quem enviou foto (qualquer Papel, o Admin inclusive) vê nela, no mesmo círculo, no lugar da logo (`/api/avatar?v=<atualizadoEm>`, rota
  autenticada; `shared/kernel/avatar.ts`); ao remover, volta à logo.

  **Voltar em Meu perfil:** o "Voltar" da tela leva à tela de onde o usuário veio (`router.back()`) quando o
  referrer é do próprio sistema; chegando por favorito ou link externo, ou sem histórico, segue o link para
  `/`. Ctrl/Cmd/Shift/Alt-clique e botão do meio abrem o link normalmente (nova aba).

  **Extensão (#72):** o link "Feriados" (ícone `CalendarOff`,
  só Admin, rota `/admin/feriados`) segue o mesmo padrão. A tela reutiliza
  `FieldError`, `Input type="date"` com `Label` visível e lista em `card`
  com `divide-y`; remover é botão `ghost` só-ícone com `aria-label` que
  inclui a data.
- `input.tsx` — 36px de altura (44px em aparelho de toque); `aria-invalid` troca borda/anel para
  `destructive` automaticamente. `input`, `select` e `textarea` usam
  `text-base sm:text-sm`, assim como `atoms/file-input.component.tsx`: 16 px no celular (abaixo
  disso o iOS dá zoom ao focar o campo), 14 px de `sm` em diante. Campo de texto
  novo usa o primitivo de `ui/`, nunca um `<textarea>`/`<select>` cru.

  **Campo de arquivo sempre com `Label` visível (#33):** o
  cadastro de Cliente introduziu os primeiros `<Input type="file">` do
  produto (contrato social e cada alteração contratual). O primeiro rascunho
  usava `aria-label` sozinho no arquivo de cada alteração contratual, sem
  `Label` visível — inconsistente com todo outro campo do formulário, que
  sempre tem rótulo visível emparelhado por `htmlFor`/`id`. Corrigido na
  revisão impeccable: todo campo de arquivo usa `Label htmlFor` + `Input id`
  como qualquer outro campo, sem depender só de `aria-label`. **Superado
  pelo `atoms/file-input.component.tsx` abaixo** —
  o contrato de `Label htmlFor`/`id` continua valendo, só o controle em si
  deixou de ser um `<input type="file">` nu.
- `atoms/file-input.component.tsx` (#33): `<input type="file">` nativo não aceita ser
  estilizado diretamente ("Choose File / No file chosen" do navegador era o
  único controle do produto fora do sistema de design). Substituído por uma **área de soltar**:
  `<label>` quase quadrado (`min-h-28`, borda tracejada, raio, cores do tema) envolvendo o input
  real como `sr-only` — o clique aciona o seletor do SO, **arrastar e soltar** entrega o arquivo
  (destaque em `primary` enquanto arrasta, via `data-arrastando`, sem estado) e o foco por teclado
  no input escondido acende o anel via `has-[:focus-visible]`. Estado vazio: ícone `Upload` cinza,
  "Arraste o arquivo aqui" e "ou clique para selecionar"; com arquivo: `FileText` verde
  (`text-primary`), o nome e "Clique ou arraste para trocar". O tipo do arquivo solto não é
  filtrado no átomo: o schema do formulário mostra o erro.
  Qualquer novo campo de arquivo do produto reusa este componente em vez de
  um `<Input type="file">` cru.
- `password-input.tsx` (#56) — `Input` com botão de exibir/ocultar
  (`Eye`/`EyeOff`, alvo 44px) dentro do campo; usado no login e na troca de
  senha. O `aria-label` do botão ("Mostrar/Ocultar caracteres") evita a
  palavra "senha" de propósito, para não colidir com `getByLabel("Senha")`
  dos e2e.
- `select.tsx` — mesmo tratamento visual do `input.tsx` (36px, 44px no toque, mesmas
  bordas/foco, e o mesmo `aria-invalid` para borda/anel `destructive`).
  Introduzido no feed de auditoria para eliminar classes Tailwind duplicadas
  entre os dois `<select>` do filtro (Setor, Resultado); o cadastro de
  Líder/Funcionário (#30, campos Papel/Setor) foi o primeiro consumidor a
  marcar `aria-invalid` num `<select>`, o que expôs a falta do tratamento de
  erro no componente — corrigido no próprio `select.tsx` em vez de um
  ajuste local, para qualquer select de formulário futuro herdar o mesmo
  contrato de erro do `input.tsx`. Qualquer novo select do produto reusa
  este componente em vez de repetir as classes inline.

  **Campo travado quando só há 1 opção válida (#32):** no
  cadastro de Líder/Funcionário, quando quem está logado é Líder de setor,
  o caso de uso só aceita `papel = "funcionario"` no próprio Setor — ou
  seja, os `<select>` de Papel e Setor têm exatamente 1 opção possível.
  Nesse caso o campo vem `disabled` com essa opção já selecionada
  (`defaultValue`), sem o placeholder "Selecione": não existe escolha real
  a fazer, só confirmação visual do que vai ser cadastrado. Só aparece a
  lista completa + placeholder quando há mais de 1 opção (Admin). Qualquer
  campo de formulário futuro com esse mesmo formato (opções decididas por
  RBAC, às vezes reduzidas a 1) segue o mesmo padrão em vez de forçar uma
  seleção sem escolha real.

  **Campo travado, um padrão só (30/11/2026).** Todo campo que a pessoa não pode alterar (Empresa, CNPJ, Regime, Responsável sem permissão, DAS já enviado, Data de envio, Papel/Setor de valor único, contato de outro Setor, qualquer visualização somente leitura) tem a aparência de `disabled readOnly` do cabeçalho do cadastro: `opacity-50` e cursor `not-allowed`. Está em `input.tsx`, `select.tsx` e `textarea.tsx` (`disabled:` e `read-only:`); nenhuma tela passa classe para clarear ou escurecer campo travado. `readOnly` sozinho (o valor volta no Salvar) fica igual a `disabled`. **Exceção única, a visualização:** valor só exibido, numa linha que ainda não entrou em edição (linha de contato e horários do cartão de ponto) ou no ator já escolhido no filtro do feed de auditoria (`CampoDeAtor`, que se troca pelo botão "Remover ator"), usa `Input visualizacao`: `readOnly` legível, em cor plena e cursor comum. Campo travado por regra (contato de outro Setor, dia abonado) segue esmaecido. Isto revoga o `disabled:opacity-100` de Papel/Setor (28/09 e 21/10) e o fundo `bg-muted` do contato de outro Setor (o contato em visualização segue legível, pela exceção acima).
- `label.tsx`, `atoms/field-error.component.tsx` — erro de campo sempre ícone (`AlertCircle`)
  + texto + cor, nunca só cor (contrato "Talão de Cheque": estado por
  padrão/ícone além de cor).
- `theme-toggle.tsx` — único ponto de troca de tema, hoje vive no
  `ShellHeader`; o login não tem toggle (decisão desta rodada — ver relatório
  do pipeline).

Ícones: `lucide-react`, traço único consistente — nunca emoji/glyph Unicode
como ícone (ex.: link "Voltar" usa `ArrowLeft`, não o caractere "←";
reusado no cadastro de Líder/Funcionário).

### Indicadores de estado (sucesso/falha)

**Aviso não tem cartão (16/12/2026).** Aviso de tela (resultado de uma ação, conflito, ou o texto que
apresenta os botões de decisão da tela) fica direto no fundo da página, sem `MOLDURA_DO_CARTAO` nem
`CartaoDaTela`, e fora do cartão vizinho: texto à esquerda, link ou botões de ação à direita, na mesma
linha (quebra no celular). Cartão é para formulário, lista e dados. O link de atalho (`LinkDeAcao` `link`, ex.:
"Abrir o Cliente") é sempre sublinhado, sem altura nem preenchimento, e ganha área de toque no celular.

O mesmo contrato do `atoms/field-error.component.tsx` (ícone + texto + cor, nunca só cor) se
estende a qualquer indicador de resultado, não só erro de formulário nem só
listas. No feed de auditoria, a coluna "Resultado" combina
`CheckCircle2`/`XCircle` + o texto (`sucesso`/`falha`) +
`text-primary`/`text-destructive`. O cadastro de Líder/Funcionário (#30)
reusa o mesmo par `CheckCircle2` + `text-primary` na mensagem de confirmação
de conta criada, fora de uma lista — confirma que o contrato é de indicador
de resultado em geral, não específico de tabela. `success` (dourado) fica
reservado ao selo "em dia" do Simples Nacional — não se usa aqui para não
sobrepor dois significados no mesmo token.
O selo de status do mês de cada Parcelamento no Editar cliente (#122) segue o mesmo contrato:
"Enviado no mês" em `primary` com `CheckCircle2`, "Pendente no mês" em `muted` com `Clock` (pendente
ali não é falha, então sem `destructive`) e "Quitado" neutro, só texto.
O que não falhou nem terminou, mas pede conferência (ex.: guia da parcela PGFN anexada e ainda "a
confirmar"), usa `AvisoDeStatus tipo="atencao"`: `Clock` em `foreground`, anunciado como `status`, o
mesmo par do selo "A confirmar". Nunca o check de sucesso: o Funcionário leria "liberada" onde ainda
falta conferir.

**`FieldError` com texto longo:** o ícone alinha na primeira linha
(`items-start` + `mt-[3px]`, 14 px de ícone sobre 20 px de linha), então o
componente serve para uma linha ou para várias sem mudar de aparência.

**Aviso (não é erro de validação, mas usa o mesmo componente):** o feed de
auditoria já usava `atoms/field-error.component.tsx` pra avisar período incompleto mesmo sem
ser um erro de schema, e isso é um padrão, não uma exceção. Quando a interface precisa dizer "isso não
está errado, mas você precisa fazer algo a respeito", o produto **não tem uma variante visual
"aviso"** separada — reusa `FieldError` (ícone + texto +
`text-destructive`) com uma mensagem que orienta a ação manual, em vez de
inventar uma cor/ícone intermediário. O aviso é state do Container (não do
schema Zod), e
some assim que o usuário edita o campo correspondente a mão — nunca fica
preso na tela depois que a pessoa já agiu sobre ele.
O CNPJ lido do PDF de um Parcelamento (#125) diferente do CNPJ do Cliente segue o mesmo padrão: `FieldError`
em linha própria, abaixo do estado da leitura ("Sugerido pelo PDF: confira"), sem bloquear o salvar; é state do
Container (hook de leitura) e some ao trocar o PDF.

### Ações pós-sucesso (confirmação de cadastro)

**"Cadastrar outro" / "Finalizar" (#32):** a tela de
confirmação do cadastro de Líder/Funcionário (senha provisória exibida)
ganhou duas ações lado a lado — `Button` primário "Cadastrar outro"
(ícone `UserPlus`, limpa Nome/E-mail e devolve o formulário pronto pra um
novo cadastro, mantendo Papel/Setor travados quando aplicável) e um
`<Link>` estilizado com `buttonVariants({ variant: "outline" })` "Finalizar"
(ícone `Check`) que leva pra `/`. `/` é provisório: ainda não existe uma
tela própria do Setor pra voltar (a tela de troca de senha agora vive em `/perfil`, #56, linkada no
`ShellHeader` como "Meu perfil") — trocar o destino quando essa tela
existir, sem mudar o padrão dos dois botões em si. Vale pra qualquer tela
futura de cadastro em lote: oferecer
continuar sem sair, e um jeito explícito de encerrar.

**Largura compacta (#36):** depois que o
container da página virou `w-[80%]`/`w-[90%]` (#36, seção Layout), a
confirmação de cadastro (senha provisória, ou só o aviso de sucesso) parou
de fazer sentido esticada pra largura inteira — vira uma caixa pequena,
`max-w-md mx-auto` (cadastro de usuário: senha provisória em bloco mono),
só um pouco mais larga que os dois botões lado a lado.

### Formulários de criar: campos lado a lado (#36)

Com o container largo, empilhar cada
campo numa linha própria (`flex flex-col gap-5`) deixa o formulário raso e
alongado sem aproveitar a largura. Campos de identificação simples (texto
curto, `Select` de poucas opções) agora ficam num `grid` — 2 ou 3 colunas
conforme o número de campos do grupo, nunca mais que isso (texto longo tipo
Observações, upload de arquivo e listas repetíveis continuam em coluna
única, não cabem bem num grid raso):

- `CriarUsuarioForm`: Nome/E-mail/Papel/Setor em `grid-cols-1 sm:grid-cols-2`.
- `EditarCadastroOperacionalForm`: também em 4 colunas (ver "Documentos
  contratuais").

Formulário isolado de coluna única (login, troca de senha) fica de fora
dessa regra — container estreito (`max-w-sm`/`max-w-md`, não entra na
regra de largura de formulário), poucos campos, grid não ajudaria.

### Lista de itens repetíveis (campo dinâmico)

**Contatos (#34):** lista de itens do
formulário que o próprio usuário adiciona/remove, com `useFieldArray`
(react-hook-form). Padrão: cabeçalho da seção com `Label` da seção +
`Button` `outline`/`sm` "Adicionar" (ícone `Plus`) alinhados nas pontas
(`justify-between`); cada item vira um bloco próprio com borda
(`rounded-md border border-border p-3`), um cabeçalho interno "Item N" +
botão `ghost`/`sm` "Remover item N" (ícone `Trash2`, `aria-label` explícito
porque o botão só tem ícone) e os campos do item abaixo, no mesmo espaçamento
vertical dos campos do formulário principal. O bloco com borda existe só
para diferenciar visualmente item de campo simples — não é um cartão
elevado (`bg-card`), fica no mesmo plano do formulário. Qualquer lista
dinâmica futura (Data + arquivo, ou qualquer par de campos repetível) reusa
este padrão em vez de inventar um novo.

**Confirmado em #34:** o cadastro operacional (Contatos) reusa o mesmo
padrão sem alteração — bloco com borda por contato, "Remover contato N"
com `aria-label` numerado, botão "Adicionar contato" nas mesmas
variante/tamanho. Segundo consumidor confirma que o padrão vale para
qualquer lista dinâmica de campos, não só o par data+arquivo do #33.

**Contato (ações da linha):** a linha tem dois modos. Só mostrando, "Editar contato N" (`outline`,
`Pencil`) e, no contato salvo, a lixeira ("Remover contato N", `destructive`, `Trash2`). Editando (a linha
nova já nasce assim), dois botões de ícone juntos (`gap-1`, `size-8`, 44 px em toque): "Salvar contato N"
(`Check`, `primary`, o verde) grava aquele contato e o que ele recebe do Setor numa chamada só, e "Cancelar
edição do contato N" (`X`, `destructive`, o vermelho) volta ao que estava (na linha nova, a descarta; sendo a
única, só a esvazia). Os botões de ícone levam `title` igual ao `aria-label`, e o Salvar mostra um spinner e
`aria-busy` enquanto grava. Ao concluir, o foco vai a um alvo estável da linha (o Editar, depois de salvar ou
cancelar) e uma região `aria-live="polite"` oculta (`sr-only`) anuncia "Contato N salvo.", "Edição do
contato N cancelada." ou "Contato N descartado."; a falha do servidor aparece sob a linha (`FieldError`,
`role="alert"`). Linha em edição com algo digitado segura o Salvar do cadastro: "Salve ou cancele a edição do
contato N para salvar o cadastro."

**Contato de outro Setor:** a linha fica só de leitura (`readOnly`, não `disabled`: o valor volta intacto no Salvar do cadastro) com a aparência padrão de campo travado, sem asterisco e sem nota. A lixeira dele é "Deixar de usar o contato N" (abaixo). Editam o Setor dono, o Admin e o ADM (o ADM, pela tela dele). Ele só aparece na lista do Setor que o cadastrou ou escolheu; os dos outros Setores ficam fora da lista e entram pelo select "Contato já cadastrado" da linha nova. Os checkboxes de envio da linha seguem editáveis: marcar é do Setor de quem abre o cadastro.

**Contato já cadastrado (`EscolhaDeContato`, molécula da linha nova):** na linha nova do Setor, quando outros Setores já cadastraram contatos neste Cliente, Nome, WhatsApp e E-mail são três seleções (`CampoDeOpcoes`, placeholder "Escolher contato"): cada uma lista o que esse campo tem nos contatos existentes e termina com "+ Cadastrar novo". Escolher um contato traz a linha dele para a lista, em edição, com os campos travados e os checkboxes para marcar; "Salvar" exige ao menos um envio (sem ele o contato não entra na lista do Setor) e "Cancelar" o devolve aos disponíveis. "+ Cadastrar novo" em qualquer um dos três troca os três por campos de texto, e o contato é cadastrado. Sem contatos de outros Setores, a linha nova já tem campos de texto.

**Número já cadastrado:** na linha nova em campos de texto, ao sair do WhatsApp com um número que já é de outro contato do Cliente (a mesma chave do banco: dígitos sem o DDI 55; qualquer contato do formulário, até os escondidos de outros Setores), aparece sob a linha um `AvisoDeStatus` `atencao` legível (14 px, ícone e texto) ligado ao campo por `aria-describedby`: "Este número já é do contato Nome." com o botão "Usar este contato" (`outline`, 44 px em toque), que faz o mesmo que escolher o contato já cadastrado. Se o contato já está na lista, o aviso diz "...que já está na lista deste Setor." e não há botão. O aviso some quando o número muda ou fica vazio; o erro do banco no Salvar segue como rede de segurança.

**Botões da linha, sempre em par e com a mesma forma e tamanho (`icon`, `size-8`, 44 px em toque):** o par positivo/negativo do ciclo de edição, "Salvar" (`primary`, verde, `Check`) e "Cancelar" (`destructive`, vermelho, `X`), e o par da visualização, "Editar" (`outline`, neutro, `Pencil`) e a lixeira (`destructive`, vermelha, `Trash2`). A cor segue a hierarquia do produto: verde para confirmar, neutro para abrir a edição, vermelho para o que descarta. No contato de outro dono a lixeira é "Deixar de usar o contato N" e não age na hora: abre sob a linha um `AvisoDeStatus` `atencao` legível, "Deixar de usar este contato? Os envios marcados aqui deixam de sair para ele; o contato segue com o dono e com os outros Setores.", com os botões "Deixar de usar" (`destructive`, `sm`) e "Manter" (`outline`, `sm`), 44 px em toque. O foco vai ao "Deixar de usar" ao abrir e volta à lixeira em "Manter"; confirmar tira os envios do Setor e o contato sai da lista dele, sem apagá-lo.

**Contato (o que ele recebe, `EnviosDoContato`, molécula da linha):** dentro da moldura da linha, separado por uma borda de cima, o grupo
"Envios do contato N" (`fieldset`, nomeado por `aria-labelledby`; o rótulo visível é "Recebe") e, editando, um `CaixaDeMarcacao` por tipo (`min-h-11` em toque): "Todos os
envios" e o catálogo do Setor (SN: Lembrete de documento, DAS, Guia de parcelamento, Avisos; RH: Guia de
parcelamento, Avisos). "Todos os envios" é o marcador geral: marcá-lo marca todos os outros, desmarcá-lo
desmarca todos, desmarcar um dos outros o desmarca, e marcar o último que faltava o marca de volta. Quem
tem Setor (Líder e Funcionário do SN e do RH) vê o grupo; o Admin não (não tem Setor e só cadastra contatos). Marcar ou desmarcar só muda a linha: os envios gravam
junto com o contato no "Salvar contato N" (e "Cancelar" desfaz a marcação). Fora da edição os checkboxes não
aparecem: o grupo mostra em texto o que o contato recebe ("DAS, Avisos"; "Todos os envios" quando é tudo;
"nenhum envio" sem marca), já que checkbox `disabled` esmaecido não se lê. O canal do envio sai do
contato: com um canal só, esse (sem campo); com os dois, o select **"Enviar por"** (`CampoDeOpcoes`,
obrigatório, placeholder "Escolher", sem valor padrão: WhatsApp, E-mail, WhatsApp e E-mail) aparece ao lado
dos checkboxes assim que há um envio marcado, vale para todos os envios do contato e o erro "Escolha por
onde enviar a este contato." fica ligado ao select (`aria-invalid` e descrição). Fora da edição a linha
mostra o texto "Enviar por: WhatsApp e E-mail" (ou "não escolhido" no dado antigo), sem select
desabilitado nem esmaecido. Quando o contato apaga o número ou o
e-mail que um envio usa, o `AvisoDeStatus` `atencao` (14 px) aparece na linha: "O contato deixou de ter o
WhatsApp: os envios deste Setor não saem por ele."

### Campo obrigatório e máscara de entrada

**`RequiredMark` (#33):** asterisco
`text-destructive` depois do texto do `Label`, com `aria-hidden="true"` —
fica fora do nome acessível do campo de propósito (screen readers já
anunciam "obrigatório" via `aria-required="true"` no próprio input, não
precisa duplicar em texto). Um parágrafo no topo do formulário
(`text-xs text-muted-foreground`) explica a convenção uma vez:
*"Campos com \* são obrigatórios."*. Qualquer campo obrigatório novo usa
`<RequiredMark />` + `aria-required="true"` no input, em vez de confiar só
na mensagem de erro do submit pra sinalizar isso.

**Confirmado em #34:** o campo Nome de cada Contato (único campo
obrigatório do cadastro operacional — os demais são `enum`/`select` com
valor sempre presente ou opcionais) usa `<RequiredMark />` +
`aria-required="true"`, mesmo padrão do #33. Telefone e E-mail são
opcionais um a um, mas ao menos um dos dois é exigido (#290): a dica fica
uma vez no cabeçalho "Contatos" e o erro, quando falta os dois, marca os
dois campos.

**Máscara de exibição (#33):** quando um campo tem um formato
canônico bem definido (CNPJ: `00.000.000/0000-00`), a formatação acontece
progressivamente enquanto o usuário digita, via `Controller` controlado
(não `register` — precisa interceptar `onChange` pra reformatar o valor).
A máscara é puramente visual (`src/shared/kernel/cnpj.ts`); a
validação de formato de verdade (dígito verificador) é uma função separada
(`cnpj-validation.ts`, mesmo `presentation/lib/`) rodada via
`.refine()` no schema Zod — `view-models` não podem importar `domain`
(`arquitetura.md`, regra de dependência), então a checagem client-side
duplica de propósito o algoritmo do domínio só pra dar feedback cedo; a
validação que vale de verdade continua do lado do servidor.

**Confirmado em #34 (Telefone):** segundo consumidor do padrão de máscara —
`src/shared/kernel/telefone.ts` formata progressivamente `(00) 0000-0000` (fixo, 10
dígitos) ou `(00) 00000-0000` (celular, 11 dígitos), mesma técnica
(`Controller` controlado, não `register`). Diferença do CNPJ: Telefone não
tem VO próprio com dígito verificador no domínio (`Contato.criar` só exige
presença) — a máscara aqui é só visual, sem contraparte de validação de
formato/checksum no domínio ou no schema.

### Ações do formulário (Salvar/Limpar/Cancelar)

**#34:** formulário de edição (não de cadastro
em lote, ver "Ações pós-sucesso" acima) ganha três ações lado a lado, só em
modo edição (nenhuma aparece em modo somente-leitura, já que não há o que
salvar/desfazer/cancelar): `Button` primário "Salvar"; `Button`
`outline` "Limpar", que reverte o formulário pro que veio do servidor
(`reset()` do react-hook-form com os mesmos valores do `defaultValues`) —
**não esvazia campos**, porque campos `enum` obrigatórios (ex.: Forma de
envio) não têm opção em branco no `Select`, então "limpar de verdade"
quebraria a validação; e "Cancelar" `destructive` (vermelho — revisado no
#35, era `ghost` na entrega original do #34 e o usuário pediu destaque de
cor pra uma ação que descarta a edição). Qualquer tela de edição futura
(distinta de cadastro em lote) reusa este trio em vez do par "Cadastrar
outro"/"Finalizar".

**#35, reuso inline:** o mesmo form passou a abrir embutido na seção
"Buscar cliente" do dashboard (`/`), não só na página dedicada
`/clientes/[id]`. Como `/` já é o próprio destino do "Cancelar", um
`<Link href="/">` ali dentro não navega pra lugar nenhum — o form ganhou
uma prop opcional `onCancelar`: quando informada (uso inline), "Cancelar"
vira `Button` que fecha o painel e volta pro campo de busca; sem ela (uso
em `/clientes/[id]`), continua `<Link href="/">`.

### Tela de lista + formulário (quadro de funcionários do RH)

Regra do dono do produto, a aplicar sem que seja pedida em toda tela que lista itens e os cadastra/edita
na mesma tela (Quadro de funcionários da Folha de ponto é o primeiro consumidor):

- **Cartão e topo.** Um cartão (`MOLDURA_DO_CARTAO`). Dentro, de cima para baixo: a `NotaDeObrigatorio`
  (sempre a primeira coisa, acima até do título), o título da seção (com o botão "Novo …" à direita, no
  molde do "Adicionar contato" do Cadastro: `ghost`, ícone `Plus`), o aviso de erro, os ajustes que valem
  para o conjunto todo (ex.: "os empregados deste cliente são comissionados"), a lista, e por último o
  formulário.
- **Lista.** `ListaComDivisores`, o mesmo desenho da lista de clientes dos cards do dashboard
  (`ListaDeClientes`): nome em destaque à esquerda (quebra dentro da moldura, nunca vaza), selos de estado
  em texto de apoio abaixo do nome, ações à direita. O item escolhido fica com fundo `bg-accent/50`.
- **Hierarquia de cor nas ações da linha.** Ação principal da linha (levar a outra tela, ex.: "Cartão de
  ponto") = botão cheio na cor primária, texto sem seta (já é botão). Ação secundária (editar) = botão de
  ícone só com contorno (`outline`, `icon`, lápis `Pencil`) com `aria-label` "Editar <nome>" ("Ver <nome>"
  em leitura). Os dois nunca com a mesma aparência: ícone e texto lado a lado pareciam um só rótulo.
- **Um formulário por vez.** O formulário de **novo** item é o padrão da tela. Editar um item o
  **substitui** (os dois nunca aparecem juntos): bloco com "Editar" centralizado numa linha e o nome do item
  abaixo. O botão "Novo …" do título só aparece durante a edição.
- **Rodapé do formulário de edição**, lado a lado: "Salvar" (primário), a ação de atenção do item
  (`destructive`, vermelho: ex. "Desligar da empresa"; o inverso, "Readmitir", em `default`) e
  "Cancelar" (`outline`, neutro), que descarta a edição e volta ao formulário de novo item limpo. Aqui o
  vermelho marca a ação de atenção sobre o item, não o Cancelar (exceção ao trio Salvar/Limpar/Cancelar
  acima, que vale para edição de um registro inteiro).
- **O formulário só pede o que o usuário decide.** Dado derivado por regra (ex.: a Jornada, que sai da
  convenção e da legislação) não vira campo.
- **Conteúdo de outra natureza vai para tela própria.** O Cartão de ponto de um empregado não se empilha
  sob o quadro: abre por um botão da linha, numa tela com "Voltar" ao quadro.

### Cartão de ponto: tabela no desenho da planilha

O Cartão de ponto de um empregado (`/rh/folha-de-ponto/[cliente]/cartao/[empregado]`) copia a planilha do
escritório (`PLANILHA CARTAO PONTO`, aba do funcionário): tabela com divisória em toda célula (`Tabela` com
`grade`), cabeçalho de dois níveis (`agrupamento`: "Batidas", "Horas extras / Atrasos / Adicional noturno", "Horas extras por faixa"). **Sem linha Totais** no rodapé: a "Totalização do mês" abaixo da tabela já traz os mesmos números.
Colunas, na ordem da planilha: Data (fixa), Dia semana, Entrada, Saída, Entrada, Saída, Extra entrada, Extra saída, H. Diária,
Atrasos, Horas Extras, Adicional noturno (por extenso: a sigla A.N. não era clara), 1ª Faixa, 2ª Faixa e a coluna do botão Salvar, sem título visível (o botão já diz a função; o cabeçalho tem só texto para leitor de tela). Entrada, Saída e Extra são campos do dia (o Abono não é coluna: é o botão do dia de falta); o resto é calculado (nunca digitado). Acima da tabela: Empresa e Período (o mês). A carga horária por dia da semana
não se exibe (não tem uso na tela). A tela mostra o **mês de trabalho inteiro**, de 28 a 31 dias, numa só tabela; a quinzena só
importa na leitura da foto do cartão, não na exibição. Dia sem jornada marca "Folga" sob a data; dia com carga e sem batida, "Falta".

- **Largura `ampla`:** a tabela de 16 colunas precisa caber inteira, sem rolagem horizontal; esta tela usa
  `largura="ampla"` (`w-full max-w-screen-2xl`, a janela toda com teto em monitor muito largo), a `Tabela`
  com `grade` tem respiro de 6 px por lado nas células e os campos de hora são estreitos (`w-[4.5rem]`, sem o
  ícone do relógio do navegador). Em janela menor que ~1200 px a própria `Tabela` ainda rola, com a Data à vista.
- **Título do cartão = só o nome do empregado.** A tela já se chama "Cartão de ponto" (cabeçalho); repetir
  "Cartão de ponto de <nome>" no cartão era redundante.
- **Tom da linha pelo estado do dia** (mistura suave com `card`, opaca para a primeira coluna fixa; o estado
  também vem em texto sob a data, a cor nunca vai sozinha): **falta** = `destructive` (vermelho sutil, nota
  "Falta"); **abono** = `info` (azul sutil, nota "Abonado", só em dia de trabalho: abono gravado num domingo ou feriado não pinta a linha, o dia segue folga); **hora extra** = `info` (azul, nota "Hora extra"); **folga ou feriado** = `warning` (amarelo, nota
  "Folga" ou "Feriado"; feriado com hora extra fica azul, "Feriado · hora extra"); dia normal sem tom. Precedência:
  falta, abono/hora extra, folga/feriado.
- **Situação do dia** (decide o que a linha deixa digitar e o botão que mostra; calculada no presenter):
  - **Cartão novo** (nunca salvo: sem a marca de "cartão iniciado" e sem nenhum dia com dado; mês ou empregado novo): todas as linhas abrem já **editáveis**, sem um
    lápis por dia, e o dia útil vazio fica **em branco** (neutro, sem "Falta", sem Abonar). O "Salvar" da tabela
    grava só os dias digitados e **inicia o cartão** (marca `rh_cartoes_iniciados`, mesmo sem nenhum horário): a
    partir daí os dias úteis vazios viram falta, com o cartão já começado.
  - **Faltas na Totalização:** num cartão novo (sem dados) a Totalização mostra 0 faltas, coerente com as linhas
    neutras; os dias úteis vazios só contam como falta depois que o cartão é começado.
  - **Falta** (dia útil vazio de um cartão já começado): horários **desabilitados** (evita lançar por engano),
    botões lápis (única forma deliberada de lançar um horário) e "Abonar" (`warning`, um clique grava só o Abono).
  - **Abonado** (abono sem batida, em dia de trabalho): horários desabilitados; o botão é "Desfazer abono", que volta a falta. Não há
    coluna nem caixa "Abono": o abono é o botão. Abono de dia com batida (atraso abonado) segue gravado ao salvar.
  - **Folga ou feriado** (sem jornada): como toda hora trabalhada nesses dias é hora extra, só as colunas
    **Extra entrada/saída** ficam habilitadas (Entrada e Saída, desabilitadas), salvo se já houver batida salva.
- **Ação por linha e ações da tabela.** Cada linha tem só um botão de ícone (lápis); abrir várias linhas ao
  mesmo tempo é permitido. Entre a tabela e a Totalização fica a barra de ações, alinhada ao **fim da linha** (à direita), na hierarquia de
  cor **verde / amarelo / vermelho**: **Salvar** (`default`, o verde da marca; grava todas as
  linhas abertas, fica na tela e põe a Totalização em destaque, `border-primary` + fundo), **Limpar**
  (`warning`, amarelo; esvazia os campos das linhas abertas, fica na tela; só vale ao salvar) e **Cancelar**
  (`destructive`, vermelho; descarta e volta à
  lista de empregados da empresa). Salvar e Limpar só ficam ativos com ao menos uma linha aberta. Sem
  permissão de edição não há lápis nem barra.
- **Baixar PDF.** Abaixo da "Totalização do mês" fica uma linha alinhada ao fim com o apoio "O PDF traz o que
  está salvo, com a Totalização do mês." e o botão **Baixar PDF** (`outline`, ação secundária): é do Funcionário
  do RH (Responsável do Cliente), e aparece também para o Líder e o Admin, que só leem o cartão. Durante a geração o rótulo vira "Gerando PDF…" e o botão fica em
  `aria-disabled` (não some, o foco não se perde); o resultado ("PDF gerado. Confira o arquivo baixado." ou o erro)
  vem num `AvisoDeStatus` logo abaixo. O PDF é gerado no servidor, A4 retrato, uma página por empregado e mês:
  identificação, uma linha por dia, a Totalização num bloco de fundo e borda de destaque e, no pé, as duas linhas
  de assinatura (responsável da empresa e empregado). Empregado desligado, sem movimento no mês ou cartão sem
  nenhum apontamento não tem PDF a assinar: no lugar do botão fica só o motivo, em texto de apoio.
- **Foco do teclado depois da ação.** Toda ação que faz o botão clicado sumir devolve o foco a um alvo estável da
  mesma linha (`autoFocus` no botão que passa a existir): o lápis abre a edição no primeiro campo habilitado;
  salvar, cancelar, abonar e desfazer abono levam o foco ao lápis (ou ao "Desfazer abono"). "Salvar" e "Limpar" da
  tabela sem linha aberta usam `aria-disabled`, não `disabled`, para continuarem focáveis; "Limpar" não mexe no
  foco. Vale para qualquer tela em que a ação troque os botões da linha.
- **Um formulário por dia, fora da célula:** o `<form>` do dia fica na última célula e os campos das outras o
  alcançam pelo atributo `form`; `new FormData(form)` já os traz.

### Busca com sugestões (combobox)

**"Buscar cliente" do dashboard (#35):** primeiro typeahead do produto —
padrão pra qualquer busca-com-sugestões futura. `Input` ganha
`role="combobox"`, `aria-expanded`, `aria-controls` apontando pro
`id` da `<ul role="listbox">`, e `aria-autocomplete="list"`; cada
sugestão é um `<li role="option">` (não um `<button>` dentro do
`<li>` — ARIA não permite elemento interativo aninhado num `option`).
Teclado: `ArrowUp`/`ArrowDown` movem um destaque visual (`bg-accent`
+ `aria-selected`) calculado no render a partir do índice guardado em
`useState` — nunca resetado dentro de um `useEffect` (React desaconselha
`setState` síncrono em efeito pelo cascading render; o índice só é válido
se ainda cabe na lista atual do resultado, verificado direto no render);
`Enter` seleciona a sugestão destacada, `Escape` limpa o campo.
Contagem de resultados e estado de carregamento vão num
`role="status" aria-live="polite"` `sr-only` (nunca só o texto visível,
que só ajuda quem enxerga a tela). Ao selecionar um resultado, o foco move
pro título do painel que abre (`ref` + `tabIndex={-1}` + `.focus()`
num `useEffect`) — sem isso, navegação por teclado/leitor de tela perde o
contexto da troca de tela. Na falha da busca, o aviso vem com o botão
"Tentar novamente" na mesma linha (`AvisoComAcao`), que repete a consulta
sem mudar o termo e devolve o foco ao campo; na falha ao abrir basta escolher de novo, e o aviso some ao mudar o
termo ou o "Só inativos". Só vale a última escolha: a resposta de uma
anterior é descartada.

**`CampoDeCnpj`:** molécula sobre o `CampoDeTexto` para o CNPJ do cadastro de
Cliente e da edição dos dados (o "CNPJ do Cliente" do painel da URA ainda é um
`CampoDeTexto` sem máscara). Traz o rótulo "CNPJ", o placeholder
`00.000.000/0000-00` e a máscara, que para em 14 caracteres; corrigir um
caractere no meio mantém o cursor onde se está editando, Delete salta o
separador e um CNPJ completo não aceita caractere a mais sem texto selecionado (colar sobre a
seleção troca o valor).

**`CampoDeAtor` (filtro "Ator" do feed de auditoria):** molécula que reaproveita
o padrão acima num campo de formulário. Digita-se o nome (mínimo 3 caracteres;
abaixo disso o campo não consulta e diz "Digite ao menos 3 letras."), a lista
mostra cada usuário com **Setor · Papel** (nomes parecidos se distinguem sem
e-mail; inclui desativados) e sem resultado diz "Nenhum usuário encontrado.".
Termo que casa com "Sistema" oferece o ator de sistema, com o detalhe "Ações
automáticas". Enquanto o termo digitado não foi buscado o campo diz "Buscando…"
e não mostra a lista do termo anterior; falha na busca diz "Não foi possível
buscar usuários. Tente de novo.". Filtrar (ou Enter) com termo digitado e sem
escolha não filtra e avisa "Escolha um usuário da lista.". A lista é um
`<ul role="listbox">` sobreposto (`absolute`, `bg-popover`) para não empurrar a
grade do filtro; ela fecha quando o foco sai do campo e reabre ao focar, digitar
ou usar as setas, e `aria-controls` só existe com ela aberta. Escolher grava o
**id** no valor do formulário (o filtro segue por id no banco) e o campo, ainda
`combobox` e anunciando "<nome> selecionado.", passa a mostrar o nome só para
leitura (`visualizacao`) com o botão de ícone `X`
"Remover ator" (`ghost`, `icon`); abaixo de `lg` a célula do Ator ocupa duas
colunas da grade, para o nome não ser espremido (320 px e 640–767 px). Ao
remover, ou quando "Filtrar" recusa o termo sem escolha, o foco vai ao campo. As
setas rolam a lista até o item ativo. O campo aceita no máximo 80 caracteres. A lista ignora o `mousedown` para o foco não sair
do campo. O item ativo
leva `bg-accent` mais `ring-2 ring-inset ring-ring` (o fundo sozinho não chega a
3:1), a borda da lista é `border-input` e a mensagem de erro vive dentro da
molécula, ligada ao campo por `aria-invalid` e `aria-describedby`. Não
compartilha a marcação com `BuscaDeCliente` de propósito: aqui há valor escolhido
(campo só de leitura com "Remover ator"), lista sobreposta e erro de formulário,
que a busca de Clientes não tem. O listbox e o teclado comuns saem numa extração
única quando o módulo `busca` trouxer o terceiro combobox.

### Resumo do setor (anéis de status, #36)

**`ResumoSetorSn` / `ResumoSetorLista` (/simples-nacional):**
11 cards fixos (invariante do mapper, ordem garantida por teste) divididos em
dois grupos — "Documentos e DAS" (5) e "Parcelamento" (6) — cada card é um
`Link` inteiro (não botão + link separados) pra
`/clientes/resumo/<bucket>`, que abre a lista filtrada
daquele status como tela própria (não modal, não accordion inline — mesma
razão de qualquer outra navegação do produto: estado via URL, não só client
state). Cada card é um selo circular SVG (anel de progresso, raio 26,
`stroke-linecap: round`, girado -90° pra começar no topo
como um relógio) com a contagem em número grande (`tabular-nums`)
no centro — a cor do traço reusa os tokens semânticos já existentes
(`stroke-primary`/`stroke-success`/`stroke-destructive`/`stroke-muted-foreground`,
mapeados 1:1 com as cores do protótipo aprovado na spec #24), sem introduzir
nenhum token novo. É o primeiro uso visual real do token `success`
(dourado) desde que foi definido — deixa de ser "token sem uso" (ver "O que
ainda não existe" abaixo).

**Grupo Parcelamento (#129):** os 6 cards contam **Clientes** (cada um uma vez por card) e
**não são mutuamente exclusivos** — "Com parcelamento", "Em aberto", "Parcelamento pendente"
(`atencao`), "Pendente em atraso" (`urgente`, a partir do dia 29, depois da última rodada do
job), "Parcelamento interno" e "Parcelamento enviado". O parcelamento interno segue o
mesmo fluxo dos demais (pendente, atraso, enviado); só o destino da guia muda (financeiro, não o
Cliente), e o Cliente nunca o vê. Em fevereiro comum (sem dia 29) o atraso começa no último dia do
mês. O parcelamento interno vai ao
financeiro, não ao Cliente: ele conta em "Com parcelamento", "Em aberto" e "Parcelamento interno",
mas fica fora de "pendente", "em atraso" e "enviado", que medem a entrega ao Cliente. Em fevereiro
comum (sem dia 29) o atraso começa no último dia do mês. A grade do grupo é `2>3` (2×3 no
celular, 3×2 de `sm` em diante): 6 cards em 5 colunas deixariam um órfão. No celular (2 colunas), um grupo
de número ímpar de cards ("Documentos e DAS", 5) faz o último ocupar a linha toda
(`max-sm:last:odd:col-span-2` no item), em vez de ficar sozinho num canto. A definição única vive em
`parcelamentos-do-cliente.ts` e alimenta cards e comparativos; os anéis, por isso, podem somar
mais que o total. As listas `/clientes/resumo/<bucket>` desse grupo trazem sob o título uma
linha que define o que o card conta (texto do mapper, com o dia do atraso vindo da constante do
job) e, em cada Cliente, abaixo da linha-link (nunca dentro dela), os parcelamentos em colunas
alinhadas entre as linhas — código (até 20ch, o excesso quebra), marca "Interno" e selo do mês
(`SeloDeParcelamento`, o mesmo do Editar cliente). As linhas usam
`content-visibility: auto` (o navegador pula layout e pintura do que está fora da tela; por isso o
anel de foco da linha-link é desenhado por dentro, sem ser cortado). A lista não é paginada: com
340 linhas são ~100 KB comprimidos e, simulando 3.400, o layout leva ~75 ms. Rever a paginação se
uma lista passar de alguns milhares de linhas ou de ~300 KB comprimidos.

**Título do card e contagem total via sr-only:** a proporção visual do anel
(fração preenchida do círculo) não tem equivalente textual pra quem usa
leitor de tela — corrigido na revisão impeccable (01/10/2026): cada card
carrega um `<span className="sr-only">` depois do título com
"— N de M clientes", garantindo que o nome acessível do link expresse a
mesma proporção que o anel mostra visualmente, não só a contagem isolada.
Qualquer novo indicador em anel/gráfico futuro reusa esse padrão (contexto
textual completo em sr-only, nunca só o número visível).

**`<h1>` da página, não `<h2>` (01/10/2026):** desde que
"Resumo do setor" ganhou página própria (`/simples-nacional`, decisão
registrada na seção Layout acima), seu título é o heading de nível 1 do
conteúdo da página — corrigido na revisão impeccable (era `<h2>` de
quando ainda vivia embutido em `/` ao lado de outras seções).
`ShellHeader` não tem heading próprio (mostra nome/papel de
sessão, não título de página), então cada página de conteúdo é responsável
pelo próprio `<h1>` — `ResumoSetorListaPage` (drill-down de
bucket) já seguia essa regra desde a implementação original.

**Lista de drill-down (`ResumoSetorLista`):** linhas simples
(`divide-y` + borda, sem o tratamento de card elevado) — empresa em
destaque, CNPJ mascarado abaixo em texto secundário, "Ver cadastro →" como
affordance textual de navegação (não ícone sozinho). A seta vem do átomo `SetaDeAcao`, colada ao
texto da ação e escondida da leitura de tela (`aria-hidden`); as linhas de cliente, de Setor e de pessoa
usam o mesmo átomo. Cada linha leva pra
`/clientes/[id]` (#34, tela de edição/consulta já existente) com
`?voltarPara=` apontando de volta pra própria lista — "Voltar" na
tela de edição retorna pro bucket, não pro resumo geral.

**Comparativos (`ComparativosSn`, #37):** seção abaixo do resumo do setor,
grid `md:grid-cols-2 lg:grid-cols-3` (3 gráficos) — o Líder do SN ganha um 4º
(#65, abaixo) e a grade vira `md:grid-cols-2` (2×2, duas linhas de dois: em
4 colunas os cartões ficavam apertados). O título da seção é `<h2>`
`text-lg font-semibold` (mesmo papel de "Buscar cliente"); o `<h1>` da página
("Resumo do setor") segue o padrão de título de página do app
(`text-xl font-bold tracking-tight text-primary`) — h1 e h2 nunca com o mesmo
tamanho; cada gráfico é um cartão
`rounded-xl border bg-card` (mesma superfície dos cards do resumo, sem
guilhochê) com `role="group"` + título. O DAS é donut SVG (fatias
exclusivas, sem biblioteca de gráfico, anel de fundo `stroke-border`); parcelamento e
Atividade do mês são listas de barras proporcionais ao total de clientes, porque as
situações não se excluem (um donut somaria o mesmo Cliente várias vezes, #129) e ocupa a largura toda
no tablet (`md:col-span-2`). Só tokens existentes: `primary` (enviado),
`destructive` (pendente do DAS), `success` (pronto), `muted-foreground` (sem
movimento/interno). O dourado `success` quer dizer "aguarda ação do escritório": é a tinta de
"Sem documento", "Esperando envio DAS" (a fatia "Pronto" do donut, que precisa de 4 tintas
distintas: verde, vermelho, neutro e dourado) e "Parcelamento pendente". As fatias de parcelamento seguem a escala dos cards
(`cor-de-status.ts`, a mesma do anel): enviado `primary`, pendente `success`
(atenção: ainda dentro do ciclo de envio), "Em atraso" `destructive` (a partir do dia 29)
e interno `muted-foreground` — o vermelho de parcelamento é só do atraso. A cor nunca é o único
canal: toda fatia tem legenda com rótulo e número.

**4º comparativo — "Envio de DAS por Responsável" (#65, só Líder):** barras
proporcionais ao total de clientes, mesmo layout de "Atividade do mês"
(`Barras` recebe a nota como prop; sem `col-span` quando são 4 cartões).
Conta Clientes com DAS **Enviado** por Responsável; "Sem responsável" usa o
tom neutro (`bg-muted-foreground`, mesmo de "Sem movimento"/"Interno"), cada
Funcionário o tom primário. Nome longo trunca com reticências + `title` e o
número fica `shrink-0`. Sem nenhum cliente atribuído: texto "Nenhum cliente
atribuído ainda." no lugar da lista. Funcionário (e Admin) continuam vendo só
os 3 gráficos originais.

**Estado vazio do resumo (#65):** Funcionário sem clientes atribuídos vê o
dashboard normal (cards zerados) mais um aviso neutro,
`text-sm text-muted-foreground` ("Nenhum cliente no resumo ainda. Os clientes
atribuídos a você aparecem aqui.") — a RLS esconde os clientes dos outros, não
há tela de "sem acesso".

**Campos só do sistema e campo travado no cadastro operacional (#108):**

- O DAS "Enviado" e a "Data de envio" vêm da entrega automática, não da digitação.
  "Enviado" só é opção enquanto o DAS **salvo** já está enviado, e então o `Select` fica
  `disabled`. A data é sempre `Input type="date"` com `readOnly` e `disabled`, vazia até o envio.
- Travado é **esmaecido**, como todo campo desativado: `disabled:opacity-50` e cursor
  `not-allowed` padrão de `Input` e `Select`, sem sobrescrita. Vale para Empresa, CNPJ, Regime e
  Responsável (os rótulos têm `htmlFor`), para o DAS já enviado e para a Data de envio. **Decisão de
  21/10/2026, revoga a de manter o travado em cor plena** (`TRAVADO`/`VALORES_LEGIVEIS`, removidos):
  o esmaecimento é o sinal de "não editável". Só o campo que confirma a única escolha possível
  (Papel/Setor do cadastro de usuário, #32) segue em cor plena. `disabled` é decisão do produto: o
  valor segue no formulário, que lê o estado do React Hook Form; o custo é o campo sair da
  tabulação e do leitor de tela.
- Como o esmaecido não diz *por que* o campo está travado, cada campo do sistema traz uma nota
  (`ajuda`, ligada por `aria-describedby`): "Definido pelo sistema." no DAS enviado e "Preenchida
  pelo sistema quando o DAS é enviado." na data, o que também explica por que ela está vazia antes
  do envio.
- Na visualização ("Visualizar cadastro operacional") o `fieldset disabled` esmaece todos os campos
  (e o salvar em andamento também esmaece, sem distinção). Não há "Adicionar contato" nem "Remover
  contato" (`onRemover` do `LinhaDeContato` é opcional). Checkbox desativado segue no cinza do
  navegador, mas marcado e desmarcado se distinguem.
- O formulário vem oculto (`rc-oculto-ate-hidratar`) no servidor e na hidratação
  (`useSyncExternalStore`): os campos não controlados só recebem os valores no cliente, e sem isso
  apareceriam "Não definido" e `dd/mm/aaaa` no lugar do dado por um instante. Se o React nunca
  hidratar (script que falhou), a classe revela o formulário após 3 s, em vez de deixá-lo invisível.
  Medido em build de produção (rede de 1,6 Mbps com 150 ms, CPU 4× mais lenta, 8 execuções
  intercaladas): com e sem a ocultação o formulário aparece no mesmo tempo, dentro da variação
  (cache frio 2,54 s contra 2,62 s; quente 0,93 s contra 0,94 s), e o LCP não muda.

**Campo Responsável no cadastro operacional (#65):** fica no cabeçalho de
identidade do formulário, não no fim — a linha Empresa · CNPJ · Regime ·
Responsável é uma grade `grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.2fr_1.2fr_2fr]`
(Empresa e Responsável mais largos pra nomes longos; Regime e CNPJ sem cortar o texto). Os 3 primeiros são `Input`
`disabled readOnly`; o Responsável é o único editável dessa linha, por isso o
bloco deixou de ser um `fieldset disabled` (cada campo carrega o próprio
`disabled`). Líder do SN vê um `Select` ("Sem responsável" + Funcionários do
SN); quem só visualiza (Funcionário, Admin, outros Setores) vê um `Input`
desabilitado com o nome — "Sem responsável" sem atribuição, "Responsável de
outro setor" quando a RLS esconde o perfil. A lista de Funcionários é
carregada **só quando o Select recebe foco** (React Query, `enabled` ligado
no `onFocus`); antes disso só o Responsável atual está nas opções. Estados:
"Carregando…" como `<option disabled>`; falha de carga vira
`FieldError` ("Não foi possível carregar a lista de Funcionários.") com botão
ghost "Tentar de novo" ao lado (nunca só uma opção desabilitada, que não tem
saída). Salvar grava o cadastro e depois a atribuição; se só a segunda
falhar, a mensagem diz que os dados foram salvos
("Os dados foram salvos, mas não foi possível atribuir o Responsável. …") e
reenviar repete só a atribuição.

**Rótulos de Setor/Regime:** slugs do banco nunca aparecem como texto de UI;
o rótulo do Setor vem por props (`rotulosDeSetor`, lido do módulo `setores`; `rotuloDoSetor` em `shared/kernel/setores.ts`) e o do Regime de `REGIME_LABEL`.
`ThemeToggle` mostra o ícone do tema de destino (sol no dark, lua no light).

### Aba RH e cadastro do Cliente no RH (#213)

**Aba "RH" do `ShellNav`:** um chip como os demais Setores, com a rota vinda de
`ROTA_POR_SETOR` (`shared/kernel/setores.ts`, o mesmo mapa que decide o destino
de "/" para quem tem dashboard próprio); Setor sem tela segue desabilitado.

**`ResumoSetorLista` / `ResumoSetorListaPage` atendem SN e RH:** a lista de
drill-down e a tela são as mesmas; a página do Setor só informa a rota-base
(`/clientes/resumo` ou `/rh/resumo`) e o destino do "Voltar".

**`ComparativosRh`:** um único gráfico, "Clientes por Responsável", em
`BarrasDeFatias` (as mesmas barras do 4º comparativo do SN), só para o Líder;
o Funcionário do RH vê o resumo sem o acompanhamento dos colegas.

**`EditarCadastroRhForm`:** o RH abre em `/clientes/[id]` a mesma tela "Editar
cadastro operacional" do SN, com os dados do RH: o cabeçalho (empresa e CNPJ, sem o
Regime), o Responsável do RH e o acompanhamento do mês acima do formulário, e no
formulário os contatos, as observações gerais do RH e o cartão do documento
contratual (só leitura). O que é do SN (DAS, atividade do mês, forma de envio) não
aparece; a lista de Parcelamentos é a do SN (`ParcelamentosDoCadastro`, com a leitura do PDF e as guias da parcela), só com os do RH (#216). Edita o Responsável do RH do Cliente, o
Líder do RH e o Admin; quem não edita vê a tela em leitura.

### RH: acompanhamento mensal (#214, #215)

O desenho segue o do SN: o dashboard do RH é uma grade de cards (`ResumoDoSetor`, um card por
Serviço com os Clientes que faltam, mais "Tudo concluído"); o acompanhamento do Cliente fica no
cadastro dele, em campos como o DAS do SN; o drill-down reusa `ListaDeClientes`. Nenhum desenho
próprio do RH além do que está abaixo.

**Rotas:** `/rh` (dashboard e comparativos), `/rh/resumo/[bucket]` (lista de um card),
`/rh/funcionarios` (acompanhamento dos funcionários, Líder e Admin), `/rh/funcionarios/[id]` e
`/rh/funcionarios/[id]/[servico]` (detalhe e lista de um Serviço), `/rh/servicos` (lista de Serviços,
só o Líder) e `/clientes/[id]` (cadastro do Cliente no RH, com o acompanhamento do mês).

**`NavegacaoDeMes` (molécula):** "Mês anterior", o mês e "Próximo mês", em `nav` com
`aria-label="Mês do acompanhamento"`. Só texto e seta, sem botão: o link ativo é `primary`
semibold; o avanço do mês corrente fica apagado (`muted-foreground`), sem link, e o leitor de tela
ouve "indisponível: este é o mês corrente" (a cor carrega o estado, o texto dá o motivo). O mês
fica no centro mesmo sem próximo; no celular vai para a linha de cima. Com `destaque`, é o
cabeçalho de um cartão: faixa `bg-muted/50` com borda e o mês em `text-lg`. Dois usos: no
acompanhamento dos funcionários (sem destaque, solto sobre a página) e na folha de ponto (o cartão),
com destaque. O cadastro do Cliente não a usa: mostra sempre o mês corrente, como o DAS do SN.

**Acompanhamento do mês no cadastro do Cliente (`AcompanhamentoDoClienteRh`):** um `Select` por
Serviço, numa grade `1>2>4` com o `Label` em cima, como os campos do SN. O estado muda a cor do
campo, nunca só ela: concluído em `success` (borda e fundo suaves), "Não se aplica" em borda
tracejada e `muted`, pendente sem tratamento. Serviço que não aceita troca (o Holerite, do sistema)
fica desabilitado e o motivo vai para o leitor de tela; um motivo que vale o cartão todo (cliente
sem Responsável) aparece como texto de apoio visível. Erro vira `AvisoDeStatus` com ícone.

**`AcompanhamentoDosFuncionarios` (organismo, `/rh/funcionarios`):** a visão do Líder e do Admin, de cima
para baixo: `NavegacaoDeMes` solta; o cartão "Pontos por funcionário" (uma barra por Funcionário, o
nome é link para o detalhe, "x de y" à direita, e a nota de que um ponto é um Cliente com todos os
serviços concluídos); o cartão "Clientes que faltam por serviço" (`Tabela` com o Funcionário na
coluna fixa e um número por serviço, cada um um link para a lista das empresas); e a seção "Sem
responsável" com `ListaDeClientes`. Cada seção só aparece se tem o que mostrar.

**`DetalheDoFuncionarioRh` (organismo, `/rh/funcionarios/[id]`):** o detalhe de um Funcionário. Título
"nome: x% em mês (pontos de atribuídos)"; "Pendente por serviço" (um `h3` por serviço, com a
contagem, e `ListaDeClientes` abaixo); o cartão "Evolução" (o percentual de cada mês anterior, um
por linha); e "Mais atrasados" (os Clientes e há quantos meses pendem, no `detalhes` do
`ListaDeClientes`). Estado vazio dito em texto ("Tudo concluído neste mês.", "Sem meses anteriores
para comparar.", "Nenhum cliente atrasado.").

**`ResponsavelSomenteLeitura`:** o mesmo campo "Responsável" do SN em `Input` desabilitado, para
quem não atribui (Funcionário, Admin).

**`ObservacoesDoRh`:** só na tela completa do Admin, que vê o SN e o RH. É a seção "RH" abaixo do
formulário do SN, com o `Textarea` e o botão "Salvar observações do RH" próprios: salva à parte,
sem tocar nos dados do SN. O RH no cadastro dele usa o campo dentro do `EditarCadastroRhForm`.

**Menu de configuração do Setor:** a engrenagem no extremo direito do `ShellNav`, só para quem
configura o Setor (o Líder do RH, com "Serviços do acompanhamento"); sem itens, sem engrenagem.
`MenuSuspenso` (`ui/`, porque precisa de evento) é um `<details>` nativo: abre pelo botão, fecha
pelo botão, com Esc (o foco volta ao botão) ou ao navegar; não fecha ao clicar fora. O botão tem
36 px (44 px em toque) e o nome vem do `rotulo`, já que o ícone é o único conteúdo visível.

**`ServicosDoAcompanhamento`:** em `/rh/servicos`, os Serviços numa lista em moldura (um por
linha, em `ListaComDivisores`, com "Renomear" e "Desativar"), o formulário "Novo serviço" abaixo.
Desativar pede confirmação na própria linha (`ConfirmacaoEmLinha`: a pergunta, "Confirmar" destrutivo
e "Cancelar" com o foco, o gesto seguro); o erro da ação vem em `AvisoDeStatus`. O Holerite, do
sistema, não tem ação.

**Folha de ponto do RH (`/rh/folha-de-ponto/[clienteId]`):** abre pela lista dos clientes do RH
(`ListaDeClientes` com a ação "Abrir folha →") e empilha o `QuadroDeFuncionarios` e o `CartaoDePonto`,
na largura `cadastro` e sem a barra de Setores, como a edição do cadastro operacional: cada bloco é
um cartão com a moldura guilhochê (`rc-guilloche-frame rounded-lg border border-border bg-card p-5
shadow-sm`) e os campos seguem o formulário (rótulo visível por campo, `CampoDeTexto`, malha `1>2>4`).

**`QuadroDeFuncionarios` (organismo):** os empregados do Cliente como botões de link (o escolhido em
`default`, os demais em `outline`), com selos de texto ao lado ("comissionado", "inativo", "sem movimento
no mês"); o padrão de comissionados do Cliente; o formulário "Novo empregado" e o "Corrigir" do
escolhido, na malha `1>2>4` (Nome em 2 colunas, a marca "comissionado" nas outras 2 e uma Jornada
`type="time"` por dia, de domingo a sábado), com a `NotaDeObrigatorio` no cartão e o botão em tamanho
padrão; "Sem movimento no mês" e "Inativar empregado" ao fim. O escolhido leva `aria-current`. O erro do cadastro aparece abaixo do formulário "Novo empregado",
ligado ao campo Nome, e o formulário só é limpo no sucesso. Em leitura (Líder, Admin ou outro
Responsável) só a lista e os dados aparecem, sem formulário nem botão de escrita.

A tela do quadro abre com a `NavegacaoDeMes` em destaque (Mês anterior, o mês, Próximo mês; sem próximo no mês corrente), logo acima do formulário de leitura: o mês de referência da leitura é o que se vê, e trocá-lo não exige mexer na URL.

**`LeituraDeCartao` (organismo):** formulário "Ler foto do cartão de ponto", num `CartaoDaTela` acima do
`QuadroDeFuncionarios` (só o Responsável do RH o recebe): `NotaDeObrigatorio`, o texto de apoio (a foto vira o
cartão da quinzena, não é guardada, confira depois), o `CampoDeOpcoes` "Quinzena" na malha `1>2>4` e o
`CampoDeArquivo` (JPEG ou PNG de até 4 MB, dito antes de escolher). O botão "Ler cartão" usa `aria-disabled` enquanto
lê ("Lendo o cartão…") e o foco não sai dele; o erro da foto (falta ou mais de 4 MB) vai no próprio `CampoDeArquivo` (`aria-invalid` e `FieldError`) e a falha
da leitura mostra o `AvisoDeStatus` de erro mandando digitar à mão, preservando a foto escolhida; o sucesso mostra o resumo ("Erick (cadastrado no quadro): 3 dias lidos, 1 falta anotada.
Confira o cartão.") em `AvisoDeStatus` de sucesso e limpa a foto sem remontar o formulário (o foco fica no botão). Sem tela de confirmação.

**`PainelModal` (molécula):** a casca dos painéis modais: um `<dialog>` (`SUPERFICIE_DE_PAINEL`, `w-[min(92vw,32rem)]`,
`max-h-[80dvh]`, `closedby="any"`: o Container o abre com `showModal`, foco preso, Esc e clique no véu fecham) com uma
linha de cabeçalho (título `subtitulo` em `h2` que nomeia o diálogo, e o botão fechar "X" fantasma, redondo, com nome
acessível pedido) e o corpo como filhos, que trazem o próprio espaçamento e rolagem. Use em qualquer painel que abra sobre
a tela (hoje o sino de avisos e a leitura de atestado); não use para confirmação curta, que é `ConfirmacaoEmLinha`.

**`LeituraDeAtestado` (organismo):** o botão de contorno "Ler atestado" no rodapé do `CartaoDePonto` (à esquerda do
"Salvar", só quando o cartão é editável) que abre um `PainelModal` com o título "Ler atestado ou declaração". O corpo tem o
texto de apoio (de quem são os dias, o que cada documento abona, que o nome precisa ser o do empregado e o cartão do mês
estar iniciado, que foto e CID não são guardados), um `CampoDeArquivo` (JPEG ou PNG de até 4 MB) e os botões "Abonar pelo
atestado" (`aria-disabled` e "Lendo o atestado…" enquanto lê) e "Cancelar" (`destructive`, como no trio de formulário). Sucesso fecha a modal, recarrega a planilha e mostra o resumo ("1 dia abonado pelo
atestado. Confira o cartão.") no rodapé do cartão; erro (foto, nome que não confere, nada a abonar, leitura que falhou) mantém a
modal aberta com o motivo (no campo, se for da foto; senão em `AvisoDeStatus` de erro) e a planilha fica como estava.

**`CartaoDePonto` (organismo):** o cartão de um empregado no mês inteiro, de cima para baixo: título, Empresa e
Período, `NavegacaoDeMes` com `destaque`, um aviso de apoio quando só se lê, a tabela (um dia por linha,
`LinhaDoCartaoDePonto`), a barra de ações da tabela (Salvar, Limpar, Cancelar) e a `TotalizacaoDoPonto`. Ver
"Cartão de ponto: tabela no desenho da planilha" abaixo.

**`LinhaDoCartaoDePonto` (molécula):** um dia do cartão como linha da `Tabela`. Fora da edição os horários ficam
`readOnly` e a ação da linha é um só botão de ícone, o lápis ("Editar seg 16/11"). Em edição os campos destravam
e as ações viram dois botões de ícone: ✓ Salvar ("Salvar seg 16/11") e ✕ Cancelar ("Cancelar edição de seg
16/11"), que descarta o digitado e devolve a linha ao estado de antes, com o lápis de volta.

**`TotalizacaoDoPonto` (molécula):** a Totalização como lista de definição numa grade `2>4`: rótulo em
`apoio` e valor em `subtitulo` (horas como "8h45", dias como "1 dia"). Só mostra, nunca recebe digitação.

**Convenção coletiva do RH (`/rh/folha-de-ponto/[clienteId]/convencao`):** abre pelo link "Convenção
coletiva →" no topo da Folha de ponto e empilha, na largura `cadastro` e sem a barra de Setores (como a
Folha de ponto), o `HistoricoDeConvencoes`, o `EnvioDeConvencao` (só Líder do RH e Admin), as
`RegrasAplicadas` da convenção escolhida e os `AjustesDoClienteNaConvencao`, cada um num `CartaoDaTela`
(molécula: a `Pilha` com a moldura guilhochê, para a page só passar o conteúdo), como os blocos da edição do
cadastro operacional.

**`HistoricoDeConvencoes` (organismo):** as convenções do Cliente como botões de link ("Sindicato ·
vigência"; a que está em tela em `default` e com `aria-current`, as demais em `outline`), com o nome do
arquivo e a data do envio em `nota`. A de vigência mais recente vem primeiro; as anteriores seguem
guardadas e cada uma abre as suas regras (`?convencao=`). Sem convenção, o texto convida a enviar (quem
pode) ou diz quem envia (quem só lê).

**`EnvioDeConvencao` (organismo):** formulário "Enviar ou renovar a convenção" com um campo só, o `CampoDeArquivo` (PDF de até 4 MB, dito
antes de escolher): o sindicato e a vigência saem do PDF, na leitura, e não se digitam (sem `NotaDeObrigatorio`). Enquanto lê, o botão fica desabilitado e diz "Lendo a convenção…" (a extração roda uma vez,
no envio); todo erro vai no próprio `CampoDeArquivo` (`aria-invalid` e `aria-describedby`) e leva o foco a ele, o formulário fica `aria-busy` e só é limpo no sucesso. Quem só lê não
o recebe.

**`RegrasAplicadas` (organismo):** a tela de leitura das regras: uma `Tabela` com um parâmetro por linha
(o rótulo fixo à esquerda) e as colunas "Na convenção", "Na legislação", "Diferença" e "Cláusula" (a
cláusula e o trecho citado entre aspas, em `nota`). O que a convenção não trouxe, ou o domínio recusou,
fica "Não aplicada" em `apoio`, com "vale a legislação" na diferença e, se o modelo chegou a propô-lo, o
motivo da recusa ("Recusada: …"). Nunca recebe digitação: não há aprovação manual.

**`AjustesDoClienteNaConvencao` (organismo):** os interruptores do Cliente (`CaixaDeMarcacao` "Banco de
horas", desligado por padrão, e "Trabalho aos domingos") e, só havendo mais de uma convenção, um
`CampoSelect` por empregado ativo com o sindicato que ele segue ("Sem escolha (a única do cliente)" é o
vazio). Cada mudança grava na hora, com "Salvando…" em `nota` (`role="status"`) enquanto grava e alvos de marcação de 44 px. Quem não é o Responsável do RH do Cliente vê tudo desabilitado e a
nota "Só o Responsável do RH deste cliente altera estes ajustes".

**`ListaDeClientes` (molécula):** a lista de drill-down: `ListaComDivisores` com `LinhaDeCliente`
(empresa em destaque, CNPJ mascarado, "Ver cadastro →" ou a `acao` da tela, como "Abrir folha →") e `detalhes` opcional por Cliente (ex.:
"3 meses", os selos de Parcelamento do SN). Cada linha usa `content-visibility: auto`, para as listas
de centenas de Clientes. É a única lista de empresas do sistema: as do SN e do RH
(`ResumoSetorLista`), as de um Serviço que falta e as do detalhe do Funcionário a usam; não montar a
linha à mão.

**`CelulaDeTabela`, `CabecalhoDeColuna` e `Tabela`:** ganharam `fixa` (primeira coluna `sticky`,
nomeia a linha com `<th scope="row">`), `numerica` (à direita, também no cabeçalho), `legenda`
(`<caption class="sr-only">`, e a região rolável ganha nome e foco para rolar com o teclado) e
`semMoldura` (dentro de um cartão, que já tem a borda). O cabeçalho da tabela passou a `bg-muted`.

**Nota de campos obrigatórios:** `NotaDeObrigatorio` é sempre o primeiro bloco do formulário,
antes do mês e do cabeçalho; só aparece para quem edita.

**Cadastro do RH e cadastro do SN:** os dois montam o cartão pelo mesmo organismo
(`CartaoDoCadastro`: moldura guilhochê, nota de obrigatórios, mês, cabeçalho com Responsável,
acompanhamento, campos, ações, erro e sucesso); só os campos do meio mudam. Um terceiro cadastro
(outro Setor) reusa o cartão em vez de copiar o formulário.

**`FalhaDeCarga`:** aviso de erro lido pelo leitor de tela e o link "Tentar
novamente" para a própria rota. O `<h1>` da tela de falha diz o que houve
("Não foi possível carregar o cliente"), não só o nome da tela.

### Lista de usuários do Admin (#58)

`/admin/usuarios` (só Admin) lista usuários ativos e as desativações pendentes (`UsuariosLista` +
`LinhaDeUsuario`, `ListaComDivisores` sem fundo de cartão, o desenho de `SetoresLista`), sem ação nas linhas: a descrição do cabeçalho
aponta a tela Funcionários e Líderes. `ShellHeader` tem o link "Usuários" (ícone `Users`, rótulo oculto
abaixo de `sm`). Falha ao ler a lista mostra `FalhaDeCarga`, com o título dizendo o que houve.

### Sem responsável: card e lista (#417)

- **Card** no resumo do Simples Nacional e do RH (Líder do Setor e Admin), no grupo "Responsáveis", com o mesmo
  `CartaoDeResumo`: anel em tom de atenção só quando a contagem é maior que zero. Falha na contagem vira uma
  linha `role="alert"` e o resumo segue.
- **Lista** (`…/resumo/sem-responsavel`, `ResumoSetorLista`): empresa, CNPJ e, sob cada linha, "Sem responsável
  desde" e "Retirado por" (`<dl>`, data curta, "—" para quem nunca teve). A linha abre o cadastro. Acima de uma
  página, "Anterior", "Página x de y" e "Próxima".

### Faixa "Cliente sem Responsável" no cadastro (#418)

`FaixaSemResponsavel`: uma linha de atenção (`AvisoDeStatus` `atencao` sobre `muted`) logo acima do seletor de
Responsável. O Líder vê "Cliente sem Responsável neste Setor", e ela some quando o Responsável é salvo. O Admin,
que não atribui, vê uma por Setor em que falta ("… no Setor Contábil", `FaixasSemResponsavel`).

### Funcionários e Líderes e tela da pessoa (#406)

- **Tela** (`/administrativo/funcionarios`, `PessoasLista`): aberta pelo botão da home do ADM. Numa grade `1>2>4`, a busca
  "Buscar por nome" (duas colunas) e os filtros "Setor" e "Situação" (`CampoSelect`); abaixo, a contagem em
  apoio (`role="status"`, "Nenhuma pessoa encontrada." quando vazia) e a lista, o desenho de `SetoresLista`:
  `ListaComDivisores` sem fundo de cartão e "Ver pessoa →" à direita, depois do selo. A linha inteira é o link da
  tela da pessoa; desativado tem o nome atenuado e o selo "Desativado". O Admin não vê o botão Setores na home.
- **Tela da pessoa** (`/administrativo/funcionarios/[id]`, `TelaDaPessoa`, largura `conta`, a de Meu perfil):
  voltar, nome no título, `DadosEmLista` (o `<dl>` rótulo apagado e valor em negrito, o mesmo de Meu perfil) com
  E-mail, Papel, Setor e Situação e, separada por linha, a seção "Ações" (`h2` com texto de apoio, como "Trocar
  senha"). Não tem Salvar nem foto. Só aparecem as ações que a matriz permite; sem nenhuma, "Você não tem
  ações sobre esta pessoa."
- **Ações** (`ConfirmacaoEmModal` sobre o `PainelModal`): "Promover" `default` (verde), "Rebaixar" `outline`,
  "Desativar" `destructive`, e o confirmar repete a variante ("Confirmar: promover"). O erro aparece dentro do
  modal, que continua aberto, e descreve o botão de confirmar (`aria-describedby`). Desativar mostra as contagens (`ContagensDoBloqueio`, só números, sem nomes) e,
  para Líder, "O Setor ficará sem Líder ativo."; sem as contagens, o confirmar fica `aria-disabled`.
  Desativação pendente troca o rótulo por "Concluir desativação".
- **Foco e anúncio**: cancelar devolve o foco ao botão que abriu (`<dialog>` nativo); no sucesso o modal fecha,
  a mensagem vai para a região `role="status"` e o foco para o grupo "Ações sobre a pessoa"
  (`ListaComAnuncio` com `rotulo`), porque o botão clicado pode sumir.

### Fichas: lista e assistente da abertura (#455)

- **Entrada.** `SecaoDeFormularios` mora na tela inicial do Admin (`/`), na do Societário (`/societario`) e no resumo do ADM
  (`/administrativo`), abaixo da busca de Cliente, só para quem a política deixa ver Ficha: título "Formulários", à
  direita o `ghost` "Abrir formulários" e embaixo as filas. O `ShellHeader` não tem item de formulários e a barra dos
  Setores não ganha chip.
- **Lista** (`/admin/formularios`, `FichasPage`, largura `conteudo`): título "Formulários" e, à direita, o link `ghost` `sm` com "+"
  (`AcaoDeNovaFicha`, "Novo formulário de abertura", só para quem cria). `ListaDeFichas`:
  filtros "Tipo" e "Estado" (`CampoSelect`, grade `1>2>4`), a contagem em `role="status"` e a lista no desenho de
  `ListaDeClientes` (`LinhaDeFicha` sobre o esqueleto `LinhaDeLista`, o mesmo de `LinhaDeSetor`: nome em destaque, tipo e data de atualização em apoio, selo do estado e "Abrir →").
- **Assistente** (`/admin/formularios/[id]`, `FichaPage` sobre `FichaTemplate`): em `lg`, trilha de passos de 16 rem à esquerda e o
  passo à direita na largura `cadastro` (`max-w-4xl`); abaixo de `lg` a trilha vai acima. Sem wizard modal e sem botão
  "Salvar": o rascunho é salvo ao trocar de passo.
- **Trilha** (`TrilhaDePassos`, `PassoDaTrilha`): cada passo é um botão `ghost` com o `IndicadorDePendencia` (círculo
  vermelho "Falta preencher" ou marca verde "Sem pendência", sempre com texto para leitor de tela); o passo atual leva
  `aria-current="step"` e fundo `bg-accent`. Navegação livre em qualquer ordem. O passo Valores só aparece para quem o vê.
- **Passos** (`PassoEmpresa`, `PassoEndereco`, `PassoImovel`, `PassoContatos`, `PassoSocios`, `PassoValores`): o
  formulário padrão do cadastro, um `CartaoDoPasso` (`MOLDURA_DO_CARTAO`, `NotaDeObrigatorio` no topo, título e apoio) com
  `CampoDeTexto` na malha `1>2>4`. A empresa tem três opções de razão social por preferência (só a primeira
  obrigatória), data, Regime e porte. No endereço, o CEP busca ao sair do campo ou pelo botão "Buscar CEP"; se a consulta
  falhar, um aviso diz para preencher à mão e os campos seguem editáveis. Contatos e sócios são listas repetíveis (`ListaRepetivel`: "+ Adicionar
  contato", "+ Adicionar sócio", lixeira por linha); `EspacadorDeRotulo` alinha o botão de ação à linha dos campos.
- **Atividade e Documentos** (`PassoAtividade`, `PassoDocumentos`): o mesmo `CartaoDoPasso` sem colunas. Na Atividade, a busca
  por descrição ou CNAE lista `ResultadoDeAtividade` (descrição em destaque, CNAE e `EtiquetaDeEnquadramento` com Regime, Anexo,
  Fator R, Principal e Secundária, as duas últimas também nos resultados da busca já escolhidos; o enquadramento é sugestão, nunca decisão) com "Definir como principal" e "Adicionar como secundária"
  em contorno e "Remover" destrutivo; "Fechar busca" (ghost, ao lado do rótulo, só com termo) e a tecla Esc limpam o termo e recolhem os resultados sem mexer nas escolhidas. Os documentos de cada sócio (RG e CPF, certidão, título, comprovante, CNH) são anexados no passo Sócios, num grupo "Documentos de <nome>" abaixo da lista; o passo Documentos fica só com os da empresa, "Outros" e o certificado. Cada grupo é um `GrupoDeDocumentos` (título h3 e a lista de linhas, com os campos de "Outros" como filhos). Nos Documentos, cada `LinhaDeDocumento` mostra o rótulo, "Anexado: nome · versão · tamanho · data" ou
  "Pendente", o `BotaoDeArquivo` ("Anexar" ou "Anexar nova versão") e a lixeira destrutiva; `HistoricoDeVersoes` lista as
  versões anteriores em texto de apoio. `EtiquetaDeEnquadramento` e `SeloDeSituacao` são o mesmo chip neutro (pílula com
  borda, fundo `muted`, texto `muted-foreground`, sempre com texto): o primeiro rotula o enquadramento fiscal, o segundo a
  situação do Cliente na busca ("Inativo", "Inicia em dd/mm"), sem cor própria para não competir com os estados de sucesso e falha.
- **Navegação** (`NavegacaoDoPasso`): "Anterior" em contorno e "Próximo" na cor primária; a validação não trava o Próximo.
  "Salvando o rascunho…" vai numa região `role="status"`.
- **Revisão** (último passo da trilha, na mesma tela do assistente: troca o cartão do passo pelas pendências e o
  "Próximo" pelo "Enviar ao Admin"): `PendenciasDaFicha` lista por passo o que falta, cada item com "Ir para o passo"; sem
  pendência mostra "Nada pendente.". "O formulário foi enviado." só aparece logo depois de enviar. Quem não envia abre no passo Empresa. O "Enviar ao Admin" ("Enviar ao ADM" quando quem envia é o Admin; primário) fica na
  `NavegacaoDoPasso`, inativo (`aria-disabled`) sem o nome, a data e o Regime; o erro do envio aparece acima dos
  botões. Enviada, a Ficha fica só para leitura (campos desabilitados, sem o botão de enviar). `LinhaDoTempoDaFicha` mostra, abaixo do passo, cada evento com autor
  e data.
- **Providências** (#465): não aparecem dentro do assistente da Ficha, nem para Admin e ADM. O Societário verifica o
  formulário e só depois abre "Providenciar" (`ProvidenciarPage`, largura `cadastro`, com "Ver formulário" `ghost` à
  direita do título). A tela é um `FormularioDeProvidencias`: um `CartaoDaTela` com os grupos "Travam a conclusão" e
  "Podem ficar para depois", cada providência num `CamposDeProvidencia` (nome em h3, `PrazoDaProvidencia`, Estado, Data,
  Responsável, o campo do valor só nas que guardam, o Setor que tem o acesso só na de acesso a portal e Observação de
  500), o aviso "Não coloque senha nem dados de acesso nas observações." no topo e rodapé "Salvar" verde e "Cancelar"
  vermelho. Quando falta alguma obrigatória, `AvisoDeStatus` `atencao` lista os nomes acima do cartão ("Faltam para
  concluir: ..."). `PrazoDaProvidencia`: "Vence em N dias", "Vence hoje" ou, vencida, "Venceu em dd/mm/aaaa" em texto
  destrutivo sobre fundo tingido (prazo some quando cumprida). No cadastro do Cliente a leitura é `ProvidenciasDaFicha`:
  listas com divisores de `LinhaDeProvidencia` e o link "Providenciar" à direita do título.
- **Documentos do Cliente** (#487, `DocumentosDoCliente`, num `CartaoDaTela` do cadastro do Cliente, antes das
  providências): reaproveita `GrupoDeDocumentos` e `LinhaDeDocumento` do passo Documentos da Ficha, agora com
  "Abrir" (link assinado, em outra aba) na versão atual. Só aparecem as categorias que o ator lê (há documento) ou que
  ele pode anexar: quem só lê vê a linha sem o botão de anexar ("Sem documento" quando falta); Líder e Responsável de
  outro Setor veem só contrato social, alterações e cartão CNPJ. Anexar de novo é "Anexar nova versão": a versão
  anterior fica em "Versões anteriores" e nada tem botão de remover. "Outros" pede o nome antes de anexar e só aparece
  para quem pode. O erro da região vai em `AvisoDeStatus` `erro`. Sem documento e sem direito de anexar, a região
  some.
- **Alteração de Cliente** (#482): no cadastro do Cliente, um aviso sem cartão (texto à esquerda, botão à direita) com `AvisoDeAbrirAlteracao` ("Abrir formulário de
  alteração", contorno; só Admin, ADM e Societário) explica que empresa, CNPJ, e-mail, endereço, atividades, sócios,
  valores e Regime só mudam por formulário; o formulário dos dados (`DadosDoClienteForm`) fica em `somenteLeitura`, sem
  Salvar nem Cancelar. O assistente da alteração parte pré-preenchido, sem imóvel, contatos e documentos, sem a data
  de início e com o Regime só de leitura. Acima do passo, `RevisaoDaAlteracao` ("O que muda no Cliente") lista só os
  campos alterados em `LinhaDeDiferenca`, em colunas Campo | Atual | Proposto (empilhadas e com "Atual:"/"Proposto:" para
  leitor de tela em tela estreita); valor vazio aparece como "Não informado" e, sem diferença, "Nada foi alterado
  ainda.". Se o Cliente mudou desde a abertura, `AvisoDeStatus` `erro` avisa que não dá para concluir e o link "Abrir o
  Cliente" leva a abrir outro formulário.
- **Transferência recebida** (#478): "Novo formulário de transferência" fica ao lado do de abertura
  (`AcaoDeNovaFicha`) e leva a `/admin/formularios/nova-transferencia`, onde `NovaTransferencia` (cartão com
  `CampoDeCnpj`, obrigatório, e "Abrir formulário") cria a Ficha já com o CNPJ. CNPJ de Cliente ou de outra Ficha
  mostra a recusa no campo e o atalho "Abrir o Cliente" ou "Abrir o outro formulário" (Cliente inativo manda abrir a
  Ficha de alteração). No assistente, o passo Empresa vira `PassoTransferencia`: CNPJ só de leitura no topo,
  `SugestaoDaConsulta` ("Dados da consulta do CNPJ em dd/mm. Confira e corrija o que estiver diferente.", ou "A consulta
  do CNPJ não preencheu os dados. Preencha à mão." quando a consulta falhou), os dados da consulta em campos editáveis (porte, nome fantasia, telefone e e-mail vêm de `CamposComunsDaEmpresa`,
  a mesma molécula do passo Empresa da abertura) e
  os obrigatórios "Escritório antigo" e "Início da responsabilidade" (data passada ou futura); a Revisão cobra só o
  que a transferência exige para enviar. O Societário conclui no mesmo formulário de CNPJ, que aqui só confere o CNPJ
  ("Concluir a transferência"). Na seção Documentos do cadastro do Cliente, a alteração contratual se anexa por `AnexarAlteracaoContratualDoCliente` (número sugerido e editável, data obrigatória e não futura, e o botão de arquivo). No cadastro do Cliente, `OrigemDoCliente` (`CartaoDaTela` acima das providências, só
  quando há origem gravada) lista a origem, o escritório antigo e o início da responsabilidade.
- **Nova ficha** (`/admin/formularios/nova`): o mesmo assistente sem Ficha gravada; o primeiro salvar cria o rascunho.
- **Cabeçalho da Ficha:** largura `ficha` (até a soma da trilha e do formulário, para título e ações terminarem
  onde o cartão termina); ao lado do título, a `Etiqueta` com a etapa (Rascunho, Preenchido pelo prospect, Confirmado etc.).
- **Barra de ações** (#461, `AcoesDaFicha`, acima do passo): sem cartão, com os botões à direita (e, para quem verifica, o texto
  que os apresenta à esquerda); o motivo da devolução e o erro são avisos soltos. Sem nada disso fica só para leitor
  de tela, até a primeira transição; depois dela a situação fica visível e recebe o foco. Devolvido, quem não corrige (Admin, Societário) vê o motivo e o aviso de que está com o ADM, sem passos; o
  ADM recebe no sino "Formulário devolvido: motivo", e o Admin também quando a devolução vem do Societário. Traz "Confirmação delegada a <nome>",
  o motivo da devolução em `AvisoDeStatus` `atencao`, o erro da ação e só os botões que o papel e o estado permitem. "Confirmar" ("Confirmar agora" no rascunho do próprio Admin) é
  primário; "Enviar ao ADM" (Admin que preencheu; aí o botão de enviar da Revisão some), "Delegar" e "Revogar delegação" em
  contorno; "Devolver" destrutivo. Devolver abre um modal com o motivo obrigatório; "Delegar" abre
  `PainelDeDelegacao` (select dos Líderes do ADM e do Societário, carregado ao abrir). Depois de uma transição o foco
  vai para a situação, porque o botão clicado pode sumir. A linha do tempo mostra o motivo da devolução e o nome de
  quem recebeu ou perdeu a delegação.
- **Conclusão** (#463, `ConclusaoDaFicha`, num `CartaoDaTela` abaixo das providências na tela Providenciar, só na Ficha confirmada
  e verificada e para quem conclui; "Concluir" grava antes as providências editadas; na transferência e na alteração o
  CNPJ vem do formulário, só para leitura):
  "Concluir a abertura" com `CampoDeCnpj` obrigatório e o botão primário "Concluir" (`aria-disabled` com o CNPJ
  incompleto). CNPJ já usado mostra o erro com o atalho para o Cliente ou para a outra Ficha. Concluída, o bloco troca
  o formulário pelo aviso de sucesso, que recebe o foco, e por "Abrir o Cliente".
- **Link de formulário** (#473, `LinkDoProspect`, na linha do título, no rascunho, para Admin e ADM): um só botão
  `ghost`. Sem link ativo é "Link de formulário" e o clique gera e já copia o endereço. Com link ativo vira "Revogar
  link", em `text-destructive` com ícone de lixeira, e pede confirmação num `ConfirmacaoEmModal` (sem botão próprio: quem abre é o do link); se a cópia
  falha, o endereço aparece inteiro e selecionável abaixo do aviso. À esquerda ficam o endereço (texto que copia ao clicar, visível
  até revogar ou enviar) e a `Etiqueta` "Ativo"; a validade vem embaixo do botão. Com o prospect, a trilha e os
  campos somem e fica só o aviso.
- **Cartão clicável** (`CARTAO_CLICAVEL`, `lib/moldura-do-cartao.ts`, par do `MOLDURA_DO_CARTAO`): a casca de todo cartão
  que é um link inteiro (`CardDeContagem`, `CartaoDeResumo`): `rounded-xl`, borda e `bg-card`, e no hover a borda vai a
  `ring` e o fundo a `accent/50`. O `MOLDURA_DO_CARTAO` é só do cartão de conteúdo, que não é link.
- **Filas** (#461, `FilasDeFichas` e `CardDeContagem`, dentro de `SecaoDeFormularios`, nas telas iniciais): o ADM vê
  "Para completar" (em complemento do ADM e preenchido pelo prospect), o Admin, "Aguardando confirmação", os dois veem
  "Devolvidos" e "Confirmados", e o Societário, um card de pendentes por tipo ("Aberturas pendentes", "Transferências pendentes", "Alterações
  pendentes", "Baixas pendentes"), cuja lista traz "Verificar" e "Providenciar" (travado até verificar) em cada linha. O card é um link para `/admin/formularios?fila=…`; lá, `FilaEscolhida` nomeia a fila, "Ver todos os formulários" volta à lista inteira e o filtro de Estado só oferece os estados dela.

### Dashboard do Societário (#467)

- **Tela** (`/societario`, `SocietarioPage` sobre `TelaDeTrabalhoTemplate`, largura `conteudo`): título "Societário", a busca de Cliente, o resumo (h2 só para leitor de tela: os cards e o link "Ver providências em aberto") e a `SecaoDeFormularios`; é a tela inicial do Setor e o Admin também abre. A lista vive em `/societario/providencias`. Se o resumo falha ao carregar, a busca e os formulários continuam. Sem efeito de movimento: é tela de trabalho.
- **Cards** (`FilasDeFichas` com `rotulo="Resumo do Societário"`, sobre `CardDeContagem`, na malha `1>2>4`): "Formulários para concluir" (leva à lista de formulários filtrada, também para o Admin), "Providências vencidas" e "Vencem em 7 dias" (levam a `/societario/providencias?filtro=…`); o Líder do Societário ganha o quarto, "Pedidos de cancelamento a anuir". O número vai à direita do rótulo, em tabulares; zero aparece como 0, sem esconder o card.
- **Lista** (`ProvidenciasEmAberto`, em `ListaComDivisores`, uma linha por empresa): nome, `Etiqueta` do tipo e, em vermelho e com ícone de alerta (não só cor), "N vencidas"; embaixo, cada providência com o prazo à direita ("Venceu em dd/mm/aaaa" em vermelho, "sem prazo" para as postergadas do Cliente) e "(pode ficar para depois)" nas que não travam. "Providenciar" é o botão de contorno da linha. Com filtro, o título vira o do card e "Ver todas as providências" tira o filtro; "Anterior" e "Próxima" paginam de 10 em 10 empresas, sem estado no cliente (a URL guarda filtro e página).

### Tela do Cliente para o Societário

- **Peças:** a página `ClienteDoSocietarioPage` monta o organismo `DadosDoClienteDoSocietario` (CNPJ, Regime e documento contratual; na falha de carga, `FalhaDeCarga` com "Tentar novamente") e as seções da Ficha. A consulta lê só empresa, CNPJ e Regime.
- **Sem cadastro operacional:** o Societário cuida da situação do Cliente junto ao governo. Ao escolher um Cliente na busca vai a `/clientes/[id]`, com a empresa no título, um `CartaoDaTela` com CNPJ, Regime e o documento contratual, e depois a origem, as ações de formulário (alteração, baixa, reativação), os documentos e as providências.

### Baixa e reativação do Cliente (#485)

- **Onde**: na tela do Cliente, junto do aviso "Abrir formulário de alteração" (mesma faixa de ação, sem cartão próprio), para quem abre formulário de baixa (Admin, ADM e Societário).
- **Abrir Ficha de baixa** (`AberturaDeBaixa`, `ConfirmacaoEmModal`, botão vermelho porque encerra a responsabilidade): campos Fim da responsabilidade (data) e Motivo, obrigatórios; Escritório que assume, Contato e Telefone, opcionais. O botão de confirmar fica `aria-disabled` até haver data e motivo; ao confirmar cria a Ficha, grava o passo `baixa` e leva à Ficha.
- **Reativar** (`ReativacaoDoCliente`, `BotaoNeutro`): só com a baixa feita. Se a data de fim já passou, o texto diz quando terminou a responsabilidade e que o Responsável não volta, e o botão é "Reativar"; se é futura, a empresa segue ativa e o botão é "Cancelar baixa". Os dois abrem a Ficha de alteração com o fim da responsabilidade já apagado.
- **Ficha de baixa**: a tela mostra só o resumo (`DadosEmLista`: empresa, fim, motivo, escritório e contato); sem trilha de passos nem edição pós-criação (para corrigir, cancela-se e abre-se outra).

### Cancelamento da Ficha (#471)

- **Barra de ações** (`AcoesDaFicha`): "Cancelar formulário" (Admin e ADM, antes da confirmação), "Pedir cancelamento" (depois dela e antes do ponto sem volta; o botão some depois) e, para o Líder do Societário com pedido pendente, "Anuir cancelamento" e "Negar". Todas são destrutivas (vermelho) e, menos "Anuir", abrem `ConfirmacaoEmModal` com o motivo ou a justificativa obrigatórios (o confirmar fica `aria-disabled` até haver texto). O pedido pendente aparece como `AvisoDeStatus` de atenção: "Pedido de cancelamento de {quem}: {justificativa}".

### Ficha pública do prospect (#475)

- **Tela** (`/ficha/[token]`, `PublicoTemplate`): sem cabeçalho, menu, sino nem links; "Rigoni Contabilidade" e o
  título em uma coluna `max-w-2xl`, desenhada primeiro para o celular. `noindex`, `no-store`, sem referrer e sem
  moldura.
- **Antes de qualquer campo**, `ConsentimentoLgpd`: finalidade, dados, retenção, quem vê e direitos, a declaração de
  autorização dos sócios (`CaixaDeMarcacao`) e "Concordo e quero preencher" (`aria-disabled` sem a declaração).
- **Passos**, um por vez, com "Passo N de 8" e a `NavegacaoDoPasso`: `PassoIdentificacao` (nome e contato) e os
  organismos da Ficha interna sem os campos do escritório (Regime, CEP com busca, imóvel, valores, certificado,
  enquadramento da atividade). O rascunho é salvo ao trocar de passo e o foco vai para o passo novo.
- **Fim**: `RecebidoDoProspect` depois do envio; `LinkIndisponivel` quando o link expirou, foi revogado ou não existe.

### Conversa do Atendimento (#49)

Desenho de chat (WhatsApp/Messenger), decisão do usuário (2026-10-08):

- **Balões** (`MensagemBalao`): cliente à esquerda, `bg-card` com borda e a
  ponta no canto superior esquerdo; Funcionário à direita em `bg-primary`;
  URA à direita em `bg-accent`. O balão do cliente mostra o nome do Contato
  e, abaixo, `CNPJ 00.000.000/0000-00` ou "CNPJ não definido"; o do
  atendente mostra nome e Setor. A hora fica dentro do balão, no canto
  inferior direito, em `text-xs`.
- **Lista de mensagens** (`ListaDeMensagens`): um rolador `role="log"`
  (`aria-label="Conversa"`) em `flex-col-reverse` com o `<ol>` cronológico
  dentro — o navegador mantém a rolagem no fim (nas últimas conversas) sem
  JavaScript, o DOM segue a ordem de leitura e o leitor de tela anuncia a
  mensagem nova. Rolar para cima para ler o histórico não é puxado de volta
  quando chega mensagem nova. Balões sem sombra; a hora do balão do
  Funcionário usa `opacity-90` (contraste ≥ 4,5:1 nos dois temas).
- **Histórico anterior**: a conversa carrega só as mensagens mais recentes;
  "Ver mensagens anteriores" (`BotaoDeLink`, 44 px, sublinhado) fica no topo da lista,
  vira "Carregando…" enquanto busca e some quando não há mais. A falha aparece como
  `AvisoDeStatus` de erro logo abaixo do botão, sem derrubar o que já está na tela. O
  histórico aberto continua na tela quando a conversa se atualiza; uma resposta atrasada
  que não encaixa na janela atual é descartada e o botão segue disponível.
- **Envio não confirmado**: a mensagem do Funcionário que o provedor ainda não
  aceitou (ou recusou) mostra "Envio não confirmado ·" em `font-semibold` antes da hora,
  no próprio balão, sem trocar a cor dele: o texto e o anexo continuam visíveis e a
  mensagem não conta como resposta. O estado vem do texto, não da cor.
- **Reação do escritório** (#84): o balão do cliente tem, fora dele à direita
  (`left-full`, largura reservada no `max-w`), o botão `ghost` redondo de 28 px
  "Reagir à mensagem de <nome>" (mesmo `SeletorDeEmoji`, `compacto`). O glifo
  fica em 28 px, mas a área de toque é de 44 px (`before:-inset-2`): o alvo
  cresce sem engordar o balão. O painel
  "Emojis da reação" é `fixed` posicionado pelo botão (não é cortado pelo rolador)
  e fecha com Esc, clique fora ou rolagem. A reação aparece como pílula de emoji
  abaixo do texto em `text-base` (`role="img"`, "Reação do escritório: 👍");
  escolher o mesmo emoji remove. Se a reação falhar, o erro (`role="alert"`)
  aparece **abaixo** do rolador, não dentro dele: em `flex-col-reverse` o que
  vem depois do `<ol>` ficaria no topo, fora de vista.
- **Campo de resposta** (`CompositorDeMensagem`): `Textarea` arredondado +
  botão redondo de enviar (placeholder "Escreva aqui"; o nome acessível vem
  do rótulo oculto "Mensagem ao cliente"). Enter envia, Shift+Enter quebra a linha (Enter de composição, IME ou
  teclado de celular, não envia; o Safari entrega esse Enter com `isComposing` falso e
  `keyCode` 229, por isso os dois são checados); o campo só esvazia quando o envio dá certo (se falhar, o texto fica). À esquerda do
  campo, o botão redondo `ghost` "Inserir emoji" (`SeletorDeEmoji`, #78) abre um
  painel acima dele. Com recentes (até 8, por navegador) o painel mostra só a
  linha "Recentes" e o botão "Ver todos os emojis"; sem recentes, ou depois do
  "ver todos", as categorias Rostos, Gestos, Objetos e Símbolos. Cada emoji é um
  botão de 44 px com nome acessível; a linha de recentes quebra em duas
  quando não cabe. Escolher insere na posição do cursor e devolve o foco ao campo; Esc
  (de qualquer foco) e clique fora fecham. O limite de 4096 conta caracteres como o
  WhatsApp (emoji vale 1), por isso o campo não usa `maxLength`.
- **Anexos** (#79): o clipe (`BotaoDeAnexo`, 44 px) fica à esquerda do emoji; o arquivo
  escolhido vira `PreviaDeAnexo` acima do campo (miniatura ou ícone, nome, tamanho,
  remover; "Enviando…" com `role="status"` durante o envio) e o texto passa a ser a
  legenda. No balão, imagem é miniatura de 160 px (caixa fixa, sem salto de layout)
  que abre num diálogo nativo (`popover`): faixa própria no topo com "Baixar" e
  "Fechar imagem" (44 px cada, fora da foto, que fica com teto `90dvh − 5rem`), e a
  imagem ampliada com `alt=""` porque o diálogo já se chama "Imagem ampliada: nome".
  O véu é o token `overlay` (`backdrop:bg-overlay`). Arquivo é uma linha com ícone, nome
  (trunca, `title` com o inteiro), tamanho e as ações "Visualizar" e "Baixar":
  PDF e TXT abrem numa aba; Word e Excel abrem num painel `popover` com a prévia
  lida no navegador (Word num iframe `sandbox=""`; planilha como tabela com o nome
  em `caption` e no máximo 500 linhas, "Mostrando as primeiras N linhas"). O Word
  fica em fundo branco (`#fff`) nos dois temas, de propósito: é papel, a única
  superfície fora dos tokens. Como o iframe é `sandbox=""` e não herda o CSS da
  página, o documento leva um estilo próprio (`system-ui` 15px, texto `#1c1917`,
  bordas de tabela `#d6d3d1`): exceção consciente à regra de Roboto única, porque
  o conteúdo é do cliente e não faz parte da interface. Carregando é `role="status"`; falha diz para fechar e
  usar Baixar; planilha ou documento sem conteúdo têm aviso próprio; a leitura tem
  teto de 30 s e um clique repetido não baixa duas vezes. Arquivo de áudio não
  tem "Baixar": só o player. Arrastar um arquivo sobre a conversa acende a moldura
  de guilhochê (`SobreposicaoDeSoltar`, "Solte para anexar", entrada de 180 ms só
  com `motion-safe:`) e sobre o campo, um anel `primary`; é só enfeite de mouse, o
  caminho por teclado é o clipe. Texto e link arrastados não acendem nada.
  No celular (abaixo de `sm`) o campo ocupa a linha toda e clipe, emoji e enviar
  ficam numa linha própria abaixo, com enviar à direita; de `sm` em diante, tudo
  numa linha só.
- **Áudio** (#80): o microfone (`BotaoDeMicrofone`, 44 px) fica entre o emoji e o
  enviar; sem suporte (navegador sem gravação, página sem HTTPS) fica `disabled`,
  com o motivo escrito abaixo do campo e ligado ao botão por `aria-describedby`.
  Gravando, a `BarraDeGravacao` ocupa o lugar do campo: lixeira (cancelar) à
  esquerda, ponto `destructive` que pulsa só com `motion-safe:` e o cronômetro
  `mm:ss` em numerais tabulares, e enviar à direita, que recebe o foco (Enter envia,
  Esc cancela; a dica de teclado some em telas sem hover). A nota abaixo é
  `role="status"`, montada uma vez, para o início ser anunciado sem narrar o
  cronômetro. No limite (5 min ou 10 MB) o ponto fica cinza e a nota explica; ao
  sair da barra o foco volta ao microfone. No balão, o áudio é o player nativo
  (`PlayerDeAudio`, 44 px, largura mínima de 12 rem) com play, progresso e duração.
- **Painel de ações** (`PainelDeAcoes`, à direita, 19 rem; 22 rem em `2xl`):
  compacto. Serviços "Contrato social", "Guia de imposto", "Guia de
  parcelamento" e "CND" em botões `sm` numa grade de duas colunas (o contrato,
  quando o Cliente não o tem, fica `disabled` com a frase "Contrato social não
  cadastrado." visível, não só em `title`; todos ficam `disabled` enquanto um
  envio está em andamento); alteração contratual em **seletor** de largura
  total com o botão abaixo (para o rótulo "Alteração nº N - data" caber nos
  19 rem); Setor de destino em seletor + botão na mesma linha; resumo da
  transferência em `Textarea` baixo. Em janela baixa o painel
  rola por dentro. Transferido, o painel troca tudo por um aviso e a tela
  sai da conversa.
- **Contato do cliente** (`PainelDeContatoUra`, entre os serviços e a transferência, separado por
  `border-t`): só para o dono do Atendimento da Recepção cujo número a URA não achou como contato. Fechado,
  é a frase "Este número não é contato de nenhum Cliente." e o botão cheio "Cadastrar como contato deste
  Cliente". Abre em dois passos no próprio painel, porque o CNPJ da URA é só sugestão: (1) campo "CNPJ do
  Cliente" já preenchido com o CNPJ que a URA colheu (a ajuda "Sugerido pela URA. Confira antes de
  cadastrar." só aparece com sugestão) e "Buscar Cliente"; (2) a linha "Cliente: empresa · CNPJ" com
  "Trocar Cliente" em contorno, "Nome" obrigatório, "E-mail (opcional)" com a ajuda do WhatsApp do
  atendimento (que não se edita) e "Cadastrar contato". Cada passo traz "Cancelar" em `destructive`. O foco
  vai ao campo do passo que abre (o botão que o abriu sumiu), volta ao "Cadastrar como contato deste
  Cliente" ao cancelar e vai ao aviso ao concluir (`tabIndex` -1, só por código), e o botão ocupado fica
  `aria-disabled`. "Trocar Cliente" devolve o CNPJ que acabou de ser confirmado, sem a ajuda da URA. O
  resultado é um `AvisoDeStatus` `legivel` (14 px, a Recepção age em cima dele): criado e "já é o contato X"
  em sucesso e concluem (o botão some); número de outro Cliente e e-mail repetido em erro, com o formulário
  aberto para trocar o Cliente. Só o erro que é do campo o marca `aria-invalid`: o do CNPJ na busca e o de
  e-mail repetido no e-mail; "número de outro Cliente" não é de campo nenhum.
- **Encerrar atendimento** (no fim do `PainelDeAcoes`, separado por `border-t`):
  botão `outline`; o primeiro clique só abre a confirmação (`role="alertdialog"`
  com o aviso de que o cliente será avisado) com "Confirmar encerramento"
  em `destructive` e "Cancelar" (que recebe o foco ao abrir, pois o botão que
  pediu a confirmação some). A pergunta descreve o diálogo (`aria-describedby`)
  e, enquanto encerra, "Cancelar" fica `aria-disabled` (não `disabled`), sem
  perder o foco. Encerrar não tem volta.
- **Aviso de status** (`AvisoDeStatus`): feedback de envio/transferência no
  painel e no campo de resposta. Segue "Indicadores de estado": ícone
  (`AlertCircle`/`CheckCircle2`) + texto + cor, erro em `destructive` e sucesso
  em `primary` (nunca `success`, o dourado do selo "em dia").

### Telas de aviso e carregamento

`TelaDeAvisoPage` (erro inesperado em `app/error.tsx`, rota inexistente em `app/not-found.tsx`) reaproveita o
`EntradaTemplate` do login: marca, subtítulo que diz o que houve, um `AvisoDeStatus` de erro em `text-sm`
(ícone + texto, `role="alert"`), as ações e um rodapé. O erro nunca mostra `error.message`; oferece "Tentar de
novo" e "Ir para o início". `CarregandoPage` (`app/loading.tsx`) é um `role="status"` com spinner
`motion-safe` e "Carregando…"; só aparece depois de 250 ms (`animate-carregando`, um atraso de opacidade sem
movimento, por isso sem `motion-safe:`), para a navegação rápida não piscar.

### Tela Atendimento (#162)

A tela em que a equipe assume e conduz Atendimentos, sem trocar de rota: duas abas sobrepostas
("Em espera" e "Em atendimento"), o chat no centro e as ações à direita. Substituiu o Dock de Atendimentos e a rota própria da conversa (#168). O aviso sonoro é da tela (`useSomDaLista`, os mesmos dois tons: Atendimento novo
na espera ou cliente que escreve de novo numa conversa não aberta; a primeira leitura é silenciosa). Modo Operate: cor só para ação e estado, tudo em tokens.

- **Abas** (`AbasDeAtendimento`, molécula genérica no valor da aba): `role="tablist"`, aba ativa com
  `border-b-2 border-primary text-primary`, inativas `text-muted-foreground`. O contador é uma pílula
  `bg-primary text-primary-foreground text-xs` que **some em zero** (em "Em espera", os clientes na
  espera; em "Em atendimento", só as conversas em que o cliente escreveu por último); é `aria-hidden` e o leitor
  de tela ouve o contador por extenso no nome da aba ("Em espera, 2 clientes"; "Em atendimento, 1 cliente aguardando"). Teclado no padrão ARIA: só a ativa
  entra no Tab (`tabIndex` 0/-1); ← → movem o foco e já ativam, dando a volta; Home/End vão às pontas.
- **Contador no menu** (`ShellNav`, #163): o link "Atendimento" ganha uma pílula `bg-destructive
  text-destructive-foreground text-xs` com a espera do Setor + as conversas com o cliente aguardando;
  some em zero, vira `99+` acima de 99, é `aria-hidden` e o link ganha o nome "Atendimento, 3
  pendentes" (`aria-label`, com o número inteiro). Cor própria porque o link da tela ativa já é
  `primary` e a pílula `primary` sumiria nele: ali ela ganha um anel de 2 px `card` que a separa do
  fundo; nos demais links o anel tem a cor da própria pílula (sem aro no hover). Lê as mesmas
  consultas do aviso global e da tela (sem leitura nova; o Admin, sem Setor próprio, vê zero).
  Quando o contador **cresce**, uma região `sr-only role="status"` dentro do `nav` (montada desde o
  início, mesmo vazia) lê "Atendimento: 3 pendentes." — a primeira leitura é silenciosa, diminuir não
  é novidade e, na tela Atendimento, quem anuncia é a própria tela (região da lista).
- **Card de espera** (`CardDeEspera`): o card inteiro é o botão de assumir (`rounded-lg border
  bg-card px-3 py-2`, `hover:bg-accent`). Mostra Contato (`destaque`), empresa (`apoio`), origem
  (`nota`, só em Atendimento transferido: "Transferido de Financeiro por Fulano"), resumo
  (`nota`, até duas linhas com reticências, `line-clamp-2 break-words`: é o que decide quem assumir)
  e, à direita, ícone de relógio com o tempo de espera em `tabular-nums` (mm:ss, h:mm:ss a
  partir de 1h; o texto muda a cada segundo, por isso `suppressHydrationWarning`) e, abaixo dele, o
  verbo "Assumir" (`text-sm font-medium text-primary`, "Assumindo…" enquanto grava; `aria-hidden`,
  pois o nome acessível já o diz) só no card que o usuário assume. O nome
  acessível é "Assumir o atendimento de" + Contato + empresa (`aria-labelledby`); origem, resumo e espera
  entram como descrição (`aria-describedby`), nunca um `aria-label` que os esconda. Dirigido a outro
  usuário: só informa "Dirigido a outro usuário", com borda tracejada e sem fundo de cartão para não
  parecer clicável (um tom de fundo some no tema escuro; a borda vale nos dois). **Para Líder e Admin
  (supervisão, #165)** o mesmo card vira botão de *leitura*: mantém a borda tracejada (não confunde
  com o que assume), ganha o ícone de olho e a nota "Dirigido a outro usuário · só leitura", e o
  nome acessível passa a "Ler o atendimento de"; abre a conversa sem assumir. O Admin, que não tem
  Setor próprio e não assume, lê também a espera comum do Setor: a nota é "Espera do Setor · só
  leitura" (o prop `dirigido` do card escolhe entre as duas notas; #168). A espera vem em ordem de antiguidade. Todo controle da tela
  (abas, cards, "Voltar à lista", "Ir para as ações") usa o anel de foco do sistema: `outline-none
  focus-visible:ring-2 ring-ring ring-offset-2`.
- **Card de conversa** (`CardDeConversa`): mesmo molde, ícone de mensagem; a conversa aberta ganha
  `border-primary bg-accent` e `aria-current`; o cliente aguardando resposta ganha a bolinha
  `destructive` (e "nova mensagem" só para leitor de tela) e a prévia em `font-medium`.
- **Lista** (`ListaDeAtendimento` + `PainelDeEspera`/`PainelDeEmAtendimento`): o Admin escolhe o Setor
  num `CampoSelect` no topo; os demais veem o próprio. **Equipe (supervisão, #165):** Líder do Setor e
  Admin veem, na aba "Em atendimento", uma segunda lista, "Da equipe (somente leitura)", com os
  Atendimentos dos outros no Setor; cada card mostra o dono primeiro ("Com Caio · Mercado") para o
  nome não ser cortado. As duas listas ganham título visível (`rotuloDeSecao`, `h2`, como os painéis de ação) só quando as duas
  existem. A equipe só é lida com a aba "Em atendimento" ativa (polling de 15 s) e, enquanto carrega
  ou se a leitura falha, a seção não aparece (a falha acende o aviso de lista indisponível): nunca um
  "ninguém em atendimento" falso. "Atendimento já assumido por outra pessoa."
  aparece em `role="alert"` (`alerta`) e **some sozinho em 8 s** ou ao trocar de aba; o card some da
  espera na releitura. Uma região `sr-only role="status"` anuncia "Novo cliente em espera. Total na
  espera: N." para quem usa leitor de tela (a primeira leitura é silenciosa; quem sai não conta). A mesma região avisa "[Contato] escreveu." quando
  o cliente escreve de novo numa conversa que não está aberta (a que o usuário lê não é anunciada), e
  um aviso igual ao anterior ganha um espaço sem quebra no fim para o leitor de tela reanunciar.
- **Chat** (`PainelDoChat`): quatro estados: `vazio` ("Escolha um atendimento para conversar.", só em
  tela larga), `abrindo` (`status`), `erro` (`alert`) e `pronto` (cabeçalho, mensagens e compositor
  da conversa). Em tela estreita o topo traz "← Voltar à lista" e, só com ações
  disponíveis, "Ir para as ações ↓" (âncora para o painel de ações, id `acoes-do-atendimento`).
  **Leitura de supervisão (#165):** quando Líder ou Admin abre a conversa de outro, o compositor dá
  lugar a `AvisoDeLeitura` (`role="status"`, borda tracejada, ícone de olho: "Leitura de supervisão.
  Só quem assumiu o atendimento responde."), e o painel de ações mantém só o Encerrar, sem o divisor
  de seção solto no topo; serviços e transferência não aparecem. A regra vem do servidor
  (`podeAtender`), a tela só obedece.
- **Foco**: ao abrir uma conversa (inclui assumir) o foco vai para o painel do chat, uma vez por
  conversa; ao fechá-la (voltar, encerrar, transferir) volta para a região da lista. Sem isso o card
  que some deixaria o foco no `<body>`. O destino é a região (`tabIndex={-1}`), não o campo de
  resposta, para não abrir o teclado do celular sem pedido.
- **Estrutura** (`AtendimentoTemplate`): os slots (`lista`, `chat`, `acoes`) ficam em wrappers
  `contents` abaixo de `lg`, para que cada View decida se aparece (a lista se esconde com a conversa
  aberta, o chat com `vazio`) sem deixar linha vazia na grade. A `page` (Server) monta o template;
  a aba ativa e a conversa aberta ficam num store local da tela (Zustand), dividido por três
  Containers pequenos (lista, chat, ações).

### Superfície de painel nativo

Os quatro painéis que abrem sobre um véu (imagem ampliada, prévia de documento, anexar alteração e
modal do sino de Avisos) partilham o casco visual: `rounded-xl` (raio maior que o dos cartões),
`border-border`, fundo `background`, texto `foreground` e véu `overlay` (`backdrop:bg-overlay`),
centralizados (`m-auto`). Vive em `SUPERFICIE_DE_PAINEL`
(`src/presentation/lib/superficie-de-painel.ts`); cada painel soma o próprio tamanho, rolagem e
padding. O mecanismo não é partilhado de propósito: três usam `popover="auto"` (sem foco preso) e
o sino usa `<dialog>` modal, porque pede atenção do usuário (ver "Sino de Notificações").
Painel novo sobre véu parte desta constante em vez de repetir as classes.

### Sino de Notificações (#143)

Primeiro item da linha de ações do `ShellHeader`, em toda tela autenticada, para todos os papéis (o Admin só
recebe as notificações da Ficha, então o sino dele só traz essas). Botão redondo de 48 px (`size-12`, maior que o alvo
padrão de 44 px), ícone `Bell` de 24 px. Sem notificação não vista: contorno `input`, fundo transparente.
Com algum: preenchido `primary` com `primary-foreground`, e um selo `destructive` (borda de 2 px na
cor do fundo) no canto superior direito com o contador, `99+` acima de 99. O selo é decorativo
(`aria-hidden`); o nome acessível do botão traz a quantidade ("Notificações, 3 não vistas").
Cor nunca é o único sinal: contador e nome acessível acompanham.

O sino abre direto um modal de verdade (`<dialog>` aberto com `showModal()`, véu `overlay`,
`w-[min(92vw,32rem)]`, rolagem interna): foco preso, resto da página inerte, Esc e clique no véu
fecham, e o foco volta ao sino. Exceção deliberada ao `popover` dos outros painéis (imagem, prévia,
anexar): a notificação pede atenção do usuário, e o `popover` deixava o Tab sair para a página atrás do
véu. O Container abre e fecha o `<dialog>` (a View só recebe props). Sem página `/avisos`. Cada notificação é um botão de 44 px (o de alteração traz o nº no título, "Nova Alteração contratual nº 3", para duas do mesmo Cliente não parecerem iguais; sem nº, "Nova Alteração contratual"): não
visto em destaque (`bg-accent`, `font-medium`, contorno `primary` e um ponto `primary` de 10 px antes do texto, com "novo" só para leitor de tela; sem barra lateral grossa); visto
esmaecido (`muted-foreground`, sem fundo, contorno `input` para o limite do alvo passar de 3:1 no tema claro) com o selo "visto" em texto. "Carregar mais" (`outline`)
fecha a lista de 30 em 30. Abrir o modal não marca nada: só o clique na notificação marca como vista,
fecha o modal e navega ao destino do aviso: as de Cliente a `/clientes/[id]` (a de nova alteração, a `/clientes/[id]?alteracao=N`,
que destaca o botão do documento, ver "Destaque ao chegar por aviso"), as da Ficha a `/admin/formularios/[id]` e a de
prazo de providência a `/societario/providencias`. O texto da notificação aparece inteiro, sem corte por linhas. A de Novo cliente traz o cabeçalho (com o Regime) como título e os dados da empresa numa segunda linha, no estilo de nota. Contador por polling de 30 s e a cada navegação, sem som.

Robustez: uma região `status` visualmente oculta anuncia "N notificação(ões) não vista(s)"
só quando o contador sobe depois da primeira leitura da tela (o foco não passa pelo sino durante o polling; o nome do botão já traz a contagem de quem acabou de chegar); o modal se nomeia pelo
título (`aria-labelledby`) e abre com o foco no "Fechar notificações" (primeiro item focável); erro de leitura mostra
o alerta com "Tentar de novo" e mantém a lista que já estava na tela.

## Estados e motion

- Loading do formulário de login: label muda para "Entrando…" e um
  `Loader2` gira (`motion-safe:animate-spin`) — o estado real (texto +
  `disabled`) não depende da animação, então `prefers-reduced-motion` apenas
  remove o giro sem perder informação. O cadastro de Líder/Funcionário e a
  troca de senha (#31) seguem o mesmo padrão ("Cadastrando…" /
  "Trocando…").
- Movimento reduzido (`prefers-reduced-motion: reduce`, `globals.css`): a animação de entrada da
  lista (`animate-arraste-entrada`) some e toda transição cai para `0.01ms`, então hover e
  `aria-expanded` mudam na hora, sem perder o estado. O giro do spinner fica: é o único sinal de que
  algo está carregando. `animate-carregando` não entra: é o atraso anti-flash do carregamento (`step-end`,
  250 ms), não movimento, e zerá-lo traria o flash de volta.
- Erro de servidor: bloco com borda/ícone `destructive`, `role="alert"`.
- Pular para o conteúdo (`LinkParaOConteudo`, átomo): primeiro link da tela de trabalho e da tela
  Atendimento, invisível (`sr-only`) até receber foco do teclado; com foco, aparece fixo no canto
  superior esquerdo (`bg-primary`, contorno de foco) e leva ao `<main id={ID_DO_CONTEUDO}>`. Use
  nos templates de página com navegação antes do conteúdo; não use em telas sem menu (login). O
  `<main>` leva `tabIndex={-1}` e `outline-none`: só recebe foco por código, ao ativar o link, e não
  é controle interativo.
- Atendimento: `<h1>` somente para leitor de tela (`Texto variante="somenteLeitor"`), porque o título
  visível é a fila e a tela não tem outro heading de nível 1.
- Sucesso de salvar no cadastro operacional: `role="status"` (anunciado por
  leitor de tela, ao contrário de um `<p>` mudo).
- Alvos de toque: **todo controle** (`Input`, `Select`, `FileInput`, `Button` em todos os tamanhos)
  tem 36 px (32 px no `sm`) com mouse e sobe para 44 px em aparelho de toque (`pointer-coarse:h-11`;
  `pointer-coarse:min-h-11` no "Voltar" e nas abas do shell). **Decisão de 21/10/2026, revisa os
  44 px fixos anteriores**: controles de 44 px em tela de mouse deixavam o formulário largo e
  alto demais. Com mouse o piso é de 24 px (WCAG 2.5.8): o "Voltar" tem `min-h-6`.
- Aviso sonoro: só quando há novidade (Atendimento novo ou cliente escreveu
  de novo; resposta nossa ou da URA e a primeira leitura da tela são
  silenciosas). Navegadores bloqueiam som antes do primeiro clique/tecla da
  página; até lá o aviso é mudo, sem erro.

### Documentos contratuais (decisões de 21/10/2026; #33, #108, #138–#141)

Estas decisões revisam registros anteriores deste arquivo (larguras de 80%/90%, controles de 44 px
fixos, campo travado em cor plena, diálogo e lista das alterações); onde há conflito, vale esta seção.

- **Dica de formato no campo de arquivo**: o `FileInput` aceita `dica` ("PDF ou DOCX"), uma linha
  `text-xs` sob "ou clique para selecionar", para o formato ser dito antes de escolher e não só no erro. As instruções
  e a dica ficam `aria-hidden` (o rótulo do campo já o nomeia); só o nome do arquivo escolhido entra no
  nome acessível, por ser o estado.
- **Falha da Server Action**: rejeição vira mensagem pela causa (`TypeError` = sem conexão;
  demais = erro inesperado, com o erro completo no console). O texto "verifique a conexão" não é mais o padrão
  para tudo.
- **Documento contratual (#140)**: cartão fixo no formulário de editar Cliente, **sem diálogo e sem
  seletor** (revisa o diálogo com "Escolher documento"): ícone, "Contrato social e alterações", o
  documento mais recente (alteração de maior nº, ou o contrato social) e o botão verde
  (`default`) "Abrir em nova aba", que abre o arquivo no primeiro clique. Enquanto carrega, reserva
  `min-h-20`. As alterações antigas não têm lista na tela. O nome acessível do botão começa pelo
  texto visível e acrescenta o documento ("Abrir em nova aba: Alteração nº 2 - 01/03/2026"), para o
  comando de voz acionar pelo que se lê (WCAG 2.5.3).
- **Destaque ao chegar por aviso (#144)**: quem chega por um aviso de nova alteração
  (`/clientes/[id]?alteracao=N`) vê o cartão com **a alteração do aviso**, não a mais recente, e o
  botão "Abrir em nova aba" chega **em foco** (o Container foca por `ref`, e tenta a cada quadro até pegar: o formulário fica `visibility: hidden` até hidratar e o foco num elemento oculto não faz nada; desiste se o usuário já foi para outro controle) e com anel `ring` de 4 px com
  deslocamento de 2 px na cor do fundo (`focus:ring-4 focus:ring-ring focus:ring-offset-2
  focus:ring-offset-background focus-visible:ring-4`), **só enquanto o botão tem foco**: some ao sair
  dele, e vale também para o foco por script depois de um clique de mouse (que não casa
  `:focus-visible`). O anel é um sinal de forma, não só de cor. No celular (390 px) o botão desce para
  a linha de baixo do cartão em vez de espremer o rótulo (coluna do documento com base de 12rem).
  Enquanto o arquivo abre, o botão fica `aria-disabled` (não `disabled`, como no encerramento): mostra
  "Abrindo…" esmaecido, não reabre e **mantém o foco**; um `ref` no hook barra o segundo clique do
  mesmo quadro.
  Ao chegar por aviso, o botão ganha `aria-describedby` para um texto só de leitor de tela ("Esta é a
  alteração do aviso que você abriu."): o foco vai ao botão e o leitor lê o nome e, depois, de onde se
  chegou. Sem aviso, não há descrição. O destaque só
  vale quando o nº existe entre os documentos: nº ausente, inválido (só inteiro positivo conta) ou
  inexistente abre a de maior nº, sem foco nem anel. O aviso de novo Cliente leva ao formulário sem
  parâmetro, logo sem destaque.
- **Anexar alteração (#141)**: botão `outline` "Anexar alteração" (só Admin e ADM) no mesmo cartão, ao
  lado de "Abrir em nova aba"; sem documento algum, aparece sozinho. **Não existe mais a seção
  "Alterações contratuais" abaixo do formulário** (revisa o #141); ficam só o diálogo de anexar
  (fora do `<form>`, para não aninhar formulários, ligado ao botão pelo id do painel) e a
  confirmação depois de anexar ("Alteração nº N anexada."), que aparece **acima do formulário**, colada
  ao cartão do documento que fica no topo dele (antes ficava abaixo, fora da vista). O contêiner do
  diálogo é `display: contents`, para o diálogo fechado não abrir vão acima do formulário.
- **Busca de Cliente por papel**: o Admin, o ADM, o RH e o Societário (Líder e Funcionário), ao
  escolher um resultado, vão à tela própria `/clientes/[id]` ("Anexar alteração" só aparece ali, para
  o Admin e o ADM); os demais Líderes e Funcionários continuam no painel embutido na busca.
- **Rótulo em campo desativado (harden, axe)**: Empresa, CNPJ e Regime da edição têm `id` e o
  `Label` com `htmlFor` (`cabecalho-empresa`, `cabecalho-cnpj`, `cabecalho-regime`). Campo desativado
  sem rótulo associado é lido como "campo de edição" sem nome; o `title` não substitui o rótulo. Medido com
  o axe-core em claro e escuro: sem violações na edição nem no diálogo de anexar.
- **Campos longos e telas estreitas (harden)**: Empresa desativada traz o nome inteiro em `title`
  (o campo trunca); "Atividade do mês" quebra de linha em vez de vazar a 320 px. Medido em 320 px e
  1440 px com nome de empresa de 250+ caracteres e emoji: sem rolagem horizontal no cadastro nem na
  edição.
- **Editar cadastro operacional em 4 colunas**: cabeçalho (Empresa, CNPJ, Regime, Responsável),
  cartão do documento, e Documento recebido, DAS, Data de envio na mesma linha (a forma de envio é o canal de cada destino);
  parcelamento e atividade do mês em 2 colunas cada; Contatos, Observações e as ações na linha
  toda. Abaixo de `lg`, 2 colunas; no celular, 1.
- **Navegação por abas (`ShellNav`)**: só a aba da tela aberta ganha o destaque cheio e
  `aria-current="page"`; em "/" nenhuma está selecionada, e a única com tela (Simples Nacional)
  é um link comum, não parece escolhida.

### Administrativo: resumo, Setores e Funcionários (#390)

- **Três telas**. A barra do topo é a navegação do sistema e não leva telas internas de um Setor.
- **Resumo** (`/administrativo`, `ResumoDoAdmPage`): como a home do RH. Os botões "Setores" e "Funcionários e
  Líderes" (`LinkDeAcao` com contorno, o desenho do "Folha de ponto"), o título "Resumo do setor" e a busca de
  Cliente; o dashboard do ADM entra abaixo quando existir.
- **Setores e Funcionários e Líderes** (`AdministrativoPage`): "Voltar" ao resumo e o título da própria tela.
- **Ação de criar** ("Criar setor"): o desenho de "Adicionar contato" e "Nova busca", botão `ghost` `sm` à
  direita da linha do título, com o ícone "+". Abaixo vem a lista.
- **Lista** (`SetoresLista` + `LinhaDeSetor`): o desenho de `ListaDeClientes`, `ListaComDivisores` sem fundo de
  cartão e "Ver setor →" à direita, depois dos selos. A linha
  inteira é o link da tela do Setor: nome em destaque, "Líder: …" ou "Sem Líder" e a contagem de pessoas
  ativas em apoio; à direita, os selos de texto "Recepção" (contorno `primary`) e "Ativo"/"Inativo"
  (inativo em `muted`, com o nome atenuado).

### Cadastro do Cliente: Dados do Cliente e a tela do ADM (#429)

- **Dados do Cliente** (`DadosDoClienteForm`, `organisms/dados-do-cliente-form`): só para quem a política
  deixa editar os dados (Admin e ADM). É uma seção sem moldura nem título visível (o nome acessível é
  "Dados do Cliente"), com a mesma malha e os mesmos rótulos do cabeçalho do cadastro operacional:
  Empresa, CNPJ, Regime (em leitura) e E-mail do Cliente. Rodapé próprio: "Salvar dados" (verde) e
  "Cancelar" (vermelho, volta ao que está salvo). Erro de CNPJ no campo; sucesso em `AvisoDeStatus`.
- **Um cartão só**: no Admin a seção entra no topo do cartão do formulário operacional
  (`CartaoDoCadastro`, slot `identificacao`, fora da tag `form` para não aninhar formulários), no lugar
  de Empresa, CNPJ e Regime em leitura (o Responsável fica); se a carga dos dados falha, o cabeçalho volta.
  A nota de obrigatórios aparece uma vez. Um divisor separa a seção do resto do cartão, e enquanto
  Empresa, CNPJ ou E-mail tiverem edição não salva o "Salvar" do cadastro operacional fica bloqueado, com o
  motivo escrito ao lado. Em Regime sem cadastro operacional, dados, aviso e documento ficam no mesmo cartão.
- **Tela do ADM** ("Editar cadastro operacional"): um `CartaoDosDadosDoCliente` com os dados, o documento
  contratual (abrir e anexar alteração) e os Contatos (`ContatosDoCadastro` com `semRemocao`): cada linha se
  salva sozinha, sem envios nem lixeira. Sem os formulários do SN e do RH e sem Responsável.

### Abas da tela do Cliente para o Admin (`AbasDaTela`)

- **O que é**: molécula de navegação por links (`nav` com `aria-label`), uma aba por Setor. A aba ativa leva
  `aria-current="page"`, borda inferior `primary` e texto `primary`; as demais, texto apagado que acende no
  hover. Troca a aba por URL (`replace`), sem empilhar histórico.
- **Quando usar**: só quando a tela mostra seções de Setores diferentes ao Admin (a tela do Cliente). Quem tem
  um Setor só não vê as abas. Alvo de toque de 44 px e foco visível; quebra de linha em telas estreitas.

### Apoio com ação (`ApoioComAcao`)

- **O que é**: molécula de uma linha de texto de apoio com um botão neutro (`BotaoNeutro`, contorno) à direita,
  que quebra para baixo em tela estreita. O erro da ação aparece logo abaixo em `AvisoDeStatus`, ligado ao botão.
- **Quando usar**: aviso que explica uma regra e oferece o único caminho para mudar o que ela trava: "Abrir
  formulário de alteração" (`AvisoDeAbrirAlteracao`) e "Reativar" ou "Cancelar baixa" (`ReativacaoDoCliente`).
  Aviso de erro com link usa `AvisoComAcao`.

## O que ainda não existe

- ~~Selo dourado "em dia" (`success`) definido como token mas sem uso visual
  ainda.~~ Em uso desde #36 (ver Componentes → Resumo do setor) — o anel
  "atenção" usa `stroke-success`.
- Componentes `ui/` adicionais além de `select.tsx` (Dialog, uma `Table`
  estilizada para reuso — hoje o feed de auditoria usa `<table>` nativo com
  classes inline) — adicionar sob demanda, seguindo os mesmos tokens.
