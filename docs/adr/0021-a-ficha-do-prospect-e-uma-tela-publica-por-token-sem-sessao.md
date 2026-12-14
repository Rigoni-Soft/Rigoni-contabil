# ADR 0021 — A ficha do prospect é uma tela pública por token, sem sessão

**Status:** aceita (2026-11-27) — mapa #360

## Contexto

O sistema só tem telas com login (e a Política de Privacidade, pública para a Meta). O prospect precisa preencher uma
ficha (`docs/adr/0020`) sem ter conta, por um link enviado pelo WhatsApp, e o link não pode dar acesso a nenhuma outra
parte do sistema. A tela grava dados de sócios e documentos, então é a primeira tela sem login que grava.

## Decisão

- **Uma rota só, `/ficha/[token]`, com layout próprio:** sem cabeçalho, menu, avatar, sino nem link ou botão para outra
  tela. Nenhuma outra rota reconhece o token. A rota entra na lista de páginas públicas do CI.
- **O token é a credencial:** de 256 bits. O banco guarda o hash e uma semente aleatória; o token é o HMAC da semente com um segredo do servidor, para o escritório rever o link enquanto ele está ativo sem que o banco sozinho o revele (decisão do dono, 14/12/2026). O segredo é `FICHA_LINK_SEGREDO`: defina-o na Vercel Production antes do deploy (sem ele o link lança erro); trocá-lo esconde os links já ativos. Sem login e sem segundo fator. Vale **7
  dias**, serve a **uma ficha**, há **um link ativo por ficha**; gerar outro revoga o anterior, e o ADM ou o Admin
  o revoga; para mais 7 dias, gera outro. Expirado ou revogado, a tela mostra só "Este link não está mais
  disponível" e nenhum dado.
- **O prospect não ganha sessão:** cada ação valida o token de novo, no servidor, e só toca aquela ficha, por um acesso
  restrito do servidor, sem a sessão de usuário (como o ADR 0005). Depois de enviar, a tela mostra só "Recebido" e não
  exibe nem edita mais nada.
- **LGPD:** antes do primeiro campo, um aviso e um consentimento dentro da própria tela (finalidade, dados coletados,
  retenção, quem vê, como exercer os direitos); o prospect declara ter autorização dos sócios. Guarda-se o aceite
  (momento e versão do texto), sem IP. O primeiro passo identifica quem preenche (nome e contato).
- **Proteções:** PDF, DOC, DOCX, JPEG e PNG (o cliente costuma ter foto de RG e CNH), até 10 MB por arquivo e 50 MB por ficha; o prospect envia e nunca baixa; limite de
  escritas e uploads por ficha e por minuto; a consulta de CNPJ da transferência sai do servidor, só com token válido e
  limitada por ficha; `noindex`, `no-store`, `Referrer-Policy: no-referrer` e sem permissão de incorporar em outro site.
- **O link é copiado e enviado por uma pessoa** pelo WhatsApp; o sistema não envia (evita template novo da Meta).

## Alternativa descartada

Dar ao prospect uma conta provisória (como a Senha provisória, ADR 0002): cria usuário e sessão para quem não é do
escritório, amplia o que ele alcança e arrasta o fluxo de troca de senha.

## Consequências

- Vira a primeira exceção a "toda tela exige sessão"; a verificação do CI de páginas públicas e a arquitetura passam a
  listá-la.
- O acesso restrito do servidor à ficha do prospect precisa de teste que prove que o token de uma ficha não toca outra.
- Não há contador de tentativas por IP: o token de 256 bits torna adivinhar inviável, e o limite fica por ficha.
- Respeita os ADRs 0002, 0005 e 0020.
