# ADR 0020 — A ficha é um processo separado do Cliente: o Admin confirma, o Societário conclui

**Status:** aceita (2026-11-27) — mapa #360

## Contexto

Hoje só o Admin cria Cliente, num botão (`/admin/clientes/novo`), com empresa, CNPJ, Regime, e-mail e documentos
contratuais. Não existe editar nem baixar um Cliente, nem receber um cliente transferido de outro escritório, nem um link
para o prospect preencher os dados. O escritório trabalha com uma ficha em papel e uma planilha de providências do
Societário (procurações, código do Simples, alvará e outras), fora do sistema. O ADR 0016 diz que cadastrar Cliente novo
"segue com o Admin" e que o ADM troca o Regime; o autor decidiu o contrário nos dois pontos.

## Decisão

- **Existe a Ficha**, um processo por passos de quatro tipos: abertura, alteração, baixa e transferência recebida. É um
  registro separado do Cliente; a abertura e a transferência confirmadas chamam-se **propenso cliente** (o mesmo
  registro, em outro estado).
- **Quem faz o quê:** o ADM, o Admin ou o prospect (por link, sem login) preenche; o ADM completa; o **Admin** (uma
  pessoa específica, que só por exceção delega a confirmação, ficha a ficha, a um Líder do ADM ou do Societário)
  **confirma**; o **Societário** completa documentos e providências e **conclui**, e só então o Cliente é criado ou
  alterado. A ficha que o Admin preenche e não precisa de complemento já nasce confirmada.
- **Só o Societário cria Cliente e só ele troca o Regime de um Cliente existente.** Não há atalho: nenhum Cliente nasce
  fora de uma ficha. Isto **emenda o ADR 0016** nesses dois pontos (o resto do 0016, a política única de acesso e o
  evento de Mudança de cadastro, continua valendo).
- **A confirmação** atesta que a ficha está correta e completa e libera o Societário; **não cria o Cliente**. A conclusão
  só acontece com as **providências obrigatórias** feitas; as postergáveis seguem no Cliente, no dashboard do Societário.
  O Líder do Societário mantém essa lista.
- **O Cliente é a única fonte de verdade** dos dados da empresa. A tabela `clientes` e as tabelas ligadas a ela guardam
  tudo (empresa, endereço, atividades, sócios, contatos, valores); documentos vão ao bucket com o caminho no Cliente. A
  ficha concluída fica como histórico em leitura. Os campos que cada Setor enxerga não mudam.
- **O ciclo notifica por sino** (`docs/adr/0019`): o Admin passa a ser destinatário só das notificações da ficha; todos os
  usuários ativos do ADM e do Societário, e não só o Líder, são avisados; ao concluir, todos os Setores recebem o aviso de
  novo cliente pela regra já decidida. Toda transição é auditada e a ficha mostra a linha do tempo.
- **Cancelar** exige motivo escrito: até a confirmação, o ADM ou o Admin; depois, só enquanto o Societário não registrou o
  CNPJ (ou o primeiro item obrigatório do procedimento) e com a anuência do Líder do Societário. A ficha cancelada se
  apaga em 90 dias.

## Alternativa descartada

Manter o Admin criando o Cliente e usar a ficha só como formulário de apoio: não traz o Societário (que faz o processo
legal) ao centro, não dá lugar às providências nem à confirmação, e deixa dois caminhos de cadastro.

## Consequências

- O botão de cadastro vira a tela **Formulários** (`/admin/formularios`), do Admin, do ADM e do Societário; o Societário ganha um
  dashboard de providências.
- A rota pública do prospect é a primeira tela sem login do sistema; o desenho de segurança está no ticket do link.
- A criação do Cliente (`criar_cliente`) passa a ser chamada só pelo Societário, na conclusão; a spec de Notificações
  (gatilho no `INSERT` em `clientes`, ator irrelevante) segue valendo.
- A política de acesso do ADR 0016 ganha a ficha e as providências na mesma tabela de casos (papel, Setor, ação).
- Clientes já cadastrados não migram: os campos novos ficam vazios até uma alteração.
- Respeita os ADRs 0002, 0003, 0008 e 0016 (salvo o que este emenda).
