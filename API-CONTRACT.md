# MZ AI PRO — Contrato proposto de API

**Estado:** proposta para implementação. A existência destes endpoints não é presumida. Base URL configurável por ambiente; todos os endpoints privados devem usar HTTPS.

## Convenções gerais

- JSON em UTF-8, exceto upload multipart.
- Sessão recomendada por cookie `HttpOnly; Secure; SameSite=Lax` (ou política mais restritiva compatível). Proteger operações mutáveis contra CSRF.
- Não confiar em `userId`, saldo, custo, preço ou estado enviados pelo browser. O servidor deriva a identidade da sessão e calcula custos.
- Resposta de erro consistente: `{ "error": { "code": "STRING", "message": "Mensagem segura", "requestId": "opcional" } }`.
- Estados HTTP: `400` validação, `401` sem sessão, `403` sem permissão, `404` inexistente, `409` conflito/estado incompatível, `413` payload demasiado grande, `415` tipo não suportado, `422` regra de negócio, `429` limite, `500` erro interno, `503` serviço indisponível.
- UI deve mostrar carregamento durante pedidos, impedir submissões duplicadas, manter dados introduzidos em erros recuperáveis e nunca inferir sucesso a partir de timeout.
- Em indisponibilidade de rede/API, manter o estado como desconhecido/indisponível; nunca criar dados ou saldo localmente como se fossem verdadeiros.

## Endpoints

| Método e rota | Autenticação | Pedido | Resposta de sucesso proposta |
|---|---|---|---|
| `GET /api/health` | Pública | — | `{ status, aiConfigured, paymentsConfigured, storageConfigured }` — sem expor segredos ou detalhes internos. |
| `GET /api/me` | Obrigatória | — | `{ user: { id, name, email, avatarUrl }, subscription, createdAt }` |
| `POST /api/auth/google` | Pública + validação Google no servidor | `{ credential }` | `{ user, isNewUser }`; estabelecer cookie seguro. O servidor valida assinatura, issuer, audience, expiração e nonce conforme fluxo. |
| `GET /api/conversations` | Obrigatória | query opcional `cursor`, `limit` | `{ items: [{ id, title, updatedAt }], nextCursor }` |
| `POST /api/conversations` | Obrigatória | `{ title? }` | `{ conversation: { id, title, createdAt, updatedAt } }` |
| `GET /api/conversations/:id/messages` | Obrigatória | query opcional `cursor`, `limit` | `{ items: [{ id, role, content, createdAt, usage? }], nextCursor }` |
| `POST /api/chat` | Obrigatória | `multipart/form-data`: `message`, zero ou mais `files`; ou JSON `{ conversationId, message }` para texto | `{ conversationId, message: { id, role, content, createdAt }, usage: { tokensConsumed }, tokenBalance }`. Custo e saldo calculados no servidor. |
| `GET /api/tokens/balance` | Obrigatória | — | `{ balance, unit, updatedAt }` |
| `GET /api/tokens/transactions` | Obrigatória | query opcional `cursor`, `limit` | `{ items: [{ id, type, amount, operation, createdAt }], nextCursor }` |
| `GET /api/plans` | Pública | — | `{ plans: [{ id, name, price: 27, currency: "MZN", durationSeconds, active }] }`; preços oficiais: 27, 72 e 219 MT. |
| `POST /api/payments` | Obrigatória | `{ planId, method: "mpesa", phoneNumber }` | `{ payment: { id, reference, amount, currency, status, instructions, expiresAt } }`; criar pedido pendente, nunca aprovar no browser. |
| `GET /api/payments/:id` | Obrigatória | — | `{ payment: { id, reference, amount, status, updatedAt } }` |
| `GET /api/projects` | Obrigatória | query opcional `cursor`, `limit` | `{ items: [{ id, name, description, type, status, createdAt, updatedAt }], nextCursor }` |
| `POST /api/projects` | Obrigatória | `{ name, description?, type? }` | `{ project: { id, name, description, type, status, createdAt, updatedAt } }` |
| `GET /api/files` | Obrigatória | query opcional `cursor`, `limit`, `type` | `{ items: [{ id, name, mimeType, sizeBytes, status, createdAt }], nextCursor }` |
| `POST /api/files` | Obrigatória | `multipart/form-data` com `file` | `{ file: { id, name, mimeType, sizeBytes, status, createdAt } }` |

## Estados de pagamento

O servidor pode devolver `pending`, `approved`, `rejected`, `expired` ou `cancelled`. Apenas o callback/webhook autenticado do fornecedor, validado no servidor (assinatura, referência, valor, moeda, conta destinatária e idempotência), pode alterar o estado para `approved` e ativar a subscrição. O browser apenas consulta o estado. Repetições do webhook não podem duplicar ativações.

## Tokens e planos

- A regra comercial inicial prevê 5 tokens gratuitos no primeiro acesso. A atribuição é atómica no backend e idempotente por utilizador.
- O backend define o custo por operação, limites, quota do plano, expiração e política de renovação. O frontend não assume valores.
- As durações comerciais configuradas: diário 24 horas; semanal 7 dias; mensal 30 dias.
- O servidor valida saldo e reserva/consome tokens de forma transacional para evitar corrida e saldo negativo.

## Ficheiros e segurança

Validar tamanho, extensão permitida, MIME real por inspeção, nome seguro, antivírus quando aplicável, quota, autorização e armazenamento privado. Não servir ficheiros executáveis diretamente. Downloads devem ser autorizados e usar URLs assinadas de curta duração ou endpoint autenticado.

## Chat e execução de código

Validar comprimento, anexos, quotas e rate limits. Não expor chaves de modelos no browser. O laboratório atual apenas pré-visualiza HTML no iframe sandbox local. Execução de código submetido requer workers/containers efémeros, isolamento de rede, limites de CPU/memória/tempo, filesystem descartável e política de conteúdo.

## CORS, observabilidade e disponibilidade

Permitir apenas origens explícitas de produção e desenvolvimento. Não usar `*` com credenciais. Registar `requestId`, métricas e erros sem gravar credenciais ou conteúdo sensível desnecessário. Responder `503` quando uma dependência estiver indisponível e incluir `Retry-After` quando adequado.
