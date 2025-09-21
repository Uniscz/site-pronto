
# Deploy — Landing + Asaas + PDF embutido (48h)

## Fluxo
- Checkout Asaas → webhook (`/api/webhook-asaas`) gera token (48h) e salva no KV.
- Página `/#/obrigado` verifica por e-mail e libera link `/api/download?token=...`.
- `/api/download` valida a assinatura e faz stream de `private/produto.pdf`.

## Variáveis (Vercel)
```
SITE_URL=https://SEU_SITE.vercel.app
ASAAS_WEBHOOK_TOKEN=uma-string-bem-grande
DOWNLOAD_SECRET=outra-string-bem-grande
DOWNLOAD_EXPIRES_HOURS=48
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
KV_REST_API_READ_ONLY_TOKEN=...
```

## Asaas
- Webhook: `https://SEU_SITE.vercel.app/api/webhook-asaas`
- Eventos: PAYMENT_CONFIRMED, PAYMENT_RECEIVED
- Header: x-asaas-token: {ASAAS_WEBHOOK_TOKEN}
- Redirect pós-pagamento: `https://SEU_SITE/#/obrigado`

## CTA (Landing)
Aponte o botão para seu link do Asaas:
```jsx
<button onClick={() => window.open('https://www.asaas.com/c/SEU_LINK','_blank')}>Comprar agora</button>
```

## Observações
- O PDF está em `private/produto.pdf` (embutido).
- O link expira em 48h. Para alterar, mude `DOWNLOAD_EXPIRES_HOURS`.
