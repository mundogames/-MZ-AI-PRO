# MZ AI PRO — Frontend SaaS

Frontend estático modular da MZ AI PRO, com identidade escura empresarial, interface em português e preços oficiais em meticais. O projeto foi preparado para publicação no GitHub Pages e integração posterior com uma API própria.

## 1. Estado do frontend

A interface está organizada para integração com API: autenticação Google, chat, saldo, planos, pagamentos, projetos e biblioteca usam uma camada central de serviços. Sem uma API configurada, os controlos mantêm-se visíveis e apresentam erros de operação apenas quando o utilizador tenta executar uma ação dependente do servidor. Não são exibidos avisos permanentes de configuração na experiência principal.

## 2. O que inclui

- Navegação responsiva com áreas separadas: Assistente IA, Laboratório de código, Projetos, Biblioteca, Planos e pagamentos, Configurações e Ajuda.
- Sistema visual consistente, tipografia responsiva, estados de foco, hover, desativado e mensagens de indisponibilidade.
- Planos oficiais: Diário — **27 MT / 24 horas**; Semanal — **72 MT / 7 dias**; Mensal — **219 MT / 30 dias**.
- Regra de produto apresentada com transparência: **5 tokens gratuitos no primeiro acesso**. O frontend não afirma que um saldo real foi atribuído.
- Pré-visualização HTML num `iframe sandbox="allow-scripts"`, sem execução de código no servidor.
- Serviços de API centralizados em `src/services/api.js`.
- Estados explícitos para autenticação, IA, pagamentos e armazenamento ainda não configurados.
- Nenhuma credencial privada, saldo fictício, utilizador de demonstração ou pagamento simulado.

## 3. Estrutura atual do repositório

```text
.github/workflows/build-apk.yml
API-CONTRACT.md
README.md
api.js
app.js
brand-mark.svg
capacitor.config.json
config.example.js
config.js
index.html
main.js
mpesa-mark.svg
package.json
styles.css
toast.js
```

O frontend está organizado na raiz do repositório. Os caminhos dos módulos e das imagens foram ajustados para esta estrutura.

## 4. Executar localmente

É um site estático, sem etapa de compilação ou instalação de dependências.

```bash
python -m http.server 8080
```

Abre `http://localhost:8080` no navegador. O servidor local acima serve apenas para desenvolvimento. Não é usado como endereço fixo na configuração de produção.

## 5. Configurar a API

1. Copia `config.example.js` para `config.js` (ou edita o `config.js` existente).
2. Define `apiBaseUrl` para a URL HTTPS do backend, por exemplo `https://api.exemplo.co.mz`.
3. Se usares Google Identity Services, define apenas o **OAuth Client ID público** em `googleClientId` e configura origens/domínios autorizados no Google Cloud.
4. O backend deve disponibilizar os contratos descritos em `docs/API-CONTRACT.md`.

`config.js` é entregue com valores vazios. `.env.example` é documentação para o pipeline de deploy; variáveis de ambiente de build não são lidas diretamente por um browser estático.

**Nunca coloques no frontend:** `GOOGLE_CLIENT_SECRET`, chaves de modelos de IA, credenciais M-Pesa, tokens de serviço, chaves privadas ou segredos de servidor. A validação de identidade, tokens e pagamentos é sempre responsabilidade do backend.

## 6. GitHub Pages

1. Cria ou abre o repositório GitHub da aplicação.
2. Faz backup da versão atual.
3. Extrai o ZIP e envia o conteúdo da pasta `mz-ai-pro-frontend/` para a raiz do repositório (não envies a pasta exterior como uma subpasta adicional, a menos que configures Pages para essa pasta).
4. Em **Settings → Pages**, escolhe **Deploy from a branch**, seleciona `main` e `/ (root)`.
5. Confirma que `index.html`, `styles.css`, `config.js`, `src/` e `assets/` estão na raiz publicada.
6. Para domínio próprio, configura HTTPS e define a URL pública da API em `config.js`.
7. Confirma CORS no backend para permitir apenas as origens do site publicadas.

O frontend usa caminhos relativos e não depende de `localhost` em produção. Se for publicado numa subpasta, mantém todos os recursos relativos à raiz do projeto e testa a URL final.

## 7. O que já funciona sem backend

- Navegação entre áreas e menu móvel.
- Estados de indisponibilidade e mensagens informativas.
- Seleção e remoção visual de anexos (não são enviados enquanto não houver API).
- Ditado por voz, quando suportado pelo navegador e autorizado pelo utilizador.
- Edição, pré-visualização local isolada, cópia e descarga de HTML.
- Apresentação de planos, seleção do plano e resumo não transacional.
- Conteúdo de ajuda, preferências visuais e navegação de configurações.

## 8. Integrações que exigem backend

Autenticação Google e sessão; chat/modelo de IA e histórico; saldo e transações de tokens; quotas; criação/consulta de pagamentos M-Pesa e callbacks assinados; ativação/expiração de subscrições; persistência de projetos; armazenamento, processamento e permissões de ficheiros; gestão de perfil e sessões.

## 9. Segurança e limites

- O frontend nunca determina ou altera saldo, quotas ou estado de subscrição.
- Pagamentos só podem ser considerados aprovados após validação autenticada no servidor com o fornecedor.
- Não armazenar credenciais de sessão sensíveis em `localStorage`. A implementação proposta usa cookies `HttpOnly`, `Secure` e `SameSite` geridos pelo backend.
- O endpoint de chat e o endpoint de upload devem validar autenticação, tamanho, MIME real, autorização, rate limits e quotas.
- A pré-visualização local é uma conveniência, não um ambiente de execução confiável. Não habilitar `allow-same-origin` no iframe nem executar projetos enviados no servidor sem isolamento dedicado.

## 10. Testes rápidos

Ver `docs/API-CONTRACT.md` para os contratos e estados de erro esperados. Antes do lançamento, executar também testes reais de CORS, autenticação, pagamentos em sandbox do fornecedor, limites de upload, acessibilidade com teclado/leitor de ecrã e testes em dispositivos móveis.


## Verificação e limites desta entrega

- O HTML inclui os elementos necessários aos fluxos de navegação, chat, editor, projetos, biblioteca, planos, pagamento e conta.
- O controlador JavaScript está separado dos serviços HTTP e usa uma única configuração pública em `config.js`.
- O diálogo de criação de projeto está incluído e ligado ao formulário do controlador.
- Esta entrega é uma base frontend preparada para integração; não é uma aplicação operacional sem API, autenticação, base de dados, armazenamento e credenciais de pagamento.
- Antes de produção, executar testes de navegador em desktop e telemóvel, testes de acessibilidade, testes de integração com a API e revisão de segurança.


## 11. Gerar APK Android

O repositório inclui um workflow GitHub Actions que prepara o projeto Android com Capacitor e compila um APK de depuração. Cada envio para `main` inicia a compilação; também é possível iniciar manualmente em **Actions → Build MZ AI PRO APK → Run workflow**. Quando o processo terminar com sucesso, abre a execução e descarrega o artefacto `mz-ai-pro-debug-apk`.

O APK é uma versão de teste/instalação direta, não uma publicação assinada para Google Play. A aplicação continua a precisar de uma API HTTPS real para autenticação, chat IA, saldo, pagamentos e armazenamento. A URL da API e o OAuth Client ID público devem ser configurados em `config.js`; nunca inserir segredos no frontend.
