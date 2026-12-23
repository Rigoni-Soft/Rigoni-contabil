# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Funcionários, Líderes de setor e Admin da Rigoni Contábil, um escritório de contabilidade de porte pequeno/médio (~1.000 clientes, 1.000+ CNPJs entre matriz e filiais, setores criados e removidos pelo próprio escritório (hoje 9), 3 cidades pequenas/médias). Nesta rodada, o Simples Nacional tem dashboard e cadastro, e o RH ganha o seu (acompanhamento mensal dos clientes e folha de ponto, issue #212), com o dashboard do SN virando o modelo de qualquer setor; a aba Atendimento (conduzir o Atendimento por WhatsApp) vale para todos os setores, e os demais setores ainda não têm tela de gestão própria.

No RH, o Funcionário opera os clientes de que é Responsável e o Líder acompanha a carteira e a equipe; o trabalho é mensal, por competência, e o resultado de cada cliente é concluído ou não por serviço (holerite, FGTS, DCTFWeb e demais). Os empregados dos clientes aparecem no sistema só pelo cartão de ponto e pelo quadro de funcionários do cliente.

Indiretamente, os clientes do escritório (empresas atendidas) interagem com o sistema pelo WhatsApp, sem acessar nenhuma tela — a experiência deles é 100% conversacional (URA + atendente humano).

## Product Purpose

Substituir o atendimento manual por WhatsApp (sem fila, sem histórico estruturado, sem transferência rastreável entre setores) e o controle do setor Simples Nacional feito à mão numa planilha (`CONTROLE SIMPLES NACIONAL`) por um sistema único: atendimento com URA, espera do Setor em que a equipe assume o cliente, e um dashboard/cadastro que dá visão consolidada de documentos, DAS e parcelamentos.

## RH (decisões confirmadas, issue #212)

- O RH acompanha por mês, por cliente, serviços definidos pelo Líder do RH; o Holerite é derivado dos cartões de ponto dos empregados do cliente. O Funcionário ganha um ponto por cliente totalmente concluído; o gráfico por funcionário é só do Líder e do Admin.
- A folha de ponto usa a convenção coletiva do sindicato do cliente (PDF anual, histórico guardado), lê fotos de cartões e atestados e entrega um PDF individual com a totalização em destaque para assinatura física.
- Dado pessoal de empregado de cliente: só nome, jornada, batidas, marca de comissionado e abono; imagens, CID e documentos nunca são guardados.

## Navegação e Avatar (decisões confirmadas, issue #270)

- O avatar do cabeçalho é o único caminho de volta à home em todas as telas autenticadas: leva a `/`, que cada Papel resolve (dashboard do Setor para Simples Nacional e RH; busca geral para o Admin e para os Setores sem tela). Não abre menu; Meu perfil e Sair seguem no menu de ações. Sem avatar na troca obrigatória de senha.
- Avatar: foto enviada em Meu perfil, senão logo do Setor, senão logo do escritório (arquivos estáticos em `public/logos/`); o Admin vê sempre a do escritório; sem inicial de reserva.
- A foto do Funcionário é dado pessoal guardado de propósito (ADR 0012): só o dono a vê, é removível a qualquer momento e apagada ao desativar o usuário; nunca versionada.
- Entrega em duas fatias antes do corte de 04/12/2026: Fatia 1 (avatar-link e logos, sem banco) obrigatória; Fatia 2 (upload de foto) tudo ou nada.

## Setores e ADM (decisões confirmadas, spec #329, ADR 0014)

