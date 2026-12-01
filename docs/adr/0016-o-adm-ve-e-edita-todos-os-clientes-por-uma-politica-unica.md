# ADR 0016 — O ADM vê e edita todos os Clientes, por uma política única de acesso

**Status:** aceita (2026-11-27) — mapa #343. Emendada pelo ADR 0020: o Societário cria o Cliente (pela ficha) e só ele troca o Regime.

## Contexto

A tabela `clientes` só é lida pelo Admin; o Líder e o Admin veem todos os Clientes pela função `pode_ver_cliente`, e o
Funcionário só os de que é Responsável (a Recepção vê todos). Não existe edição de um Cliente já cadastrado (só
`criar-cliente`, do Admin), e o Funcionário do ADM, que não é Responsável de ninguém, hoje não vê nenhum Cliente. A regra
de acesso ao Cliente se repete em três camadas (predicados em `papeis.ts`, funções e políticas do banco, ramificações das
telas), sem tabela de casos comum. O autor quer o ADM gerindo a estrutura, e reduz aos poucos o poder do Admin (ADR 0014
e 0015).

## Decisão

- **O ADM (Líder e Funcionário) lê todos os Clientes e tem acesso completo à tabela `clientes`, salvo dado crítico de
  segurança.** Edita empresa, CNPJ, Regime e e-mail; anexa e baixa documentos contratuais; troca o Regime. O caminho de
  contrato social (`contrato_social_caminho`) continua só do servidor, aberto por link assinado; `id` e `criado_em` não
  mudam.
- **Trocar o Regime nunca apaga dados**: sair de Simples Nacional ou MEI esconde o cadastro e os Parcelamentos do SN das
  contagens e para os envios do SN; voltar os reaproveita; entrar cria o Cadastro operacional com os padrões.
- **Toda alteração em `clientes` e em documento contratual grava um evento de mudança de cadastro** (campo, valor anterior
  e novo, quem, quando) na mesma transação, para o Refino-6 avisar o Setor Societário; o texto e a entrega do aviso não
  são desta decisão.
- **Uma política única de acesso ao Cliente**: uma interface "o que este ator pode fazer neste Cliente", usada pelas
  telas, pelos casos de uso e pelos hooks, espelhada em `pode_ver_cliente`, na política de leitura e escrita de `clientes`
  e no storage, e conferida por uma só tabela de casos de teste (papel, Setor, ação, Cliente). A matriz de pessoas da
  spec #335 segue o mesmo desenho.
- Cadastrar Cliente novo segue com o Admin; o autor prevê consolidar esse processo depois.

## Alternativa descartada

Abrir só uma leitura estreita (empresa, CNPJ e Responsável) ao ADM: não dá ao ADM a edição do cadastro que o autor quer
e deixaria o Funcionário do ADM sem acesso ao que o Líder do ADM vê.

## Consequências

- O Funcionário do ADM passa a ler dados de Clientes de todo o escritório; isto fica registrado aqui.
- A RLS de `clientes` ganha políticas de leitura e de escrita para o ADM, por RPC e caso de uso conforme a matriz, e a
  edição pelo ADM é auditada.
- Acrescentar um Papel ou Setor ao acesso de Cliente passa a ser uma linha da matriz, e não uma busca em três camadas.
- Respeita os ADRs 0002 (acesso liberado), 0003 (Responsável fora do agregado) e 0008 (estado só do sistema).
