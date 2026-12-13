# SLO por endpoint: carga

| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros da aplicação | Respostas 4xx | Dentro do SLO? |
|---|---:|---:|---:|---:|---:|---:|:---:|
| POST /auth/register | 341 | 28 | 34 | 68 | 0.00% | 0.00% | sim |
| POST /auth/login | 342 | 20 | 26 | 40 | 0.00% | 0.00% | sim |
| GET /auth/me | 341 | 1 | 3 | 31 | 0.00% | 0.00% | sim |
| GET /categories | 2505 | 1 | 1 | 29 | 0.00% | 0.00% | sim |
| GET /products | 2505 | 708 | 816 | 844 | 0.00% | 0.00% | **NÃO** |
| POST /products | 59 | 2 | 6 | 10 | 0.00% | 0.00% | sim |
| GET /products/:id | 2846 | 1 | 1 | 31 | 0.00% | 0.00% | sim |
| GET /products/:id/stock | 2846 | 1 | 2 | 44 | 0.00% | 0.00% | sim |
| DELETE /products/:id | 59 | 3 | 5 | 23 | 0.00% | 0.00% | sim |
| GET /search/products | 341 | 1650 | 2015 | 2030 | 0.00% | 0.00% | **NÃO** |
| POST /cart/items | 341 | 3 | 5 | 36 | 0.00% | 0.00% | sim |
| GET /cart | 341 | 1 | 2 | 28 | 0.00% | 0.00% | sim |
| POST /orders | 341 | 56 | 69 | 85 | 88.56% | 0.00% | **NÃO** |
| GET /orders | 341 | 55 | 66 | 81 | 21.70% | 0.00% | **NÃO** |
| GET /orders/:id | 39 | 2 | 3 | 3 | 0.00% | 0.00% | sim |