- O ADM (setor Administrativo; não é o Papel Admin) cria, renomeia, remove e reativa Setores, designa a recepção e é o único a cadastrar, promover e rebaixar Líder; o Papel Admin só faz isso dentro do ADM. O autor reduz aos poucos o poder e a responsabilidade do Admin.
- O Setor é dado, não código: nome de uma palavra ou sigla (2 a 30 caracteres, único), Líder obrigatório desde a criação, removido só quando vazio e então inativo (mantém o nome no histórico). Setor novo nasce "mínimo": sem tela própria, sem Tipos de envio e sem logo; aparece na URA, na transferência e nas escolhas de Setor.
- O ADM tem tela própria (`/administrativo`), com os botões Setores e Funcionários e Líderes dentro da tela do Administrativo, cada um abrindo tela com o próprio título (lista de todos, filtro por Setor, busca única de Setores, pessoas e Clientes). Até o dashboard de pendências (spec #352), a home "Resumo do setor" mostra os dois botões e a busca de Cliente. Setor sem tela própria não aparece como chip desabilitado na navegação; o usuário dele usa a home `/` e a aba Atendimento.
- A Recepção é um atributo designável (sempre um só Setor); SN, RH e ADM seguem presos ao slug. Nenhum Setor é imutável, exceto o ADM.
- Entra no deploy de 15/12/2026 (tarefa 1 de 7); as tarefas de líderes e funcionários, clientes sem responsável, dashboard e avisos leem a lista de Setores.

## Gestão de pessoas (decisões confirmadas, spec #335, ADR 0015)

- O ADM gere o ciclo de vida das pessoas: cadastra, promove e rebaixa Líder, desativa, reativa e move usuários, pela tela Funcionários e Líderes de `/administrativo`. O Papel Admin só age dentro do ADM (a confirmar). O Líder de cada Setor só cadastra Funcionário da própria equipe e atribui ou retira o Responsável, como hoje; ninguém mais cadastra Funcionário de outro Setor.
- Um usuário tem um Setor e um Papel, sempre. Desativar bloqueia o login e preserva o histórico; reativar não devolve o Setor antigo (informa-se um Setor ativo, volta como Funcionário, com nova Senha provisória); mover e promover entre Setores soltam os Clientes e devolvem os Atendimentos à espera, com modal de contagens, sem nome de pessoa nem de Cliente. Nunca se desativa nem se move o último usuário ativo do ADM.
- Todas as ações geram Registro de auditoria. Entra no deploy de 15/12/2026 (tarefa 2 de 7).

## Clientes sem responsável (decisões confirmadas, spec #342)

- "Cliente sem Responsável" é um estado por Setor, derivado da ausência do vínculo (sem tabela nova), e o sistema nunca o preenche sozinho. Só o Líder do Setor reatribui; o Admin lê. Setor sem Líder ativo não tem quem reatribua até o ADM cadastrar um.
- Onde aparece: card "Sem responsável" no resumo do Simples Nacional e do RH (Líder e Admin) com a lista (empresa, CNPJ, desde quando, retirado por), faixa no cadastro do Cliente, etiqueta no card da espera dirigida ao Líder e "Sem Líder" na tela Setores do ADM. No Simples Nacional contam só Clientes de Regime SN ou MEI; no RH, todos. Setores sem tela própria não ganham lista nesta entrega.
- O Líder atribui vários Clientes de uma vez a um Funcionário ativo do Setor (no máximo uma página, só preenche, nunca troca, o que já tem Responsável é pulado e contado, modal só com contagem).
- Regra do autor: toda tela que mostra um ator exibe o nome de identificação, nunca o id.
- A Notificação de mudança de Responsável é da spec #359 (ADR 0019); este modelo só garante o motivo da mudança e os dados do vínculo anterior e do novo.
- Entra no deploy de 15/12/2026 (tarefa 3 de 7).

## Dashboard do ADM: buscar, selecionar e editar com rapidez (decisões confirmadas, spec #352, ADR 0016 a 0018)

- `/administrativo` abre num dashboard de pendências da estrutura, no desenho do resumo do SN e do RH: cards de contagem (Setores ativos e Recepção, Setores sem Líder, pessoas ativas e desativadas, desativações pendentes, Clientes sem Responsável por Setor, Atendimentos sem destinatário, Senhas provisórias vencidas), cada um abrindo a lista filtrada; sem donut nem barras e sem nome de pessoa nem de Cliente. Os botões Setores e Funcionários e Líderes continuam na mesma tela. Sem ações em massa.
- Uma busca única no topo acha Setores, pessoas e Clientes, com uma ou várias palavras, sem acento nem caixa; é um módulo compartilhado, usado em toda busca do sistema, existente e futura, sempre com a sessão do usuário.
- A linha inteira da lista abre a tela do item; as ações ficam só nessa tela, no layout e no fluxo do "Editar cadastro operacional" (cartões, Voltar que preserva a busca e os filtros, Salvar só onde há campo, aviso de status com o resultado, modais de contagem). A pessoa não tem Salvar, e o botão que o ator não pode usar não aparece.
- O ADM (Líder e Funcionário) lê todos os Clientes e edita a tabela `clientes`, os documentos contratuais e o Regime, salvo dado crítico de segurança; trocar o Regime nunca apaga dados; o Cliente novo nasce só da Ficha de abertura concluída pelo Societário (spec #372). Cada mudança de cadastro grava um evento para a notificação ao Setor Societário (Líder), cujo texto e entrega são do Refino-6.
- Todo cadastro de Cliente, de todos os Setores, ganha botões de ação (contrato social, alterações, guia de imposto, guia de parcelamento) que enviam ao Cliente pelos Destinos do Setor; o ADM envia ao primeiro Contato na ordem ADM, outros Setores, URA. A CND está pausada em todos os canais até segunda ordem. Um template universal reabre a janela de 24h.
- Dado pessoal: específicos de empresa (CNPJ, e-mail) e de pessoa só fictícios em specs, issues, testes e exemplos.
- Entra no deploy de 15/12/2026 (tarefa 4 de 7); em qual PR sobe é do planejamento.

## Contatos por cliente e envio por setor (decisões confirmadas, spec #283)

- O Contato do Cliente tem nome, WhatsApp e e-mail (nome obrigatório, ao menos um dos dois canais), pertence a um único Cliente e a um ou mais Setores; não existe "Contato padrão". "URA" é só rótulo em todo Contato. O Setor que cadastra é o dono e só ele, o Admin e o ADM editam nome, WhatsApp e e-mail; os outros Setores escolhem o Contato e definem só o seu canal e tipo de envio.
- Cada Setor define, por Cliente, os seus Destinos de envio (Contato, tipo de envio, canal); os envios automáticos do SN e do RH leem esses Destinos. Sem Destino válido o job avisa, uma vez, o Líder e o Responsável do Setor (sino) e abre o alerta do Setor.
- No "editar cadastro", o campo de contatos de cada Setor é uma tabela de Destinos com um select de contato já cadastrado (nome e e-mail se preenchem) e um botão "Novo contato" à direita do select; protótipo vencedor: variação A (ticket #282).
- A Recepção cadastra o Contato do número não encontrado pela URA, no atendimento, depois de confirmar o Cliente; só cria Contato URA.
- Entra inteira neste deploy (sem corte por prazo); as quatro entregas vão juntas a produção, e o SN precisa cadastrar os Destinos antes da primeira rodada do job depois do deploy.
- Dado pessoal: nome, WhatsApp e e-mail de Contato são dados pessoais; só dados fictícios em specs, issues, testes e exemplos.

## Ficha de cliente: abertura, alteração, baixa e transferência recebida (decisões confirmadas, spec #372, mapa #360, ADR 0020 a 0027)

- A Ficha é um processo por passos, de quatro tipos, separado do Cliente: o ADM, o Admin ou o prospect (por um link público, sem login) a preenche; o ADM completa; o Admin (uma pessoa específica, que só por exceção delega, ficha a ficha, a um Líder do ADM ou do Societário) a confirma; o Societário completa documentos e providências e a conclui, e só então o Cliente é criado ou alterado. Nenhum Cliente nasce fora de uma Ficha; só o Societário cria Cliente e troca o Regime (emenda o ADR 0016). O botão "Cadastrar Cliente" vira a aba Fichas do shell (Admin, ADM e Societário); Clientes já cadastrados não migram.
- Usuários novos: o Societário passa a ter dashboard de providências (prazo de 30 dias para a procuração da Receita no Presumido e o código do Simples), mantido pelo Líder do Societário; o prospect é a primeira pessoa sem login do sistema, em tela isolada por token (7 dias, LGPD com consentimento), e nunca vê Regime, Fator R, valores nem passos internos. Os valores da abertura (despesas, honorários, balanço, IRPJ) são só do Admin e do ADM.
- Alteração e baixa partem de um Cliente existente; a baixa guarda a data de fim da responsabilidade e o Cliente fica inativo depois dela (estado derivado das datas, sem job; sai de lista, busca, contagens, envios e fila do Responsável; nada se apaga). A transferência recebida guarda a data de início da responsabilidade, o escritório antigo e a origem. Reativar é uma Ficha de alteração que limpa a data de fim. O Regime só muda por Ficha de alteração.
- Atividade: busca por descrição ou CNAE que apenas informa regime possível, anexos elegíveis e elegibilidade ao Fator R, como sugestão a conferir com o contador; o sistema não calcula o Fator R nem avisa vedação. O Cliente guarda a atividade principal e as secundárias, e o SN e o Tributário as leem.
- O sistema nunca guarda credencial de terceiros (usuário e senha de portais, certificado); a providência de acesso registra só estado, data, protocolo e o Setor que tem o acesso.
- Notificações só pelo sino a todos os usuários ativos do ADM e do Societário; o Admin recebe só as da Ficha; ao concluir, todos os Setores (exceto a Recepção) recebem o aviso de novo cliente (abertura ou transferência), de baixa ou de mudança de Regime.
- A levar ao cliente (não decidido): lista definitiva de documentos, exigências de Lucro Real e MEI, providências de alteração e baixa, contagem do prazo de 30 dias, texto do consentimento LGPD, e o que muda no fluxo quando a atividade não se encaixa.
- Entra no deploy de 15/12/2026 (tarefa 6 de 7); a tarefa 7 (sócio PJ) completa o campo de sócios: ao menos um sócio (PF por CPF, PJ por CNPJ) para confirmar a Ficha, e um card no dashboard do Societário com a quantidade de empresas com sócio PJ, que abre a lista de empresas filtrada (o Societário lê todos os Clientes, pois não tem Responsável). Os Clientes antigos ficam sem sócios até uma atualização posterior, fora desta entrega. Dado pessoal: só fictício em specs, issues, testes e exemplos; nenhum dado de cliente final ou funcionário.

## Guias atrasadas e reajustadas: imposto, parcelamento e DARF (decisões confirmadas, spec #384, mapa #374, ADR 0028)

- Serviço novo, à parte da emissão do mês corrente: o Cliente (na URA) e o Funcionário (em Serviços do cliente, no atendimento e na tela de Editar cadastro operacional) pedem a guia em atraso já com multa e juros, pelo Integra Contador. Na URA entram dois itens, "DARF" (mês atual, como o DAS) e "Guias em atraso" (tipo, depois mês numa lista paginada); "Falar com atendente" é sempre o último item e o menu é montado por lista e paginável.
- Guias: Simples Nacional (DAS e parcelamento), MEI (DAS do MEI e parcelamento) e o DARF de qualquer Cliente de qualquer Regime com a DCTFWeb do mês concluída pelo RH, no mesmo job e na mesma regra do DAS, pelos Destinos do Setor RH (tipo de envio "DARF"). Ninguém digita valor nem receita.
- Janela de 12 meses de vencimento até o mês anterior ao atual (mês atual e próximo fora), mais recente primeiro, 3 por página; valor atualizado pela Receita para o dia do pedido (o sistema não envia data), com aviso da data ao Cliente; PDF guardado e reenviado só no mesmo dia; a mensagem nunca mostra o valor.
- Custo e volume: lista de meses guardada por Cliente e ano (6 horas para mês em aberto) e no máximo 10 emissões novas por Cliente por dia. Limite aceito: o sistema não sabe se a guia já foi paga.
- Premissa do autor: o cliente do escritório informa que a guia vencida (parcelamento e DARF) já vem reajustada; a documentação do Serpro não confirma, e a validação é a homologação, sem chave de desligamento. A procuração dos clientes (PGDAS-D e DCTFWeb) é trabalho do escritório, fora do código.
- A levar ao cliente: se a janela deve ser diferente de 12 meses; a lista de procurações; o preço por chamada do Serpro.
- Dado pessoal: CNPJ, PDF, valor e texto do provedor nunca em log nem auditoria; só dados fictícios em specs, issues, testes e exemplos.
- Entra no deploy de 15/12/2026 (tarefa 8 de 8); em qual PR sobe é do planejamento.

## Positioning

Ferramenta interna proprietária, não um produto de mercado. O que a diferencia da situação atual (planilha + atendimento manual) é: atendimento com fila e transferência rastreável entre 10 setores, RBAC real (Admin/Líder de setor/Funcionário), trilha de auditoria completa de ações e conversas, e integração automática com o Serpro (Integra Contador) e a API oficial do WhatsApp Business.

## Operating Context

- Escritório de contabilidade brasileiro, atendendo clientes majoritariamente do regime Simples Nacional nesta rodada (Regime também aceita Lucro Presumido/Lucro Real/MEI para uso futuro).
- Atendimento via WhatsApp Business API (Meta Cloud API direta, ou 360dialog como BSP fino — ver `docs/pesquisa/whatsapp-bsp.md`), com templates Utility aprovados pela Meta para disparos fora da janela de 24h.
- Integração com o Serpro via produto Integra Contador (DAS, parcelamento, CND), autenticada com certificado digital e-CNPJ do escritório; depende de procuração eletrônica e-CAC vigente por cliente (processo manual da equipe, fora do sistema).
- Setores do sistema seguem o organograma real do escritório (RH, Tributário, Simples Nacional, Contábil, Societário, Condomínios, Financeiro, Administrativo, Recepção), excluindo Patriki e Expedição; Contábil Externo é o mesmo Setor que Contábil, T.I. cai dentro de Administrativo — nenhum dos dois é Setor próprio (ver `CONTEXT.md`, termo "Setor").

## Capabilities and Constraints

- RBAC por Papel (Admin, Líder de setor, Funcionário) e Setor; Admin acessa tudo, os demais só o próprio setor.
- Quatro módulos de domínio: `usuarios` (RBAC/autenticação), `clientes` (cadastro básico por Admin + Cadastro operacional automático pra Regime Simples Nacional/MEI, editado pelo Funcionário do Simples Nacional — DAS, parcelamento, contrato social), `atendimento` (URA, espera do Setor dirigida ao Responsável do Cliente ou ao Líder — comum só na Recepção —, supervisão de Líder/Admin, transferência, aba Atendimento), `auditoria` (registro + consulta).
- O contrato social e as alterações contratuais só são abertos, somente leitura, pelo Admin, pelo ADM, pelo Societário e, no Simples Nacional e no RH, pelo Líder e pelo Funcionário Responsável do Cliente (cartão no formulário de editar, #140: a alteração de maior nº, ou o contrato social, já aparece com data e o botão "Abrir em nova aba", que abre o arquivo no primeiro clique, sem diálogo; a mais recente, sem escolher outra, ou, quando se chega por um aviso de nova alteração, a alteração daquele aviso, com o botão em foco e destacado, #144); nesse cartão, outros Setores e Funcionários não Responsáveis não os veem — o cadastro de outros setores é só leitura; já pela seção "Documentos" da tela do Cliente, o Líder e o Responsável do Cliente de todo Setor veem o contrato social, as alterações e o cartão CNPJ anexados nela ou pela Ficha. Nesse cartão, só o Admin e o ADM anexam uma nova alteração a um Cliente existente (botão "Anexar alteração" ao lado de "Abrir em nova aba", em `/clientes/[id]`, com nº, data e arquivo de até 4 MB, #141; sem seção de lista abaixo do formulário); o Societário não tem o botão, mas anexa alterações pela seção "Documentos" e pela Ficha de alteração. O Admin, o ADM, o RH e o Societário que escolhem um Cliente na busca vão direto à tela própria dele, `/clientes/[id]`.
- As Notificações (mensagens pelo sino aos Setores; o Aviso é a mensagem enviada ao Cliente) vão só aos Setores, por um sino no cabeçalho com contador e modal (#142, #143); o Admin não recebe Notificação nem vê o sino. Há uma só regra de recebimento, num módulo compartilhado (ADR 0019, spec #359): o novo Cliente notifica o Líder ativo do setor do Regime (Simples Nacional para SN e MEI, Tributário para Lucro Presumido e Lucro Real) e dos seis Setores que recebem todo Cliente (RH, Contábil, Societário, Condomínios, Financeiro, Administrativo), nunca a Recepção; a nova alteração contratual vai ao Líder e ao Responsável do Cliente no SN; a mudança de Responsável notifica o novo Responsável (atribuir e trocar) ou o Líder do Setor (retirar), com um resumo por operação em lote.
- Terminologia do domínio fixada em `CONTEXT.md` (Setor, Papel, Atendente, URA, Cliente, Regime, Contato, Destino de envio, Tipo de envio, Atendimento, Mensagem, Espera, Transferência, Atividade do mês) — qualquer trabalho futuro deve usar esses termos, sem sinônimos novos.
- Spec funcional completa e os 27 tickets de implementação vivem no issue tracker do GitHub (`Rigoni-Soft/Rigoni-contabil`, issue #24 e filhos #28–#54), não neste arquivo.
- Requisitos não-funcionais dimensionados para o porte real do escritório: ~50 usuários simultâneos, ~20 rps (pico ~50), 95% de disponibilidade.

## Brand Commitments

- Nome do produto/empresa: **Rigoni Contábil**.
- Identidade visual: **"Talão de Cheque"** — ver `DESIGN.md` (raiz do repositório) para tokens, tipografia e o padrão de guilhochê. Uma primeira paleta (teal + sand, dark mode verde-oliva) foi prototipada e depois rejeitada pelo usuário; "Talão de Cheque" é a direção vigente desde 25/09/2026 (confirmada por Cledson, substituindo a paleta anterior aprovada na issue #22), já aplicada ao login/shell (#28) e ao contrato de `.impeccable/surfaces/dashboard-simples-nacional.md`.
- Fonte obrigatória por convenção técnica do time (não é decisão de marca, é regra de arquitetura já fixada): Roboto, única família do projeto (`docs/arquitetura.md` §5.3). Paleta e demais tokens visuais seguem tokens semânticos, tons pastel e temas dark/light obrigatórios (mesma seção) — dentro dessas regras técnicas, a direção de cor específica está aberta pro redesign.

## Evidence on Hand

- Planilha de acompanhamento do RH (`09.2026.xlsx`), planilha de cartão de ponto (`PLANILHA CARTAO PONTO 09.2026.xlsx`), convenção coletiva de exemplo e fotos de cartões e atestados: ficam fora do repositório (têm dados pessoais); a spec do RH (issue #212) e o mapa (#208) registram o que se aprendeu com eles.

- `docs/referencia/ORGANOGRAMA.pdf` — estrutura real de setores e líderes.
- `docs/referencia/CONTROLE SIMPLES NACIONAL .xlsx...pdf` — planilha real hoje usada pelo setor Simples Nacional (base do novo cadastro).
- `docs/referencia/contratos/` — exemplos reais de contrato social e alterações contratuais.
- `docs/pesquisa/whatsapp-bsp.md` e `docs/pesquisa/serpro-api.md` — pesquisas concluídas sobre os provedores externos.
- `docs/pesquisa/templates-whatsapp.md` — conteúdo aprovado dos 3 templates WhatsApp Utility.
- Spec completa: issue #24 do GitHub (`Rigoni-Soft/Rigoni-contabil`). Mapa de decisões: issue #3.
- Protótipo anterior do dashboard Simples Nacional (paleta agora rejeitada, layout de seções ainda válido): https://claude.ai/artifact/7vyw2ciurffTQAraFtPdr9

## Product Principles

1. RLS no Postgres nunca substitui a checagem de autorização no caso de uso — são duas camadas, sempre as duas.
2. Nenhum dado de contrato social/alterações aparece fora de quem a regra do banco autoriza; a tela recebe só tipo, nº e data, nunca o caminho do arquivo, e o link assinado nasce no clique.
3. Falha de integração externa (Serpro, WhatsApp) tenta de novo automaticamente algumas vezes antes de virar alerta pra um humano — nunca alarme na primeira falha, nunca silêncio permanente.
4. Toda ação que muda estado é auditável (ator, data/hora, setor, alvo, resultado); leituras não são auditadas.
5. O sistema reflete o estado de processos externos (procuração eletrônica, aprovação de template) — nunca tenta automatizá-los ou contorná-los.
6. O que só o sistema sabe, só o sistema grava: DAS "enviado" e a data de envio resultam da entrega aceita pelo job (#52) e nenhuma pessoa os define, nem Admin. A trava está no banco, e a tela só exibe (#108).

## Accessibility & Inclusion

Nenhuma exigência formal documentada (não é WCAG AA obrigatório nesta rodada). Segue boas práticas padrão: contraste adequado, foco visível, navegação por teclado.
