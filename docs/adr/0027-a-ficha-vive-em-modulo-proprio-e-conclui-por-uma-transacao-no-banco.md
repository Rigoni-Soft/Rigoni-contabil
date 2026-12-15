# ADR 0027 — A Ficha vive em módulo próprio e conclui por uma transação no banco

**Status:** aceita (2026-11-27) — mapa #360, revisão de arquitetura da região da Ficha (candidatos 2 e 3). Detalha o ADR 0020.

## Contexto

`src/modules/clientes` já mistura quatro assuntos (cadastro, Responsável, Parcelamento e PGFN, avisos do sino), com ~29 portas IN, ~22 OUT e uma fábrica de 351 linhas. A regra `modulos-isolados` do dependency-cruiser proíbe um módulo de importar outro; a única costura é `src/main/*.factory.ts`. Hoje `criar_cliente` (RPC mais `CriarCliente`) checa o papel nas duas camadas e o use case carrega uma saga de upload de arquivos órfãos e reconciliação.

## Decisão

- **Módulo próprio `fichas`**, com domain, application, infra e presentation. É dono da Ficha: passos e rascunho, catálogo e estado das providências, linha do tempo, link do prospect (token) e a tela pública. `clientes` continua dono do Cliente e das tabelas ligadas e não ganha nenhum caso de uso de Ficha.
- **Duas portas OUT no `fichas`:** `AplicadorDeFichaNoCliente.aplicar(fichaConcluída)` (cobre abertura, alteração, baixa e transferência recebida e devolve o id do Cliente) e `LeitorDoCliente` (dados atuais para pré-preencher alteração e baixa e reconferir o "antes" na conclusão). Os adaptadores ficam no `main`.
- **Conclusão atômica:** o adaptador chama **uma RPC única no banco** que grava o Cliente e as tabelas ligadas, os eventos de Mudança de cadastro e marca a Ficha como concluída na mesma transação. Sem saga nem duas chamadas.
- **Quem monta o Cliente (emenda de 2026-12-14):** a conversão da Ficha em Cliente fica em TypeScript (`clientes/application/mappers/cliente-da-ficha.mapper.ts`) e entra pela porta `ClienteDaFichaRepository` do `clientes`; a RPC só grava o que recebe, na mesma transação. Para a leitura feita fora dela não envelhecer, a RPC recebe também os passos lidos, trava a Ficha e recusa a conclusão se eles mudaram. Como ela aceita os dados prontos, só o `service_role` a executa: o id de quem conclui vai como argumento, depois da autorização no caso de uso, e as regras de papel e estado continuam conferidas no banco. A fábrica `aplicador-de-ficha.factory.ts` entra na lista `service-role-so-em-fabricas-permitidas`. A leitura da Ficha na conclusão também usa esse cliente, porque o Societário não lê o passo de valores.
- **Documentos:** bucket novo do `fichas`, o dono do arquivo, por id de Ficha. Na conclusão o Cliente guarda o **mesmo caminho**, sem copiar nem mover. `criar_cliente` deixa de subir arquivo. A regra "nunca se apaga depois da confirmação" e a leitura dos Setores (ADR 0013 e ticket de documentos) passam a olhar o Cliente que aponta para o caminho, e a política de storage consulta essa ligação. A Ficha cancelada apaga seus arquivos em 90 dias, com ela.
- **Notificações e busca:** o `fichas` não consome o sino nem a busca de `clientes`; declara a porta OUT `Notificador` e a fonte de busca "ficha", que os módulos `notificacoes` e `busca` (ADRs 0019 e 0017, ainda não construídos) implementam. A ordem de construção é do `/esteira-planejar`.

- **Rota pública (emenda ao `arquitetura.md` §3.13 e §3.14):** nasce uma terceira forma de borda, a **ação por token**. A página `/ficha/[token]` chama Server Actions que validam o token (hash, expiração, revogação, ADR 0021) em vez da sessão, com Zod, porta IN do `fichas` e `ActionResult`; a tela não importa Supabase. O acesso restrito do servidor entra por uma fábrica nova (`fichas-publica.factory.ts`), incluída na lista `service-role-so-em-fabricas-permitidas`. Os scripts de CI (`check-rotas`, `check-troca-senha-guard`, `check-actions`) ganham a exceção por **lista explícita** (`/ficha/[token]`); nenhuma outra rota fica sem sessão por padrão. Emenda (2026-12-02, na implementação): só o `check-troca-senha-guard` precisou da lista; a ação por token não abre `route.ts` e valida com Zod como as demais, então `check-rotas` e `check-actions` valem para ela sem exceção.
- **Notificação de Ficha sem Cliente (emenda ao ADR 0019):** para os tipos da Ficha, a regra de recebimento resolve os destinatários por **Papel e Setor**, não pelo Responsável do Cliente (que ainda não existe): todos os usuários ativos do ADM e do Societário, o Admin (destinatário só da Ficha, ADR 0020) e o delegado da confirmação. Os tipos de Cliente seguem a regra atual; o gatilho de novo cliente nasce do `INSERT` em `clientes` (spec #359).

## Alternativa descartada

A Ficha dentro de `clientes`: evita a costura do `main`, mas soma mais um assunto ao módulo que já tem quatro e contraria o ADR 0020 (a Ficha é um registro separado, só a conclusão cria ou altera o Cliente).

## Consequências

- `clientes` ganha um só ponto de entrada novo (a gravação aplicada pela RPC); o contrato antigo de `criar_cliente` com `File` some do caminho da Ficha.
- A política de storage dos documentos precisa da ligação Ficha → Cliente; entra na tabela de casos do ADR 0026.
- Extrair Parcelamento e PGFN de `clientes` fica fora desta decisão (nenhum ADR o decide).
