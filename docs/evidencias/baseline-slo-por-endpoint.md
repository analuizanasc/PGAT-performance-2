# SLO por endpoint: baseline

| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros da aplicação | Respostas 4xx | Dentro do SLO? |
|---|---:|---:|---:|---:|---:|---:|:---:|
| POST /auth/register | 15 | 29 | 32 | 33 | 0.00% | 0.00% | sim |
| POST /auth/login | 16 | 20 | 23 | 28 | 0.00% | 0.00% | sim |
| GET /auth/me | 15 | 1 | 1 | 2 | 0.00% | 0.00% | sim |
| GET /categories | 135 | 0 | 1 | 2 | 0.00% | 0.00% | sim |
| GET /products | 135 | 54 | 55 | 58 | 0.00% | 0.00% | sim |
| POST /products | 43 | 3 | 4 | 5 | 0.00% | 0.00% | sim |
| GET /products/:id | 135 | 1 | 1 | 3 | 0.00% | 0.00% | sim |
| GET /products/:id/stock | 150 | 1 | 1 | 3 | 0.00% | 0.00% | sim |
| DELETE /products/:id | 43 | 3 | 6 | 13 | 0.00% | 0.00% | sim |
| GET /search/products | 15 | 54 | 55 | 55 | 0.00% | 0.00% | sim |
| POST /cart/items | 15 | 3 | 4 | 5 | 0.00% | 0.00% | sim |
| GET /cart | 15 | 1 | 2 | 2 | 0.00% | 0.00% | sim |
| POST /orders | 15 | 55 | 57 | 57 | 0.00% | 0.00% | sim |
| GET /orders | 15 | 54 | 55 | 56 | 0.00% | 0.00% | sim |
| GET /orders/:id | 15 | 2 | 3 | 3 | 0.00% | 0.00% | sim |
