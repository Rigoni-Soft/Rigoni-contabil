# ADR 0014 — O Setor é dado (tabela), não enum, e quem o gere é o ADM

**Status:** aceita (2026-11-26) — mapa #323

## Contexto

Os Setores eram fixos: o array `SETORES` no código e o enum Postgres `setor_slug` (9 valores, usado em cerca de
57 pontos do banco), mudados só por migration pelo desenvolvedor. O escritório passa a criar e remover Setores
pela aplicação (organograma vivo), e a lista precisa chegar à URA, à transferência de Atendimento e às telas.
Um enum não remove valor, então "setor removido some" não cabe nele.

## Decisão

- **O Setor é uma linha da tabela `setores`** (`slug` imutável, nome, ativo, `recepcao`), a fonte única da lista.
  As colunas que usavam o enum passam a `text` com chave estrangeira para `setores(slug)`, as funções do banco
  recebem `text`, e o enum é removido ao fim. Os 9 Setores atuais são semeados com os mesmos slugs.
- **Setor removido fica inativo** (soft delete), some da URA, da transferência e das escolhas e mantém o nome
  no histórico. A remoção é bloqueada enquanto houver usuário ativo, Responsável de Cliente, Atendimento aberto,
  Contato (dono ou Destino de envio) ou dado próprio do Setor (Parcelamentos, acompanhamento, cadastro do RH;
  no SN, Clientes SN/MEI). O nome de um Setor removido não é reaproveitado: reativa-se.
- **Nenhum Setor é imutável, exceto o ADM** (o setor Administrativo), que não se remove, porque sem ele
  ninguém cria Setor. A funcionalidade de produto do SN, do RH e do ADM continua presa ao slug (`simples_nacional`,
  `rh`, `administrativo`) e some junto com o Setor; a rota e a logo ficam em código por slug.
- **A Recepção é um atributo**, designável pelo ADM, sempre uma só ativa (índice único parcial). Trocá-la é
  designar outro Setor antes de remover o atual.
- **Quem gere é o ADM** (Líder e Funcionário do Setor Administrativo), e não o Papel Admin: cria, renomeia,
  remove, reativa e designa a recepção. Setor e Líder gravam na mesma RPC; a tabela `setores` não aceita
  escrita direta. A gestão de pessoas (cadastrar, promover e rebaixar Líder, desativar, reativar, mover) é do
  ADM e está no ADR 0015 (atualizado em 2026-11-27: antes constava aqui).

## Alternativa descartada

`ALTER TYPE ... ADD VALUE` no enum: criar funcionaria, mas remover não, e cada Setor novo continuaria
exigindo migration e deploy.

## Consequências

- A migration do enum para tabela é a mudança mais arriscada e vai numa PR própria, sem mudar comportamento.
- `SetorSlug` vira `string`: os schemas validam só o formato, e a existência e o estado ativo são do caso de
  uso e da chave estrangeira.
- A regra de troca de Setor de um funcionário, e as regras de cadastro, desativação e reativação, estão no
  ADR 0015 (spec #335).
