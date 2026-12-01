# Sistema de Atendimento e Gestão (Rigoni Contábil)

Domínio de atendimento a clientes (empresas contábeis) via WhatsApp e de gestão interna por setor da Rigoni Contábil, um escritório de contabilidade.

## Language

### Organização e acesso

**Setor**:
Unidade organizacional do escritório (ex.: Simples Nacional, Tributário), com no máximo um Líder de setor ativo (não desativado) por vez — promover outro exige rebaixar o atual antes (#57). A lista é do sistema, criada e removida pelo **ADM** (semeada do `organograma.pdf`): cada Setor tem nome (uma palavra ou sigla, 2 a 30 caracteres, único) e um Líder desde a criação; o Setor removido fica **inativo** (some da URA, da transferência e das escolhas, mantém o nome no histórico) e só se remove com o Setor vazio (sem usuário ativo, Responsável, Atendimento aberto, Contato ou dado próprio); o nome de um Setor removido não se reaproveita, reativa-se (`docs/adr/0014`). Zeladoria é subtime de Financeiro, não é Setor próprio — decisão definitiva, confirmada por Cledson em 25/09/2026. Contábil Externo é o mesmo Setor que Contábil (não dois Setores) e T.I. não é Setor próprio — cai dentro de Administrativo, mesmo padrão da Zeladoria — decisão definitiva, confirmada por Cledson em 28/09/2026.
_Avoid_: Departamento, área.

**ADM**:
O setor Administrativo (nome do autor, em maiúsculas; não confundir com o Papel Admin). É o único Setor que não se remove, e quem o integra (Líder e Funcionário) cria, renomeia, remove e reativa Setores, designa a recepção, e é o único a cadastrar, promover e rebaixar Líder, desativar, reativar e mover usuários (a gestão de pessoas, `docs/adr/0015`); o Papel Admin não faz isso, salvo cadastrar, promover, desativar e reativar dentro do próprio ADM. Cadastrar Funcionário é exclusivo do Líder do próprio Setor: nem o ADM nem o Admin cadastram Funcionário de outro Setor. Tem tela própria (`/administrativo`), que abre num dashboard de pendências da estrutura (cards de contagem que abrem a lista filtrada) e tem as abas Setores e Funcionários e Líderes, com uma busca única de Setores, pessoas e Clientes. Lê todos os Clientes e edita a tabela `clientes` (empresa, CNPJ, e-mail e os valores da Ficha) e os documentos contratuais, salvo dado crítico de segurança (`docs/adr/0016`); não troca o Regime nem cadastra Cliente novo (ambos são do Societário, o segundo pela Ficha, `docs/adr/0020`). Preenche e completa as Fichas. Setor e Líder nascem juntos: não existe Setor sem Líder.
_Avoid_: Admin (é outro conceito, o Papel).

**Recepção**:
O Setor designado como a recepção, sempre um só ativo (hoje o Setor Recepção): a espera dela é comum, ela é a saída de erro da URA, não aparece no menu da URA e o Funcionário dela vê todos os Clientes. O ADM troca a recepção designando outro Setor antes de remover o atual. Onde este glossário diz "Recepção", leia o Setor designado.

**Papel**:
O nível de acesso de um usuário logado: Admin, Líder de setor ou Funcionário. Determina o que o usuário pode ver e alterar, restrito ao seu Setor exceto para Admin.
_Avoid_: Role, perfil (como sinônimo de Papel — "perfil" é a tela abaixo).

**Desativação**, **Reativação** e **Movimentação**:
A gestão do ciclo de vida de uma conta, do ADM (`docs/adr/0015`, spec #335). Cada usuário tem **um Setor e um Papel**, sempre. **Desativar** bloqueia o login, apaga a foto, preserva o histórico, tira o usuário de Responsável dos Clientes e devolve os Atendimentos dele à espera do Setor; nunca o último usuário ativo do ADM, nem a si mesmo, nem um Admin. **Reativar** não devolve o Setor antigo: quem reativa informa um Setor ativo, o usuário volta sempre como Funcionário, com nova Senha provisória, e o que foi redistribuído (Clientes, Atendimentos) e a foto não voltam. **Mover** troca o Setor de um Funcionário ativo para outro Setor ativo e solta o trabalho dele na origem como a desativação; Líder não se move (rebaixa-se antes). Promover um Funcionário de outro Setor a Líder é mover e promover numa operação só. O Líder só cadastra Funcionário e atribui o Responsável; não desativa, reativa nem move.
_Avoid_: Remover usuário, excluir usuário (a conta nunca é apagada pela aplicação).

**Perfil**:
A tela "Meu perfil" (`/perfil`), acessível a qualquer usuário logado, exceto enquanto a troca obrigatória de Senha provisória estiver pendente (que bloqueia qualquer tela): mostra a própria conta (nome, e-mail, Papel, Setor) e permite trocar a própria senha por escolha e personalizar o **Avatar**. Não confundir com Papel nem com a troca obrigatória de Senha provisória (`/trocar-senha`).

**Avatar**:
A imagem redonda do usuário no cabeçalho, que também é o único caminho de volta à home (leva a `/`, que cada Papel resolve: o dashboard do Setor, ou a busca geral do Admin e dos Setores sem tela). Sem a troca obrigatória de Senha provisória pendente (ali o cabeçalho sai sem avatar). A imagem vem da primeira fonte que existir: a foto que o próprio usuário enviou em Meu perfil (qualquer Papel, o Admin inclusive; guardada, só o dono a vê, nem Líder nem Admin veem a de outro, removível a qualquer momento e apagada ao desativá-lo — `docs/adr/0012`), a logo do Setor ou a logo do escritório (arquivos estáticos em `public/logos/`). Sem foto, o Admin vê a logo do escritório; Setor sem logo cai na do escritório, e não há inicial de reserva. Não confundir com o Perfil (a tela).
_Avoid_: Foto de perfil, ícone do usuário.

**Senha provisória**:
A senha gerada automaticamente quando Admin/Líder cadastra uma conta. Expira em 48h se não trocada; a troca é obrigatória no primeiro login, bloqueando qualquer tela até acontecer. Não elimina o risco de quem autenticar primeiro com ela definir a senha definitiva da conta — ver `docs/adr/0002`.
_Avoid_: Senha temporária, senha padrão.

**Atendente**:
Quem está conduzindo um Atendimento no momento — pode ser a URA ou um Funcionário. Termo genérico usado quando a distinção entre os dois não importa.
_Avoid_: Operador.

**URA**:
Ator de sistema (service role, sem login humano) que conduz o Atendimento automatizado via WhatsApp antes de uma eventual transferência para um Funcionário. Não é um Papel.
_Avoid_: Bot, chatbot.

**Expediente**:
Janela em que a URA atende: dia útil (não sábado, domingo nem feriado), das 8h às 18h, horário de São Paulo. Fora dele a URA só responde um aviso com a volta do escritório — sem menu, documento, sessão nem Atendimento. Atendimento em andamento segue até ser finalizado e continua anexando as Mensagens do número. Feriados nacionais (fixos e móveis) estão no código; estaduais e municipais são cadastrados pelo Admin e auditados.
_Avoid_: Horário comercial, plantão.

### Cliente e cadastro

**Cliente**:
Uma empresa cadastrada no sistema, identificada por CNPJ. "Empresa" é o nome do Cliente, não uma entidade separada.
Dados da empresa, atividades, sócios, contatos e valores vivem ligados ao Cliente, que é a **única fonte de verdade** deles; a Ficha só os coleta e, depois de concluída, fica como histórico em leitura. Os valores (despesas de abertura, honorários, balanço, IRPJ) só o Admin e o ADM veem e editam. Cada Setor continua vendo apenas os campos que já lhe cabem.
_Avoid_: Empresa (como entidade à parte), conta.

**Ficha**:
O processo, preenchido por passos, que abre, altera, baixa ou recebe por transferência uma empresa; tem quatro tipos (abertura, alteração, baixa, transferência recebida). Quem a preenche é o ADM, o Admin ou o prospect por um link; o ADM completa o que falta, o **Admin** (uma pessoa específica, que só por exceção delega a confirmação, ficha a ficha, e só a um Líder do ADM ou do Societário) a confirma, e o Societário a conclui, quando o Cliente é criado ou alterado. A ficha preenchida pelo Admin que não precisa de complemento já nasce confirmada. Só se cancela com motivo escrito: até a confirmação pelo ADM ou pelo Admin; depois, só enquanto o Societário não registrou o CNPJ (na abertura) ou o primeiro item obrigatório do procedimento, e com a anuência do Líder do Societário. A ficha cancelada se apaga em 90 dias. Nenhum Cliente nasce fora de uma ficha, e só o Societário o cria ou o altera.
_Avoid_: Formulário, cadastro (o Cadastro operacional é outro conceito).

**Propenso cliente**:
A ficha de abertura ou de transferência recebida já confirmada pelo Admin e ainda não concluída pelo Societário: a empresa ainda não é Cliente. Só o Admin, o ADM e o Societário o veem (e o delegado da confirmação); os demais Setores só enxergam o Cliente quando ele é criado. Alteração e baixa partem de um Cliente existente e não geram propenso cliente.
_Avoid_: Prospect (é quem preenche a ficha pelo link, uma pessoa, não o registro), lead.

**Baixa** e **Cliente inativo**:
A ficha de baixa registra a **data de fim da responsabilidade** (o dia em que a empresa deixa de ser responsabilidade do escritório) e um motivo obrigatório; vale para toda empresa baixada (a transferência recebida registra o oposto, a **data de início** da responsabilidade, `docs/adr/0023`). O Cliente é **inativo** quando tem data de fim já passada (estado derivado das datas, sem job); com data futura segue ativo, e antes da data de início ainda não conta nem recebe envios. Inativo some da lista, da busca (só aparece no filtro "inativos", com selo), das contagens, dos envios e da fila do Responsável, e o contato volta a ser tratado como não cadastrado na URA; nada é apagado e os documentos já entregues continuam legíveis. A **reativação** não é um tipo de ficha: é uma ficha de alteração que limpa a data de fim; o Responsável não volta. A troca de Regime, inclusive pela alteração contratual que o Societário emite, passa sempre por ficha de alteração, no ciclo padrão (`docs/adr/0022`).
_Avoid_: Excluir cliente, desativar cliente (Desativação é de usuário).

**Providência**:
Cada item de trabalho do Societário para concluir uma ficha (procuração da Receita, procuração do escritório, contrato de prestação de serviços, código do Simples Nacional, receita estadual, entre outras), com estado (a fazer, feito, falta assinar, não se aplica), data, prazo e observação. Há as que **travam a conclusão** e as que **podem ser postergadas** (declaração de ponto de referência, vínculo com a prefeitura, Bombeiros, vigilância, alvará); o Líder do Societário mantém essa lista. Algumas carregam um valor (protocolo, código do Cliente no sistema contábil, gravados no Cliente) e/ou um documento; "não se aplica" conta como cumprida. A lista inicial vem da planilha de providências do escritório, por tipo de Ficha e Regime, e a Ficha guarda uma cópia dela ao nascer; as que travam a conclusão têm **prazo de 30 dias**, contado da data de abertura informada na Ficha (da data de responsabilidade, na transferência), e o Líder do Societário é avisado quando faltam 7 dias e quando vence. O dashboard do Societário lista e monitora as providências pendentes, inclusive as postergadas de um Cliente já criado; Admin e ADM as leem, só o Societário as marca. O sistema não enxerga a rede interna: as pastas do alvará e de exemplo são só um texto de orientação que o Líder do Societário mantém (um Setor Alvará futuro assumirá as providências de alvará). A providência de acesso a portal guarda só o estado, a data, quem marcou, o protocolo e com quem está o acesso (um Setor), nunca usuário nem senha (`docs/adr/0024`).
_Avoid_: Pendência (é o termo de lista de Cliente sem Responsável), tarefa.

**Política de acesso**:
A regra única de "o que este ator pode fazer neste Cliente ou nesta Ficha": uma matriz de ação por papel e Setor, perguntada por uma só função (`pode`), espelhada nas regras do banco e conferida por uma só tabela de casos de teste. Não cobre o acesso às telas de um Setor (dashboard, comparativo). Ver `docs/adr/0016` e `docs/adr/0026`.
_Avoid_: Permissão solta, predicado por tela.

**Atividade do Cliente**:
O CNAE da empresa: uma **principal** (obrigatória para o Admin confirmar a ficha) e várias **secundárias**, escolhidas numa busca por descrição ou código. O resultado informa o regime em que pode se enquadrar, os **anexos elegíveis** e se é **elegível ao Fator R**; o Cliente guarda o CNAE, os anexos e a elegibilidade (e o Regime) para os Setores usarem, e os Setores Simples Nacional e Tributário os leem. É só informação, uma sugestão da tabela de referência (mantida pelo Líder do Societário, a conferir com o contador): o sistema não calcula o Fator R nem avisa vedação (`docs/adr/0025`). O prospect vê só código e descrição.
_Avoid_: Enquadramento fiscal (o sistema não enquadra), Fator R (como campo calculado).

**Sócio**:
Quem compõe o quadro societário de um Cliente, vindo do contrato social: uma lista estruturada, coletada na Ficha e guardada no Cliente, com tipo, nome, identificação, participação e a marca de administrador. O tipo é **PF** (identificada por CPF) ou **PJ** (identificada por CNPJ). Uma Ficha de abertura ou de transferência só se confirma com ao menos um Sócio; para enviá-la basta o mínimo. Só o Admin, o ADM e o Societário veem os Sócios.
_Avoid_: Quadro societário (é a lista inteira, não uma pessoa), proprietário.

**Sócio PJ**:
O Sócio do tipo PJ. O Cliente **tem sócio PJ** quando ao menos um Sócio dele é do tipo PJ: estado derivado da lista, sem campo próprio. O Societário (Líder e Funcionário) o vê como um card no dashboard com a quantidade de Clientes que têm sócio PJ, que abre a lista de empresas já filtrada, e como filtro na lista de Clientes. Os Clientes cadastrados antes da Ficha não têm Sócios até uma atualização posterior, fora desta entrega: até lá contam como sem sócio PJ, e a quantidade do card é parcial.
_Avoid_: Empresa sócia, sócio jurídico.

**Credencial de terceiros**:
Usuário, senha ou certificado de um portal ou de uma empresa (prefeitura, Receita, certificado digital). O sistema nunca a guarda, nem criptografada: não há cofre; arquivos e campos livres mostram um aviso fixo de não colocá-la, e o certificado digital é só um registro (tem ou não, validade). Não confundir com a Senha provisória do usuário, que é do próprio sistema (`docs/adr/0002`, `docs/adr/0024`).
_Avoid_: Senha do cliente, cofre.

**Link do prospect**:
O endereço, do próprio domínio do sistema, que o ADM ou o Admin gera numa Ficha de abertura ou de transferência para o prospect preenchê-la sem login. Abre só aquela ficha, sem nenhum botão ou link para outra tela, vale 7 dias, serve a uma ficha (há um ativo por vez) e se revoga ou se reabre; depois do envio mostra só "Recebido". Quem o envia pelo WhatsApp é uma pessoa: o sistema não manda (`docs/adr/0021`).
_Avoid_: Convite, acesso do cliente.

**Regime**:
O regime tributário do Cliente — Simples Nacional, Lucro Presumido, Lucro Real ou MEI, livremente escolhido no cadastro (#33). Só Simples Nacional e MEI ganham Cadastro operacional (ver termo abaixo); Lucro Presumido e Lucro Real não têm cadastro nesta rodada. Num Cliente já cadastrado, só o Societário troca ou atualiza o Regime.
_Avoid_: Regime de atendimento (não é isso).

**Cadastro operacional**:
O conjunto de campos que o Funcionário do Simples Nacional mantém atualizado por Cliente — Contatos, com o que cada um recebe do Setor (os Destinos de envio; a forma de envio é o canal do contato: um canal só, esse; com WhatsApp e e-mail, o Setor escolhe por onde enviar, sem padrão), documento recebido, DAS, Atividade do mês, observações gerais (#34) e a lista de Parcelamentos (#122). Nasce automaticamente quando o Cliente é cadastrado com Regime Simples Nacional ou MEI (#33), com os campos de status em suas opções negativa/pendente por padrão (documento recebido = negativo; DAS = pendente; sem Parcelamentos) até o Funcionário atualizar de verdade — nunca fica em branco esperando o primeiro acesso. Outros Setores só visualizam; nunca inclui contrato social/alterações contratuais (estes só se abrem pelo botão de visualização, em só leitura, para o Admin, o ADM, o Societário e, em todo Setor, o Líder e o Responsável do Cliente — #140, ampliado a todos os Setores pela Ficha).
_Avoid_: Cadastro do cliente (ambíguo com o cadastro básico do #33 — Empresa/CNPJ/Regime/documentos jurídicos).

**Cadastro do Cliente no RH**:
A tela "Editar cadastro operacional" do RH, a mesma do SN com os dados do RH, em `/clientes/[id]`: empresa e CNPJ (sem o Regime), o Responsável do RH, o acompanhamento do mês, os contatos (de todos os Setores, de qualquer Regime; o do Setor dono se edita, o dos outros Setores fica em leitura) cada um com o que recebe do RH (os Destinos de envio), as **observações gerais do RH** (cada Setor tem as suas e só ele as lê, além do Admin) e o documento contratual em leitura. O que é do SN (DAS, atividade) não aparece. O Admin cadastra e edita qualquer contato, mas não define Destinos (não tem Setor). Edita o Responsável do RH do Cliente, o Líder do RH e o Admin (que vê o SN e o RH: na tela completa dele, as observações do RH entram à parte); o status do Holerite é do sistema. Os **Parcelamentos do RH** entram na mesma tela, com o fluxo do SN (código, parcelas restantes, PDF do acordo, guia da parcela e o status do mês) e a mesma leitura do PDF; quem os cadastra, edita e remove é quem edita o cadastro do RH (o Líder e o Responsável do RH, e o Admin pelo banco), de Cliente de qualquer Regime, e o SN e o RH não veem os do outro (#216).

**Responsável**:
O Funcionário atribuído pelo Líder a um Cliente (#65). Um Cliente tem no máximo um Responsável por Setor; a regra é do sistema, comum a todo Setor. Em todo Setor, o Simples Nacional inclusive, ele fica no mesmo lugar (Cliente, Setor, Funcionário do Setor), atribuído pelo Líder do Setor (ADR 0003). Um Cliente tem no máximo um; um Funcionário pode ser Responsável por vários. Funcionário só enxerga os Clientes pelos quais é Responsável, em qualquer Setor (RLS no banco: `pode_ver_cliente`), e só edita o cadastro operacional dos do Simples Nacional; o Líder e o Admin enxergam todos, e o Líder do Setor é o único que atribui, troca ou remove o Responsável daquele Setor. A **Recepção** é a exceção: todos os Funcionários e o Líder respondem por todo cliente que chega, então o Funcionário da Recepção enxerga todos os Clientes e a espera dela é sempre comum. O **Societário** é a segunda exceção: não tem Responsável por Cliente, então o Líder e o Funcionário dele enxergam todos os Clientes (a leitura, na política de acesso, `docs/adr/0026`). O Responsável é dado exclusivo de cada Setor, nunca do cadastro do Cliente: o Responsável do RH e o do Simples Nacional são independentes. O RH lê o Cliente pela view `clientes_basico` (empresa, CNPJ e Regime), então o cadastro operacional do Simples Nacional não chega ao servidor da página do RH. Cada Setor tem o seu cadastro: o do RH é o **Cadastro do Cliente no RH** (acima) e o do Simples Nacional não é do RH (a RLS ainda não o esconde: o Líder e o Responsável do RH o leem pela API). Sem atribuição, o Cliente aparece como "Sem responsável" (o **Cliente sem Responsável**, estado por Setor, derivado da ausência do vínculo, sem registro próprio): acontece quando o Líder retira o Responsável, quando a conta é excluída ou desativada e quando o Funcionário é movido de Setor, e nunca é preenchido sozinho pelo sistema. Quem enxerga e reatribui é o Líder do Setor (o Admin só lê): o resumo do Simples Nacional e do RH tem o card "Sem responsável", que abre a lista com empresa, CNPJ, desde quando e quem retirou (sempre o nome, nunca o id), e o Líder atribui vários de uma vez a um Funcionário ativo do Setor, no máximo uma página por vez; essa atribuição em lote só preenche, nunca troca (quem já ganhou Responsável é pulado e contado). No Simples Nacional contam só os Clientes de Regime Simples Nacional ou MEI; no RH, todos. O cadastro do Cliente destaca a falta no Setor, e o Atendimento que cai no Líder por isso traz a etiqueta "Cliente sem Responsável" na espera. Setor sem Líder ativo não tem quem reatribua: o ADM vê "Sem Líder" na aba Setores, com as contagens de Atendimentos sem destinatário e, no SN e no RH, de Clientes sem Responsável.
_Avoid_: Dono, atendente do cliente (Atendente é outro conceito — quem conduz um Atendimento).

**Contato**:
Quem fala em nome de um Cliente: nome (obrigatório), WhatsApp e e-mail (opcionais, ao menos um). Pertence a um único Cliente e a um ou mais Setores; todo Contato é também "URA", um rótulo só estético que evita Setor vazio (a URA não é destino de envio nem Setor de usuário, salvo como último recurso do envio acionado pelo ADM, `docs/adr/0018`). O **Setor dono** é o que o cadastrou (o do Admin entra só com setor URA; o que a Recepção cadastra pelo atendimento entra com setor URA e a Recepção como dona): só ele (Líder e Responsável do Cliente) e o Admin editam nome, WhatsApp e e-mail; os outros Setores o escolhem e definem, só para o seu Setor, o canal e o tipo de envio. O mesmo WhatsApp ou e-mail não vira dois Contatos no mesmo Cliente (ao sair do WhatsApp da linha nova, a tela já avisa de quem é o número e oferece usar esse Contato); entre Clientes pode, e a URA trata o número em mais de um Cliente como ambíguo (Recepção). Não existe "Contato padrão". Excluir é do dono: se outro Setor ainda o usa como Destino de envio, o Contato não some, passa à URA (sem dono, só o Admin o edita) e segue disponível aos Setores que o escolheram. O Setor vê na lista os Contatos que cadastrou ou escolheu; os dos outros Setores ele escolhe ao adicionar um Contato (#283).
_Avoid_: Cliente (um Contato não é o Cliente, é quem fala em nome dele), Contato padrão.

**Destino de envio**:
O que um Setor define, por Cliente, para os seus documentos e avisos automáticos: Contato, Tipo de envio e canal (WhatsApp, e-mail ou ambos). O canal é do Destino, não do Contato. O padrão é um Destino "todos os envios do Setor"; havendo Destino para um tipo, ele vale para aquele tipo. O canal fica gravado explícito (com um canal só no Contato, esse; com os dois, o responsável escolhe, sem padrão: uma escolha por Contato e Setor, que vale para todos os tipos dele, e o banco recusa o Contato com os dois canais sem ela); "ambos" tenta cada canal sem que um bloqueie o outro. Sem Destino válido (Setor sem Destino ou canal removido do Contato), o job abre o alerta `contato_ausente` e notifica, uma vez, o Líder e o Responsável do Setor no sino (#283). Com um Destino válido e outro inválido, o envio sai para o válido e o inválido vira `falha_envio` do Setor, com o nome do Contato e o motivo; numa guia, a entrega a menos Destinos do que o Setor definiu também abre `entrega_parcial`. Todo Setor tem um Líder (premissa do produto); sem Líder nem Responsável ativos, o alerta fica apenas no painel do Setor, sem notificação no sino. O alerta some na rodada seguinte do job depois que o Setor cadastra o Destino, não na hora do cadastro.
Os botões de ação do cadastro do Cliente (contrato social, alterações, guia de imposto, guia de parcelamento; a CND está pausada em todos os canais até segunda ordem) enviam ao Cliente pelos Destinos do Setor da tela. O ADM, que não tem Tipos de envio nem Destinos, envia ao primeiro Contato na ordem: do ADM, de outros Setores e, por último, URA (`docs/adr/0018`).
_Avoid_: Contato padrão, forma de envio do Cliente.

**Tipo de envio**:
A categoria do documento ou aviso a que um Destino de envio vale, vinda de um catálogo fixo por Setor (SN: lembrete de documento, DAS, guia de parcelamento; RH: guia de parcelamento e DARF; mais "avisos" e "todos os envios do Setor"). Entram no catálogo só os envios que o sistema faz.

**DAS**:
Documento de Arrecadação do Simples Nacional — a guia de imposto mensal do Cliente, obtida via integração Serpro.
_Avoid_: Guia de imposto (usar DAS quando for especificamente essa guia).

**Parcelamento**:
Acordo de parcelamento de débitos tributários do Cliente junto à Receita, cuja guia também é obtida via Serpro. Um Cliente tem zero, um ou vários, cada um com código, parcelas restantes, a marca "é interno" e o PDF do acordo anexado (obrigatório); "Tem parcelamento" é só o resumo derivado ("Sim (2)"). Quem edita o Cadastro operacional (Funcionário SN Responsável, Líder SN, Admin) cadastra à mão, com mínimo 1 parcela restante, e remove um Parcelamento sem registro de envio (o anexo vai junto). Dois eixos: a **situação** (em aberto → quitado) e o **status do mês** (pendente/enviado, derivado do registro de envio). Cliente sem Parcelamento cadastrado não tem guia a enviar. O PDF fica em bucket privado, só o servidor lê (#122). O Parcelamento PGFN cadastrado só ganha guias mensais: código, origem, "é interno" e restantes não se editam, e a guia anexada troca ou se remove até o envio (#184).

Cada Setor tem os seus Parcelamentos, com o mesmo fluxo, e só vê os seus; o Cliente tem zero, um ou vários por Setor. Quem busca a guia para enviar ao Cliente (URA, job) enxerga os de todos os Setores juntos. Os que já existem pertencem ao Simples Nacional.

**Parcelamento em aberto / quitado**:
Em aberto é o que ainda gera guia; quitado é o marcado como quitado ou com parcelas restantes em zero. Quem decide é o banco: a edição à mão nunca grava zero nem a situação (o zero vem do sistema, ao entregar a última parcela).

**Parcelamento interno**:
Parcelamento pago pelo escritório (marca "é interno"): a guia dele não vai ao Cliente, e sim ao WhatsApp do financeiro (`FINANCEIRO_TELEFONE`), por template próprio e qualquer que seja a forma de envio do Cliente (#127).

**Registro de envio do Parcelamento**:
Uma linha por Parcelamento e parcela (AAAAMM), gravada só pelo sistema quando a guia é entregue; nenhuma sessão de usuário escreve (ADR 0008). É a base do status do mês e trava a remoção do Parcelamento.

**Atividade do mês**:
Registro mensal por Cliente com três marcações independentes (Indústria, Comércio, Serviço), indicando os tipos de nota fiscal emitidos naquele mês — pode mudar mês a mês e não é exclusivo (um Cliente pode ter mais de um tipo marcado no mesmo mês). Usado para determinar o anexo do Simples Nacional aplicável ao cálculo do DAS.
_Avoid_: Regime (é outro conceito — ver acima).

**CND**:
Certidão Negativa de Débitos — documento que atesta a regularidade fiscal do Cliente, obtido via Serpro.

**Notificação**:
A mensagem do sistema que chega pelo sino aos Setores, conforme as regras de recebimento de cada tipo: o registro permanente, por destinatário, de que algo aconteceu com um Cliente (hoje: *novo cliente*, *nova alteração* contratual, *Cliente sem meio de envio*; a mudança de responsável e a mudança de cadastro são as próximas). Há uma só regra de recebimento no sistema, num módulo próprio que atravessa os módulos, como a Busca (`docs/adr/0019`). *Novo cliente* vai ao Líder ativo de cada Setor que o recebe: o do setor do Regime do Cliente (Simples Nacional para SN e MEI, Tributário para Lucro Presumido e Lucro Real) e os de RH, Contábil, Societário, Condomínios, Financeiro e Administrativo, de qualquer Regime; a Recepção não recebe. *Nova alteração* vai ao Líder e ao Responsável do Cliente no Simples Nacional (só ao Líder, se não houver Responsável ativo). Setor sem Líder ativo não é notificado, e o Líder que chega depois não recebe o que passou. O Admin só é destinatário das notificações da Ficha (e vê o sino por elas): nas demais, só os Setores são notificados. Fica "não vista" até o destinatário abri-la. Não expira.
_Avoid_: Aviso (é a mensagem enviada ao Cliente, termo abaixo), Alerta (é o do Setor, termo abaixo), Aviso de cadastro (nome antigo).

**Aviso**:
A mensagem que o sistema envia ao Cliente, por WhatsApp ou e-mail, para informá-lo ou pedir algo (lembrete de documento, DAS, guia de parcelamento): vai aos Destinos de envio do Setor. Não confundir com a Notificação, que é pelo sino e vai aos Setores.
_Avoid_: Notificação (é pelo sino, aos Setores).

**Alteração contratual**:
Documento que altera o contrato social do Cliente, anexado pelo Admin com a data e um número de sequência (1, 2, 3...) que é único por Cliente. A mais recente é a de maior número. Na Ficha de alteração, o Societário a anexa e ela cria a Alteração contratual do Cliente (e o aviso de nova alteração já existente).

**Documento do Cliente**:
Arquivo guardado no bucket com o caminho no Cliente, de uma categoria fixa: da empresa (contrato social, alterações contratuais, cartão CNPJ, alvará, E-BEF, procurações, contrato de prestação de serviços, receita estadual, termo de deferimento e código do Simples Nacional, ata de reunião de diretoria, documento de mudança de escritório), do sócio (RG e CPF, certidão de casamento, título de eleitor, comprovante de residência, CNH) e "Outros" (rótulo livre). O certificado digital é só um registro (tem ou não, validade), nunca o arquivo, e o sistema não aceita arquivo de senhas. **Quem anexa:** o prospect, o ADM e o Admin, os documentos dos sócios e os de empresa que já existe; **só o Societário**, os legais ou emitidos por ele (ou pelo Setor Alvará, no futuro) e os da empresa nova. Depois da confirmação o documento nunca se apaga: troca-se por nova versão e a anterior fica no histórico. **Quem vê:** o contrato social, as alterações e o cartão CNPJ, em só leitura e por link assinado, o Admin, o ADM, o Societário e, em todo Setor, o Líder e o Responsável do Cliente; os demais documentos, e todos os de sócios, só o Admin, o ADM e o Societário. Aceita PDF, DOC, DOCX, JPEG e PNG, 10 MB por arquivo e 50 MB por Ficha. Os documentos nunca travam o envio da Ficha; só trava a conclusão o que cumpre uma Providência obrigatória.
_Avoid_: Anexo (é o do Atendimento), arquivo.

**Mudança de cadastro**:
O evento gravado pelo sistema, na mesma transação, a cada alteração da tabela `clientes` (empresa, CNPJ, Regime, e-mail) ou de documento contratual, com o Cliente, o campo, o valor anterior e o novo, quem alterou e quando. Alimenta a notificação ao Setor Societário (Líder), cujo texto e entrega são do Refino-6; sem Líder ativo, o evento espera. O Admin não é destinatário.
_Avoid_: Notificação, log.

**Busca**:
A procura de um item (Setor, pessoa, Cliente e os que vierem) por uma ou várias palavras do termo, sem diferenciar acento nem caixa, sempre com o acesso de quem busca. Há uma só no sistema, usada em todo lugar que procura (`docs/adr/0017`).
_Avoid_: Filtro (o filtro de uma lista por Setor, Papel ou situação não é a Busca).

### Atendimento

**Atendimento**:
A sessão completa de contato entre um Contato e o escritório, do início ao encerramento — pode passar por vários Atendentes e Setores via Transferência. Contém muitas Mensagens. **Começa quando o contato é encaminhado a um humano** (um Setor ou a espera): a conversa com a URA antes disso (saudação, "já é cliente?", CNPJ, menu) não é guardada como Mensagem; quem recebe o Atendimento vê o resumo e o CNPJ informado na URA (#46), não os balões (decisão do usuário, 2026-10-08).
Ao pedir "Falar com atendente" no menu, o cliente escolhe o Setor numa lista paginada e o Atendimento nasce na espera desse Setor; a lista não traz a Recepção nem, para Cliente fora do Simples Nacional/MEI, o Simples Nacional. A **recepção é a saída de erro**: cai nela quem digita 0 (não sabe o Setor), escreve que quer falar com uma pessoa (no menu ou na lista), erra a lista três vezes seguidas, tem número desconhecido ou informa um CNPJ que não existe. O Atendimento que a URA abre traz o motivo (resumo) e, se o número informou, o CNPJ: o CNPJ de um Cliente liga o Atendimento a ele; CNPJ que não existe no sistema é um provável cliente novo. Nenhum Contato é salvo automaticamente: a Recepção, dona do Atendimento, pode cadastrá-lo (setor URA, Recepção dona) com o botão "Cadastrar como contato deste Cliente", depois de confirmar o Cliente pelo CNPJ (o da URA é só sugestão). O WhatsApp é o do atendimento; número que já é Contato de outro Cliente não é cadastrado, e o que já é Contato do mesmo Cliente mostra o existente. A permissão só cria esse Contato: não altera Contato nem Destino de outro Setor, e a ação é auditada (#283).
_Avoid_: Conversa, ticket, chamado.

**Mensagem**:
Uma única troca dentro de um Atendimento (um "balão"), enviada pelo Contato ou por um Atendente.
_Avoid_: Balão (usar só informalmente), texto.

**Encerramento automático**:
O sistema encerra o Atendimento em atendimento (com Funcionário) 23h50 depois da última Mensagem do cliente; a Mensagem do Funcionário não reinicia a contagem. O relógio é corrido (noite, fim de semana e feriado contam) e o job roda também fora do expediente. É o encerramento comum, auditado com o sistema (a URA) como ator; ninguém é avisado. Não reabre: o cliente que volta abre um Atendimento novo pela URA. Atendimento em espera não entra. Substituiu a antiga Inatividade (2 horas, avisos ao cliente e ao Funcionário, encerramento pela URA), que não existe mais.

**Espera** (a antiga Fila):
O estado de um Atendimento aguardando que alguém o assuma — ao abrir, ou depois de uma Transferência. Não é uma entidade separada do Atendimento — é um estado dele, chamado antes de Fila; sem posição numérica. Todo Atendimento novo (a URA o encaminha ao Setor) ou transferido cai na espera do Setor, sem escolha automática de Funcionário: o sistema não distribui, não há fila pessoal e o cliente não recebe posição, só "aguarde, já vamos atendê-lo". A espera é **dirigida** quando o Setor tem destinatário: o Responsável do Cliente naquele Setor ou, sem ele, o Líder do Setor. A **Recepção** é a exceção: todos os Funcionários e o Líder respondem por todo cliente que chega, então a espera dela é a única comum: qualquer Funcionário ou Líder da Recepção a vê e a assume, e o primeiro clique vence. Só o destinatário a vê e a assume; Líder do Setor e Admin a leem em supervisão; os demais usuários, do Setor ou de outros, não sabem dela. Não há espera comum fora da Recepção: sem Responsável nem Líder ativo, o Atendimento fica sem destinatário, só Líder e Admin o leem e ninguém o assume até haver um. O Setor vê quem espera, com o que já foi coletado e o tempo de espera (mm:ss, h:mm:ss a partir de 1h), do mais antigo ao mais novo. Encerrar ou transferir um Atendimento não puxa ninguém da espera. Desativar um usuário devolve à espera do Setor os Atendimentos dele (e os que esperavam dirigidos a ele), com auditoria e sem atribuição. A **assunção** continua gravada como evento imutável, sem efeito na distribuição; a desconexão temporária (#48) segue só mantendo a atribuição.
_Avoid_: Fila (pessoal ou como entidade própria), posição na fila, Fila de espera.

**Transferência**:
A ação de mover um Atendimento de um Atendente/Setor para outro. O dono transfere pelas ações da aba Atendimento: escolhe o Setor de destino (nunca o Setor em que o Atendimento já está) e informa o resumo do assunto. Depois de transferir ele perde o controle e a visão da conversa: a conversa fecha e some da aba "Em atendimento". O Atendimento transferido cai na espera do Setor de destino e o cliente recebe só "aguarde, já vamos atendê-lo".
A regra de destino é do sistema: o Atendimento fica dirigido ao Responsável do Cliente ou, sem Responsável, ao Líder do Setor de destino. Vale em todo Setor de destino, menos a Recepção (espera sempre comum); o Simples Nacional ainda só recebe Cliente do Simples Nacional ou MEI. A URA aplica a mesma regra ao encaminhar o cliente ao Setor pedido. Sem Responsável e sem Líder ativo no Setor, o Atendimento fica sem destinatário (só Líder e Admin o leem). Responsável inativo (usuário desativado, #58) não conta: o Atendimento vai ao Líder.

**Aba Atendimento** (antigo Painel do Funcionário e Dock de Atendimentos):
A tela `/atendimento`, ao lado do Dashboard em todo Setor (#162), com duas abas sobrepostas: "Em espera" (os cards da espera do Setor, do mais antigo ao mais novo, assumidos por clique; o primeiro clique vence e o outro recebe "já assumido") e "Em atendimento" (os Atendimentos do usuário). O chat abre no centro, sem rota própria, com Serviços do cliente, Transferência e Encerrar; o Admin escolhe o Setor. Em tela estreita lista e chat alternam. O card da espera mostra o Contato, a empresa, o resumo do pedido, de onde veio quando foi transferido ("Transferido de Financeiro por Fulano") e o tempo de espera. Um contador de pendentes (a espera do Setor mais os Atendimentos com o cliente aguardando) aparece no menu e na aba (#163); o card com o cliente aguardando é destacado, e a tela toca o aviso sonoro quando surge Atendimento na espera ou o cliente escreve de novo (polling de 15 s). Líder do Setor e Admin, na aba "Em atendimento", leem também os Atendimentos da equipe, e na "Em espera" a espera dirigida, só em leitura: não assumem, respondem nem transferem (#165). O polling de 15 s e o aviso sonoro seguem em toda tela autenticada (um observador sem interface no layout); o contador fica no menu. Não há rota própria para a conversa nem Dock: a aba é o único lugar em que o Funcionário conduz um Atendimento (#168). Na conversa, quem pode abri-la é o dono, o Líder do Setor onde ela está ou o Admin; só o dono responde, envia e transfere, enquanto Líder e Admin ficam em **leitura de supervisão** (veem a conversa, inclusive de outros e da espera dirigida, e podem encerrar). O balão do cliente mostra o nome do Contato cujo número bate com o do Atendimento (o número é único no Cliente) e o CNPJ da empresa — ou "CNPJ não definido" quando o número não foi identificado ou é cliente novo; o balão do atendente mostra nome e Setor de quem escreveu.
_Avoid_: Fila de espera (como tela), Chat do funcionário, Painel do Funcionário, Dock.

**Serviços do cliente**:
Os mesmos serviços do menu da URA (contrato social, alterações contratuais, cartão CNPJ, guia de imposto, guia de parcelamento, CND) disparados pelo Funcionário com um clique, usando o Cliente já vinculado ao Atendimento, sem perguntar o CNPJ de novo. Cada serviço tem um botão no painel: o contrato social, a alteração (escolhida num seletor, por nº decrescente, identificada pelo nº) e as guias e a CND, buscadas no provedor fiscal como na URA (#42, #66). Guia sem autorização fiscal do Cliente ou provedor fora do ar devolvem o erro ao Funcionário, sem deixar Mensagem no Atendimento (a falha é auditada).

### Jobs e alertas

**Lembrete de documento**:
Mensagem que o sistema envia nos dias 01, 05, 10 e 15 aos Destinos de envio do SN dos Clientes com documento obrigatório negativo, pedindo os documentos fiscais do mês (#52). Fora da janela de 24h usa o template aprovado; dentro, o formato próprio do sistema.
_Avoid_: Cobrança.

**Envio automático de DAS**:
Nos mesmos dias, a entrega da guia do DAS quando o DAS está pronto, aos Destinos de envio do Simples Nacional (tipo DAS ou "todos"), cada um pelo canal do Destino (WhatsApp, e-mail ou os dois); sem Destino válido o Cliente fica sem a guia, o Setor recebe o alerta `contato_ausente` e o Líder e o Responsável, a notificação no sino (#295). O DAS só passa a enviado, com a data de envio e auditado com a URA como ator, depois de a entrega ser aceita (a entrega é reservada antes, sem mudar o DAS); se ela falha, o DAS segue pronto (#52). A edição manual do cadastro não define `enviado` nem a data de envio — só o sistema; um DAS já enviado continua exibido e a data some se o status volta a outro valor (#108). A opção do DAS na URA segue o mesmo processo, só muda o gatilho (#124): confere no banco se o DAS está pronto antes de chamar o provedor fiscal; não pronto, avisa que o escritório enviará quando estiver, sem provedor e sem alerta ao setor (só o job abre); pronto e ainda não enviado, o pedido adianta o envio, com a mesma reserva do job, e o DAS passa a enviado com a data e a URA como ator (o job do mês não o reenvia); já enviado, reenvia a guia guardada (cliente/das/AAAAMM do mês do envio) sem chamar o provedor; se o job ou outro pedido já está entregando (reserva ocupada), o Cliente é avisado de que o envio está em andamento. Um DAS enviado antes de a guia passar a ser guardada não tem PDF para reenviar e cai no aviso de guia indisponível.
_Avoid_: Disparo.

**Envio automático de guia de parcelamento**:
Nos dias 20, 22, 24, 26 e 28, a entrega das guias de parcelamento aos Clientes com Parcelamento em aberto sem registro de envio do mês: o comum aos Destinos de envio de guia de parcelamento do Setor do Parcelamento (SN ou RH), o interno ao WhatsApp do financeiro (#296). O banco manda: sem Parcelamento em aberto o provedor fiscal não é chamado. Cada entrega aceita grava o registro de envio da parcela, auditado com a URA como ator, e desconta uma parcela restante (quita ao zerar); a falha de um Parcelamento não trava os outros e a rodada seguinte tenta de novo (#53, #126). Sem telefone do financeiro válido o interno não é enviado e segue pendente (#127). O Parcelamento PGFN entra no mesmo envio com as guias confirmadas à mão, com o PDF do banco (nunca do provedor fiscal), até a competência do mês corrente e da mais antiga para a mais nova; sem guia confirmada o job apenas pula, sem alerta. Na URA, pedido repetido reenvia o mesmo PDF sem novo registro nem desconto, e sem guia confirmada o Cliente recebe "ainda não disponível" (#186).
_Avoid_: Disparo.

**Guia em atraso**:
A guia de imposto (DAS do Simples Nacional ou do MEI), de parcelamento (PARCSN ou PARCMEI) ou de DARF cujo vencimento já passou, pedida já com multa e juros atualizados pelo provedor fiscal. É um serviço à parte da emissão do mês corrente: na URA é a opção "Guias em atraso" (o cliente escolhe o tipo e depois o mês, numa lista paginada) e em Serviços do cliente é um seletor de tipo e mês. O valor atualizado vale para pagamento até uma **data de validade** (o próximo dia útil, enviada ao provedor como data de consolidação, a confirmar na homologação): o cliente é avisado dela e o PDF guardado só é reenviado até essa data; depois, nova emissão. O texto ao cliente nunca mostra o valor (o valor fica no PDF). O sistema não sabe se a guia já foi paga no banco: pode entregar uma guia já quitada.
_Avoid_: Guia vencida, segunda via.

**Janela de atraso**:
Os 12 meses de vencimento que terminam no mês anterior ao atual: o mês atual (coberto pela emissão do mês corrente) e o próximo ficam fora, e o ano-calendário não limita (em janeiro ainda aparece o vencimento de dezembro). A lista mostra o vencimento e a competência, do mais recente ao mais antigo, 3 por página. Só aparecem os meses em que há guia em atraso, achados por uma consulta guardada por Cliente e ano (mês pago é definitivo; mês em aberto vale 6 horas), e o limite é de 10 emissões novas por Cliente por dia, URA e atendimento somados (o reenvio do PDF guardado não conta).
_Avoid_: Ano fiscal (não é o ano-calendário).

**DARF**:
A guia de pagamento gerada pelo provedor fiscal a partir da declaração DCTFWeb já transmitida, sem ninguém digitar valor nem receita. O gatilho "pronto" é o Serviço do acompanhamento DCTFWeb marcado como concluído pelo RH no mês: o DARF segue o mesmo envio automático e a mesma regra do DAS, pelos Destinos de envio do Setor RH (tipo de envio "DARF"), com reserva, guia guardada e a URA como ator. Vale para qualquer Cliente de qualquer Regime que tenha a DCTFWeb do mês concluída; também é pedido na URA (item "DARF") e em Serviços do cliente, do mês atual e em atraso. O provedor devolve só o PDF (sem valor, vencimento nem código de barras) e exige a procuração eletrônica da DCTFWeb.
_Avoid_: Guia de imposto (é o DAS), DARF avulso do SICALC (o sistema não emite DARF digitando valor).

**Catálogo de serviços do cliente**:
A lista única dos Serviços do cliente (rótulo, tipo de envio e se o serviço pede a escolha de tipo e mês) que a URA, o painel do Atendimento e a tela de Editar cadastro operacional leem, para um serviço novo entrar uma vez só em todos os lugares (`docs/adr/0018`). A CND segue pausada por uma chave única.
_Avoid_: Lista de botões.

**Alerta do setor**:
Registro que o job grava para o Setor dono do Parcelamento (o Simples Nacional, nos demais casos) quando algo pede ação humana: DAS pendente com o documento em dia (`das_pendente`), envio que falhou depois das tentativas (`falha_envio`), Cliente sem Destino de envio válido para o envio do Setor (`contato_ausente`; ao abrir, notifica no sino o Líder e o Responsável do Cliente no Setor, uma vez por abertura, nunca o Admin) e guia entregue por um canal só (`entrega_parcial`), Parcelamento pendente que o provedor não entregou ou que não casou com nenhuma guia (`parcelamento_sem_guia`, a mensagem lista os códigos) e telefone do financeiro ausente ou inválido, com Parcelamento interno pendente (`financeiro_ausente`). Há um alerta aberto por Cliente, tipo e Setor (um Cliente com Parcelamento no Simples Nacional e no RH tem um alerta de cada, e cada Setor vê só o dele); o job o renova enquanto a condição existe e o resolve quando ela some, exceto `entrega_parcial`, que só uma pessoa resolve. Cada alerta tem a origem do job que o gerou (`lembretes` ou `parcelamento`): um job renova e resolve só os seus. O lembrete de documento e o DAS compartilham o `contato_ausente` (mesma origem e Setor): a mensagem une os dois com ` | ` e a notificação no sino sai só na abertura. A falha de ler os Destinos de um Setor vira `falha_envio` desse Setor e não trava o Parcelamento interno nem os outros Setores. Limite conhecido (#217): a falha de ler os Parcelamentos do Cliente no provedor ou no banco não tem Setor para atribuir, então o `falha_envio` dela vai ao Simples Nacional e o RH não o vê num Cliente que só tem Parcelamento do RH.
_Avoid_: Notificação.

### RH: acompanhamento e folha de ponto

**Acompanhamento mensal**:
O acompanhamento do RH por Cliente e por competência (mês), no desenho do dashboard do SN: no dashboard do RH cada Serviço do acompanhamento é um card com os Clientes que ainda faltam nele, mais o card "Tudo concluído"; marcar se faz no painel do Cliente. Todo mês nasce com tudo pendente; o painel do Cliente mostra só o mês corrente, como o DAS do SN, sem navegar entre meses. Só o Responsável do RH do Cliente marca; o Líder e o Admin leem todos. Os Comparativos do dashboard seguem os do SN: donut "Status do acompanhamento", barras "Status do parcelamento" (contam só os Parcelamentos do RH) e, para Líder e Admin, o card "Clientes por Responsável", que abre o acompanhamento dos funcionários: pontos x Clientes atribuídos de cada um, os Clientes que faltam por Serviço (cada número abre a lista das empresas daquele Serviço) e os Clientes sem Responsável (cada um abre o cadastro operacional); dali se abre o detalhe de cada Funcionário.

**Serviço do acompanhamento**:
Um card do Acompanhamento mensal (ex.: FGTS, DCTFWeb, NUTRI, SIB, Sindicato), marcado como concluído ou não pelo Responsável. A lista é mantida pelo Líder do RH, no menu de configuração (engrenagem) do cabeçalho do Setor. Cada Cliente tem um "se aplica" por Serviço; o que não se aplica não conta. O "não se aplica" vale **só no mês** em que foi marcado (renova-se todo mês: o FGTS que não existe este mês volta a se aplicar no seguinte); "**nunca se aplica**" é a exceção permanente (a célula fica desabilitada, com o botão Reativar), para o Serviço que o ramo do Cliente não tem, e vale em todos os meses. Marcar concluído um Serviço que não se aplica é recusado. Decisões declaradas: o Responsável do RH vale o atual em todo o histórico (trocar o Responsável reatribui os pontos dos meses passados; modelar por competência fica para quando o escritório precisar) e o Responsável pode corrigir meses passados (só mês futuro é barrado). O **Holerite** é o Serviço do sistema: nunca marcado à mão, fica concluído quando todo empregado ativo do Quadro do Cliente tem o Cartão de ponto do mês, excluídos os "sem movimento". Cartão do mês salvo = pelo menos um dia salvo no mês: o cartão incompleto (apontamento em alguns dias) conta como feito; o cartão só iniciado, sem nenhum apontamento, é cartão por fazer (quem não trabalhou o mês todo fica "sem movimento"). Cliente sem empregados (ou só com "sem movimento") não tem Holerite a cumprir: o Serviço aparece como "Não se aplica" e não pesa nos pontos. Decisão declarada: o Holerite de um mês passado é calculado com o Quadro de hoje (o empregado não guarda data de entrada nem de saída), então cadastrar ou inativar um empregado muda o Holerite e os pontos dos meses anteriores; modelar por competência fica para quando o escritório precisar. O painel do Cliente mostra empregados cadastrados x cartões feitos no mês e o card do Holerite no dashboard traz o total do setor, "cartões feitos de exigidos": os cadastrados "sem movimento" ficam fora da conta, como no Serviço (#221).

**Ponto do funcionário**:
O ponto que um Funcionário do RH ganha por Cliente em que todo Serviço aplicável do mês, inclusive o Holerite, está concluído. O detalhe do Funcionário (Líder e Admin), aberto pelo acompanhamento dos funcionários, mostra pontos x Clientes atribuídos e lista os Clientes com algo pendente agrupados pelo Serviço que falta. O Funcionário não o vê.

**Quadro de funcionários do Cliente**:
Os empregados de um Cliente, só com nome e a marca "comissionado" (que define o percentual de hora extra em data especial). A marca nasce do padrão do Cliente ("os empregados deste Cliente são comissionados") e o Funcionário do RH a muda por empregado quando for exceção. Entra pela leitura de um Cartão de ponto ou à mão, e o Funcionário do RH corrige ou preenche à mão. O Funcionário do RH marca o empregado como desligado da empresa (sai do Holerite, perde o botão do Cartão de ponto na lista e não há mais nada a editar nele; desligar grava na hora e fecha a edição) e pode readmiti-lo (também grava na hora e fecha a edição). Pode ficar "sem movimento no mês" (férias, afastamento) sem travar o Holerite. Nenhum outro dado do empregado é guardado ou exibido (é a única exceção à regra "só nome e Abono").

**Jornada**:
A carga horária do empregado por dia da semana; zero significa que não trabalha nesse dia. O Funcionário do RH não a cadastra: a Totalização deve deduzi-la da Convenção coletiva e da legislação (enquanto isso, o sistema grava o padrão do comércio, 8h45 de segunda a sexta e 4h no sábado). Dia com carga e sem batida é falta, salvo Abono ou feriado; dia sem carga (domingo) é ignorado, salvo batida na coluna Extra, que vira hora extra.

**Cartão iniciado**:
O Cartão de ponto de um empregado num mês depois de salvo ao menos uma vez pelo Funcionário do RH, com ou sem horário digitado (fica marcado, e a marca não se desfaz). Antes disso o cartão é novo: os dias úteis vazios ainda não são falta e as linhas abrem para digitar. Depois de iniciado, o dia útil sem batida e sem Abono é falta.

**Cartão de ponto**:
O registro das batidas de um empregado no mês de trabalho inteiro (28 a 31 dias), lido de uma foto ou digitado, que alimenta a planilha dele e a Totalização. É entregue em PDF individual, com as Totalizações em destaque e linhas de assinatura física do responsável e do empregado do Cliente. O PDF é de um empregado e um mês, gerado no servidor com o que está salvo (identificação, um dia por linha com batidas, Extra, H. Diária e a situação Abono, Falta, Feriado ou Folga, a Totalização do mês em destaque e as duas linhas de assinatura); quem baixa é o Funcionário do RH, Responsável do Cliente (o PDF é dele); o Líder do RH e o Admin também podem, por ler a Folha de ponto de todos os Clientes, mas o alvo do recurso é o Funcionário. Porém **não há PDF** de empregado desligado, de empregado sem movimento no mês (férias, afastamento) nem de cartão sem nenhum apontamento (batida, Extra ou Abono) no mês: o servidor recusa e a tela troca o botão pelo motivo. Cada download é auditado (`rh.ponto.baixar-pdf`, com a recusa e a falha). Decisão declarada: o PDF não traz o CNPJ do Cliente nem separa por quinzena (a quinzena só importa na leitura da foto).

**Leitura da foto do cartão**:
O Responsável do RH sobe a foto do Cartão de ponto de uma **quinzena** (1ª: dias 1 a 15; 2ª: dia 16 ao fim do mês) e o sistema preenche o cartão sem tela de confirmação (o Funcionário corrige à mão). A leitura é feita por um modelo de visão (API) atrás de uma porta neutra, e o domínio valida o resultado (nome legível, dias da quinzena sem repetição, horários válidos e em ordem); leitura que falha ou reprova = digitação manual, sem bloquear. O empregado é achado pelo nome (o primeiro nome do cartão casa com o nome inteiro do Quadro; mais de um = digitar à mão) ou cadastrado, com a Jornada deduzida do padrão das batidas. Dia útil vazio vira falta, fim de semana vazio é ignorado salvo Extra, a anotação "atestado" vira Abono (só em **dia de trabalho**: com carga na Jornada e fora de feriado; num domingo, folga ou feriado é ignorada, na leitura e na tela) e a "faltou" é só sinalizada. **Ler só preenche**: o dia que já tem batida, extra ou Abono (digitado pelo RH ou vindo de um atestado) não é tocado pela leitura, e o resumo conta quantos dias ficaram como estavam; a quinzena entra numa transação só. Mês que ainda não começou é recusado. A foto nunca é guardada e vai a um serviço externo sem retenção (ADR 0011).

**Abono**:
Marca de que um dia (ou o horário) não conta como falta: por anotação "atestado" no cartão ou por atestado anexado cobrindo a data. Só a sinalização é guardada, nunca o motivo médico, o CID nem o documento. Declaração de comparecimento abona só o horário.

O RH sobe a foto do atestado ou da declaração pelo botão "Ler atestado" do cartão do empregado (abre uma modal; sucesso atualiza a planilha, erro mostra o motivo e não muda nada); o leitor devolve só o nome, o tipo e as datas, nunca CID, documento ou imagem, e o domínio valida. O empregado é o do cartão aberto: o nome no documento precisa casar com o dele (o primeiro nome basta; senão o RH abona à mão), e nada abonado também é erro com o motivo. O atestado é deste cartão: só abona em mês cujo cartão do empregado já foi iniciado (a folha aberta); sem cartão iniciado é erro com o motivo e nenhuma linha é criada em mês nunca aberto. **Atestado**: abona os dias de trabalho (com carga na Jornada e fora de feriado) do período que ainda não têm batida; fim de semana sem carga fica de fora; período acima de 31 dias o RH lança à mão (o modelo que troca um dígito do ano não abona meses) e mês que ainda não começou é recusado. **Declaração**: vale numa data e abona só o horário, então só o dia que já tem batida (o Abono cobre a diferença da carga); em dia sem batida nada é abonado. O RH muda qualquer Abono à mão. O sistema não valida registro profissional nem rasura: o RH confere a foto antes de abonar.

**Convenção coletiva**:
O PDF da convenção do sindicato do Cliente, com vigência de um ano, que o Líder do RH ou o Admin envia e renova; as anteriores ficam no histórico. Suas cláusulas viram regras de cálculo (jornada, hora extra, adicional noturno, abonos, sábado, domingo, feriado, banco de horas) aplicadas sem aprovação, exibidas em leitura com a cláusula de origem. Cada Cliente tem uma convenção por padrão e pode ter mais de uma; havendo mais de uma, cada empregado do Quadro aponta a sua. O **sindicato** identifica a convenção: renovar é enviar outra do mesmo sindicato com vigência nova, e a anterior continua valendo para os períodos da época. A convenção nunca é editada nem apagada.

**Regras aplicadas**:
O conjunto de parâmetros que o sistema extraiu da Convenção coletiva, uma só vez, no envio do PDF: jornada semanal e diária, limite de horas extras por dia, intervalo mínimo e máximo, hora extra de sábado, datas especiais com seus percentuais e exceções de feriado. Cada parâmetro cita a cláusula e o trecho de origem; é descartado se o número não aparece no trecho, e o percentual abaixo do piso da legislação é rejeitado. O que não virou parâmetro fica **não aplicada** (vale a legislação). Valem sem aprovação manual e aparecem em leitura, com a diferença para a legislação.

**Interruptores do Cliente**:
O que a convenção não decide e o Responsável do RH liga por Cliente: banco de horas (desligado por padrão) e trabalho aos domingos.

**Totalização**:
O resultado legal das horas de um empregado no período (normais, extras por faixa, adicional noturno, atrasos, faltas, abonos), calculado das batidas pela Convenção coletiva vigente na data de cada dia (a de vigência que cobre o dia e, havendo mais de uma, a do sindicato que o empregado aponta), com a legislação onde a convenção não decide; sem convenção vigente a legislação vale e a tela avisa. Entrega minutos por faixa de percentual (sábado, datas especiais e o percentual do comissionado vêm da convenção), o que foi para o **banco de horas** (quando ligado, só dia útil e sábado) e contagens para o Holerite aplicar os valores em dinheiro: feriados trabalhados, sábados trabalhados e dias com hora extra (direito a lanche). Hora extra acima do limite diário continua paga e só aparece como alerta.

### Auditoria

**Registro de auditoria**:
Evento imutável gravado quando uma ação muda estado no sistema — grava Ator, Setor, ação, alvo e resultado. Nunca registra leituras.
_Avoid_: Log de auditoria, histórico.

**Período**:
Um intervalo de datas sempre com início e fim definidos juntos; não existe Período com só uma ponta preenchida — isso é rejeitado, não interpretado como "a partir de" ou "até". Vale em qualquer filtro por data do sistema, não só no de auditoria.
_Avoid_: Intervalo aberto (não existe nesse domínio).
