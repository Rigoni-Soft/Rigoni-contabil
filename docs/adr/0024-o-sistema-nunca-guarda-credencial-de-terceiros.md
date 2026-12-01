# ADR 0024 — O sistema nunca guarda credencial de terceiros

**Status:** aceita (2026-11-27) — mapa #360, ticket "Credenciais de portais (prefeitura e similares)".

## Contexto

A planilha de providências do Societário mantém usuário e senha de portais (prefeitura e similares) em texto aberto. A ficha precisa registrar que o acesso foi feito, e o catálogo de documentos já trazia um sinal de risco: um documento de senhas na pasta de exemplo. Hoje o sistema não guarda credencial de terceiros; a única senha que trata é a provisória de usuário (ADR 0002).

## Decisão

- **O sistema nunca persiste usuário nem senha** de portal, de certificado digital ou de qualquer terceiro, nem criptografados. Não há cofre nem tela de segredos. Se um dia for preciso guardar, será um ADR novo.
- **A providência de acesso** (por exemplo, vínculo com a prefeitura) registra só o estado (a fazer, feito, falta assinar, não se aplica), a data, quem marcou, o protocolo (quando existir) e **com quem está o acesso** (o Setor responsável, escolhido da lista de Setores, ADR 0014), mais uma observação livre. Pode constar como feita sem segredo no sistema.
- **Arquivos:** o catálogo de documentos segue sem categoria de senhas; o "Outros" mostra um aviso fixo de não anexar documento com senhas. **Texto livre** (observação da providência, observações da ficha, motivos) mostra o aviso fixo de não escrever usuário nem senha. Não há varredura automática de conteúdo.
- **Certificado digital** é só registro (tem ou não, validade), nunca o arquivo nem a senha.
- **A tela pública do prospect** (ADR 0021) nunca pede credencial nem tem campo livre que a convide.
- **A coluna de senhas da planilha não é importada.** Migrar para uma ferramenta de senhas do escritório é recomendação de processo, não código.

## Alternativa descartada

Guardar as credenciais criptografadas, visíveis só a quem pode vê-las, com leitura auditada, troca e expiração: cria um alvo de alto valor e uma gestão de acesso inteira (inclusive o que acontece quando a pessoa sai) para algo que o Societário já resolve fora do sistema.

## Consequências

- Quem precisa do acesso vê "pedir ao Setor X" e fala com ele; o sistema não media a senha.
- Aviso de texto fixo em "Outros" e nos campos livres; sem detecção automática, o que sobra é responsabilidade de quem escreve.
- Respeita o ADR 0002 (nenhuma senha nova entra no sistema) e a regra de que nada de segredo vai para o cofre de anotações.
