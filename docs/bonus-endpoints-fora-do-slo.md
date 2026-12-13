# Bônus: endpoints da API de eCommerce fora do SLO

Relatório de achados do teste de carga com k6 na [API de eCommerce](https://github.com/tiagotaq/ecommerce_performance_lab_api).

## Resumo

**SLO:** latência média de até 400 ms e no máximo 1% de erros da aplicação, para todos os endpoints.

Sob carga, 4 dos 15 endpoints testados ficaram fora do SLO. Com carga baixa (linha de base), os mesmos 4 ficaram dentro.

| # | Endpoint | Violação sob carga | Valor medido | SLO | Linha de base |
|---|---|---|---:|---:|---:|
| 1 | `GET /search/products` | latência média | **1650 ms** | ≤ 400 ms | 54 ms |
| 2 | `GET /products` | latência média | **708 ms** | ≤ 400 ms | 54 ms |
| 3 | `POST /orders` | erros da aplicação (HTTP 503) | **88,56%** | ≤ 1% | 0% |
| 4 | `GET /orders` | erros da aplicação (HTTP 503) | **21,70%** | ≤ 1% | 0% |

A degradação depende da **vazão total** da API, somando todos os endpoints, e não da carga em cada endpoint separado. No platô do teste a API recebia cerca de 80 req/s (média de 63 req/s contando as rampas).

## 1. Como os dados foram obtidos

### Ambiente

| Item | Valor |
|---|---|
| Data | 13/12/2026 |
| Ferramenta | k6 v2.4.0 |
| Máquina | macOS, Apple Silicon. API e k6 na mesma máquina |
| API | commit do `main` clonado em 13/12/2026, `PORT=3001 npm start` (a 3000 estava ocupada), reiniciada antes de cada execução |

### Execuções

| Execução | Comando (dentro de `test/k6`) | Carga | Resultado |
|---|---|---|---|
| Linha de base | `k6 run -e BASE_URL=http://localhost:3001 tests/baseline.test.js` | 1 VU (compra) + 1 it/s (navegação) + 1 VU (admin) | exit 0, todos os thresholds aprovados |
| Carga | `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/carga-dashboard.html k6 run -e BASE_URL=http://localhost:3001 tests/carga.test.js` | até 20 VUs (compra) + até 15 it/s (navegação) + 1 VU (admin), 3m30s | exit **99**: só os thresholds de SLO destes 4 endpoints reprovaram |

### Validade da medição

Os números abaixo medem a API, não um defeito do teste. Na execução de carga, todos os thresholds de validade passaram:

- **0 respostas 4xx** em todos os endpoints (`respostas_4xx{endpoint:X} rate==0`). O teste não enviou nenhuma requisição inválida: todo erro contado é **5xx da aplicação**.
- **0 iterações descartadas** (`dropped_iterations count==0`). A carga planejada do modelo aberto foi aplicada inteira.
- **Todos os 15 endpoints com amostras** (`http_reqs{endpoint:X} count>0`). Nenhum "dentro do SLO" vem de falta de medição.

O erro da aplicação é medido pela métrica customizada `erros_aplicacao`, que só conta 5xx e falha de conexão ([`test/k6/utils/http.js`](../test/k6/utils/http.js)):

```javascript
export function registrarResposta(res, endpoint) {
  errosAplicacao.add(res.status === 0 || res.status >= 500, { endpoint });
  respostas4xx.add(res.status >= 400 && res.status < 500, { endpoint });
  return res;
}
```

O SLO é verificado endpoint a endpoint por thresholds gerados em [`test/k6/config/thresholds.js`](../test/k6/config/thresholds.js):

```javascript
for (const endpoint of ENDPOINTS) {
  t[`http_req_duration{endpoint:${endpoint}}`] = [`avg<=${SLO.latenciaMediaMs}`]; // 400
  t[`erros_aplicacao{endpoint:${endpoint}}`] = [`rate<=${SLO.taxaErroMax}`];     // 0.01
}
```

## 2. Resultado do k6: thresholds reprovados

Trecho da saída do terminal ([`evidencias/carga-console.txt`](evidencias/carga-console.txt)):

```
level=error msg="thresholds on metrics 'erros_aplicacao{endpoint:GET /orders},
  erros_aplicacao{endpoint:POST /orders}, http_req_duration{endpoint:GET /products},
  http_req_duration{endpoint:GET /search/products}' have been crossed"
```

Tabela gerada pelo `handleSummary` ([`evidencias/carga-slo-por-endpoint.md`](evidencias/carga-slo-por-endpoint.md)):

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

Comparação com a linha de base ([`evidencias/baseline-slo-por-endpoint.md`](evidencias/baseline-slo-por-endpoint.md)), com os mesmos fluxos e thresholds e carga baixa:

| Endpoint | Média baseline | Média carga | Erros baseline | Erros carga |
|---|---:|---:|---:|---:|
| `GET /search/products` | 54 ms | **1650 ms** (30x) | 0% | 0% |
| `GET /products` | 54 ms | **708 ms** (13x) | 0% | 0% |
| `POST /orders` | 55 ms | 56 ms | 0% | **88,56%** |
| `GET /orders` | 54 ms | 55 ms | 0% | **21,70%** |

### Web dashboard da execução de carga

Arquivo completo: [`evidencias/carga-dashboard.html`](evidencias/carga-dashboard.html).

![Overview do dashboard](evidencias/prints/01-dashboard-carga-overview.png)

O que o gráfico mostra:
- **HTTP Performance overview:** a vazão (Request Rate) sobe com a rampa e se estabiliza em ~80 req/s. Por volta de 08:00:00, quando passa de ~60 req/s, o p95 de todas as requests salta de ~200 ms para ~800 ms e fica lá durante o platô. Ele só volta a cair no rampdown, junto com a vazão. A taxa de falha (Request Failed) fica entre 2% e 4% do total de requests. São os 503 de `POST /orders` e `GET /orders`, diluídos entre os endpoints que não falham.
- **HTTP Request Duration:** o p99 chega a ~2 s no platô, que é o tempo de `GET /search/products`.

![Summary do dashboard](evidencias/prints/02-dashboard-carga-summary.png)

## 3. Detalhe de cada endpoint

### 3.1 `GET /search/products`: latência média de 1650 ms (SLO ≤ 400 ms)

- **Request feita pelo teste:** `GET /search/products?q=<termo>&category=<categoria>&minPrice=<min>&maxPrice=<max>&limit=20`, com os critérios lidos da massa [`data/buscas.json`](../test/k6/data/buscas.json). Código em [`services/catalogService.js`](../test/k6/services/catalogService.js), função `buscarProdutos`, chamada pela jornada de compra ([`flows/compraFlow.js`](../test/k6/flows/compraFlow.js)).
- **Medido:** média de 1650 ms, mediana de ~2000 ms, p95 de 2015 ms, máximo de 2030 ms, em 341 requests. Todas responderam 200.
- **Padrão:** as buscas feitas na rampa ainda saíram em ~50 ms. Depois que a vazão total passou de ~60 req/s, todas passaram a levar ~2 s. Esse salto abrupto, e não gradual, explica a média de 1650 ms com mediana de 2 s.

### 3.2 `GET /products`: latência média de 708 ms (SLO ≤ 400 ms)

- **Request feita pelo teste:** `GET /products?category=<categoria>&minPrice=<min>&maxPrice=<max>&page=<1..3>&limit=10`, função `listarProdutos` em [`services/catalogService.js`](../test/k6/services/catalogService.js). É a primeira request do modelo aberto ([`flows/navegacaoFlow.js`](../test/k6/flows/navegacaoFlow.js)), que a dispara 15 vezes por segundo no platô.
- **Medido:** média de 708 ms, mediana de ~800 ms, p95 de 816 ms, em 2505 requests. Todas responderam 200.
- **Padrão:** a degradação é em degraus: ~50 ms com pouca carga, ~200 ms na rampa e ~800 ms no platô. O gráfico de p95 do dashboard mostra exatamente esses degraus.

### 3.3 `POST /orders`: 88,56% de erros da aplicação (SLO ≤ 1%)

- **Request feita pelo teste:** `POST /orders` sem corpo, com `Authorization: Bearer <token do cliente>`, depois de `POST /cart/items` responder 201. O carrinho tem 1 item de um produto com estoque. Função `criarPedido` em [`services/orderService.js`](../test/k6/services/orderService.js).
- **Medido:** 302 de 341 requests responderam **HTTP 503** `{"error":"Falha temporária ao processar a solicitação"}`. A latência ficou normal (média de 56 ms). Nenhum 4xx.
- **Impacto no negócio:** só 39 das 341 jornadas de compra terminaram com pedido criado (`jornada_compra_sucesso` = 11,4%, `pedidos_criados` = 39). O cliente conclui o carrinho e não consegue comprar.

### 3.4 `GET /orders`: 21,70% de erros da aplicação (SLO ≤ 1%)

- **Request feita pelo teste:** `GET /orders` com `Authorization: Bearer <token do cliente>`, função `listarPedidos` em [`services/orderService.js`](../test/k6/services/orderService.js).
- **Medido:** 74 de 341 requests responderam **HTTP 503** (21,70%), com latência normal (média de 55 ms).

## 4. Reprodução manual com curl durante a carga

Para mostrar o problema fora do k6, repeti as requests com `curl`. Primeiro com a API ociosa e depois durante uma carga de fundo do k6 (só o modelo aberto, 20 it/s). O arquivo completo está em [`evidencias/requisicoes-sob-carga.txt`](evidencias/requisicoes-sob-carga.txt). Trechos:

```
## 1) Sem carga: referência
$ curl -X GET 'http://localhost:3001/products?category=Electronics&page=1&limit=10'
HTTP 200 | tempo total 0.052774s
$ curl -X POST 'http://localhost:3001/orders' -H 'Authorization: Bearer <token>'
HTTP 201 | tempo total 0.053555s

## 2) Durante o platô da carga de fundo (~80 req/s)
$ curl -X GET 'http://localhost:3001/products?category=Electronics&page=1&limit=10'
HTTP 200 | tempo total 0.803939s
$ curl -X POST 'http://localhost:3001/orders' -H 'Authorization: Bearer <token>'
HTTP 503 | tempo total 0.054206s
corpo: {"error":"Falha temporária ao processar a solicitação"}
   (5 de 5 tentativas de POST /orders responderam 503)
$ curl -X GET 'http://localhost:3001/orders' -H 'Authorization: Bearer <token>'
HTTP 503 | tempo total 0.054286s
   (4 de 5 tentativas de GET /orders responderam 503)
```

Nessa amostra manual, a única busca (`GET /search/products`) saiu rápida (55 ms). Na janela daquela request a vazão total ainda estava abaixo do limiar dela (ver seção 5). Uma request isolada não basta para provar esse endpoint. A evidência dele são as 341 amostras do k6 na seção 2.

## 5. Causa raiz (confirmada no código da API, depois do teste)

Os achados acima saíram só das medições. Para confirmar a hipótese de que a degradação depende da vazão total, li o código da API depois dos testes:

- [`src/middlewares/requestRate.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/middlewares/requestRate.js) registra **toda** request.
- [`src/services/requestRateMonitor.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/services/requestRateMonitor.js) conta quantas requests chegaram no último segundo.
- [`src/utils/performance.js`](https://github.com/tiagotaq/ecommerce_performance_lab_api/blob/main/src/utils/performance.js) aplica um perfil de atraso ou de erro conforme essa taxa:

| Endpoint | Perfil | Comportamento por taxa total (req/s no último segundo) |
|---|---|---|
| `GET /products` | `gradual-latency` | ≤30: 50 ms · ≤60: 200 ms · ≤100: **800 ms** · >100: 2500 ms |
| `GET /search/products` | `abrupt-latency` | ≤60: 50 ms · >60: **2000 ms** |
| `POST /orders` | `abrupt-errors` | ≤10: 0% · >10: **90% de 503** |
| `GET /orders` | `gradual-errors` | ≤30: 0% · ≤60: 15% · ≤100: **30%** · >100: 80% de 503 |

Isso bate com o que o teste mediu:
- `GET /products` ficou em ~800 ms no platô, quando a vazão estava entre 60 e 100 req/s, e em ~200 ms na rampa.
- `GET /search/products` passou abruptamente de 50 ms para 2000 ms.
- `POST /orders` deu 88,56% de erro, perto dos 90% do perfil, já que a API passa de 10 req/s logo no começo do teste.
- `GET /orders` deu 21,70%, entre os 15% da rampa e os 30% do platô.

Os outros 11 endpoints não passam por `applyProfile` e ficaram ≤ 28 ms com 0% de erro sob a mesma carga.

## 6. Como reproduzir

```bash
# terminal 1: API
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api && npm install && npm start

# terminal 2: teste (dentro de test/k6 deste repositório)
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/carga-dashboard.html k6 run tests/carga.test.js
cat reports/carga-slo-por-endpoint.md
```

Os números exatos variam um pouco a cada execução, porque a API sorteia os erros. O padrão se repete: na primeira execução deste trabalho, com a mesma carga, os valores foram 706 ms, 1670 ms, 89,6% e 24,2%.
