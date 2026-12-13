# PGAT-performance-2: testes de performance com k6

Trabalho da disciplina de **Automação de Testes de Performance** da Pós-Graduação em Automação de Testes de Software (PGATS). Projeto de teste de carga com [Grafana k6](https://grafana.com/docs/k6/latest/) contra a **API de eCommerce** disponibilizada na disciplina: [tiagotaq/ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api).

## Sumário

- [Como executar](#como-executar)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Workload e cenários](#workload-e-cenários)
- [Onde cada conceito foi aplicado](#onde-cada-conceito-foi-aplicado)
- [Resultados](#resultados)
- [Bônus: endpoints fora do SLO](#bônus-endpoints-fora-do-slo)

## Como executar

### Pré-requisitos

- Node.js 18+ e npm (para a API)
- k6 instalado ([instalação oficial](https://grafana.com/docs/k6/latest/set-up/install-k6/)). Testado com **k6 v2.4.0**.
- Acesso à internet na primeira execução: o relatório usa a biblioteca `k6-summary` do [jslib.k6.io](https://jslib.k6.io/).

### 1. Subir a API

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

A API sobe em `http://localhost:3000` (para outra porta: `PORT=3001 npm start`). Os dados ficam em memória e são recriados a cada inicialização.

> **Reinicie a API antes de cada execução.** Cada execução cadastra clientes, cria pedidos e consome estoque, e esse estado fica na memória da API. Reiniciar garante que todas as execuções partem da mesma massa.

### 2. Rodar os testes

Em outro terminal, **dentro da pasta `test/k6`** deste repositório (os relatórios são gravados em `reports/`, relativo a essa pasta):

```bash
cd test/k6

# Teste de carga principal (modelo fechado + modelo aberto + admin ao mesmo tempo, ~4 min)
k6 run tests/carga.test.js

# Mesmo teste com o web dashboard exportado em HTML
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/carga-dashboard.html k6 run tests/carga.test.js

# Linha de base com carga baixa (1 VU e 1 chegada/s, ~2,5 min), para comparar
k6 run tests/baseline.test.js
```

Se a API estiver em outra porta, use `-e BASE_URL=http://localhost:3001` (foi o que usei nas execuções deste repositório, porque a porta 3000 estava ocupada na minha máquina).

> **O teste de carga termina com exit code 99 (thresholds reprovados).** É o resultado esperado: os thresholds de SLO são os valores informados pelo professor, e a API tem endpoints fora deles sob carga. Os thresholds não foram afrouxados para o teste passar. Ver [Bônus](#bônus-endpoints-fora-do-slo).

O teste não precisa de internet: a biblioteca `k6-summary` (oficial do k6, usada no relatório) está copiada em `utils/vendor/`.

### Variáveis de ambiente

Todas opcionais, passadas com `-e NOME=valor`:

| Variável | Padrão | Uso |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | endereço da API |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | administrador usado no `setup` |
| `SENHA_CLIENTES` | `Senha@123` | senha dos clientes cadastrados durante o teste |
| `VUS_PICO` | `20` | pico de usuários virtuais do modelo fechado |
| `TAXA_PICO` | `15` | pico de iterações por segundo do modelo aberto |
| `PLATO` | `2m` (`1m` no baseline) | duração do platô dos cenários |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | `1` / `3` | think time, em segundos |
| `PRODUTOS_SETUP` | `5` | produtos cadastrados pelo admin no `setup` |
| `REPORT_DIR` | `reports` | pasta onde o `handleSummary` grava os relatórios |

`VUS_PICO` e `TAXA_PICO` valem só para o `carga.test.js`; o baseline usa sempre 1 VU e 1 iteração/s.

Exemplo: `k6 run -e VUS_PICO=5 -e TAXA_PICO=3 -e PLATO=30s tests/carga.test.js`.

### Saídas

Cada execução grava em `test/k6/reports/` (pasta ignorada no git):

- `<teste>-slo-por-endpoint.md`: tabela endpoint a endpoint comparando com o SLO
- `<teste>-console.log`: saída do terminal, quando redirecionada
- `<teste>-summary.json`: resumo completo do k6
- `<teste>-dashboard.html`: web dashboard, quando exportado

As evidências das execuções usadas na entrega estão em [`docs/evidencias/`](docs/evidencias/).

## Estrutura do projeto

A organização segue os padrões vistos na pós (disciplinas de Arquitetura e de Padrões de Projeto): cada pasta tem um único motivo para mudar e as dependências vão num só sentido (`tests` → `flows` → `services` → `config`/`utils`).

```
test/k6/
├── config/
│   ├── env.js            # variáveis de ambiente com valores padrão
│   ├── thresholds.js     # SLO (global e por endpoint)
│   └── workloads.js      # cenários: modelo fechado e modelo aberto
├── data/
│   ├── buscas.json       # massa de dados externa (critérios de busca)
│   └── massaDeDados.js   # SharedArray que carrega o buscas.json
├── factories/
│   └── dataFactory.js    # geração de dados únicos (cliente, produto, id da execução)
├── metrics/
│   └── customMetrics.js  # métricas customizadas
├── services/             # uma camada por domínio da API: só HTTP, tag e checks
│   ├── authService.js
│   ├── catalogService.js
│   ├── cartService.js
│   └── orderService.js
├── flows/                # jornadas que orquestram os services
│   ├── preparacaoFlow.js # setup e teardown
│   ├── compraFlow.js     # jornada de compra (modelo fechado)
│   ├── navegacaoFlow.js  # navegação no catálogo (modelo aberto)
│   └── gestaoCatalogoFlow.js # admin cadastrando e removendo produtos
├── utils/
│   ├── http.js           # URL base, headers, token, tag de endpoint, erro da aplicação
│   ├── thinkTime.js      # sleep aleatório
│   ├── relatorio.js      # handleSummary: resumo + tabela de SLO por endpoint
│   └── vendor/           # cópia local da biblioteca k6-summary
├── tests/
│   ├── carga.test.js     # teste principal
│   └── baseline.test.js  # linha de base com carga baixa
└── reports/              # saídas das execuções (ignorada no git)
```

## Workload e cenários

### SLO e critérios do teste

O SLO informado pelo professor vale para **todos os endpoints**: latência média de até **400 ms** e no máximo **1% de erros da aplicação**. Os thresholds de `config/thresholds.js` estão em dois grupos:

| Grupo | Thresholds | Se falhar, significa |
|---|---|---|
| **SLO** (critério da API) | para cada endpoint: `http_req_duration{endpoint:X}` `avg<=400` e `erros_aplicacao{endpoint:X}` `rate<=0.01` | a API está fora do SLO naquele endpoint (**achado**) |
| **Validade do teste** | para cada endpoint: `http_reqs{endpoint:X}` `count>0` e `respostas_4xx{endpoint:X}` `rate==0`; e `dropped_iterations` `count==0` | a medição não vale: endpoint não medido, request inválida do script ou carga planejada não aplicada |

Por que esses critérios de validade:
- No k6, threshold de submétrica **sem amostras passa** (avg = 0). O `count>0` impede que um endpoint saia "dentro do SLO" sem ter sido medido.
- A massa e os payloads são válidos, então nenhum 4xx é esperado. Por isso o erro da aplicação (`erros_aplicacao`: 5xx e falha de conexão) é medido separado das respostas 4xx (`respostas_4xx`). Um 4xx indicaria bug do script ou comportamento inesperado da API a investigar, mas não entra na taxa de erro do SLO.
- `http_req_failed`, do próprio k6, mistura 4xx e 5xx. Por isso aparece no resumo só para diagnóstico, sem threshold.

### Cenários

`tests/carga.test.js` roda três cenários **ao mesmo tempo**:

| Cenário | Modelo | Carga | Jornada |
|---|---|---|---|
| `compra_modelo_fechado` | **fechado** (`ramping-vus`) | 0 → 10 VUs (30s) → 20 VUs (30s) → 20 VUs (2m) → 0 (30s) | cliente novo se cadastra, faz login, busca um produto, adiciona ao carrinho, fecha o pedido e acompanha |
| `navegacao_modelo_aberto` | **aberto** (`ramping-arrival-rate`) | 1 → 8 it/s (30s) → 15 it/s (30s) → 15 it/s (2m) → 0 (30s) | visitante lista produtos com filtro, abre um produto, consulta estoque e lista categorias |
| `gestao_catalogo_admin` | fechado (`constant-vus`) | 1 VU durante os 3m30s | administrador cadastra um produto novo e o remove |

O cenário do admin existe para que `POST /products` e `DELETE /products/:id` também sejam medidos sob carga, e não só no `setup` e no `teardown`.

**Dimensionamento do modelo aberto:** cada iteração de navegação levou mediana de ~0,8 s sob carga. Com 15 it/s, isso dá cerca de 15 × 0,8 = 12 VUs ocupados ao mesmo tempo. Foram pré-alocados 45 VUs (`TAXA_PICO × 3`), com `maxVUs` de 75, para cobrir picos de latência. Na execução não houve nenhuma iteração descartada.

`tests/baseline.test.js` usa os mesmos fluxos, cenários e thresholds, com 1 VU e 1 iteração/s. Ele mostra como a API se comporta com pouca carga.

## Onde cada conceito foi aplicado

| Conceito | Onde | Como foi aplicado |
|---|---|---|
| **Rampup e Rampdown (stages)** | `config/workloads.js`, funções `compraModeloFechado` e `navegacaoModeloAberto` | Os dois cenários têm `stages`: dois degraus de subida (rampup) até o pico, um platô e uma descida até `target: 0` (rampdown). No fechado o `target` é número de VUs; no aberto, iterações por segundo. |
| **Think Time (sleep)** | `utils/thinkTime.js` (função `pensar`), usada em `flows/compraFlow.js` e `flows/gestaoCatalogoFlow.js` | `sleep()` com tempo aleatório entre `THINK_TIME_MIN` e `THINK_TIME_MAX`. Na jornada de compra ele simula o cliente olhando a vitrine, decidindo a compra e conferindo o carrinho antes de fechar (como no exemplo da Maria na apostila). Há também uma pausa no fim da jornada, num `finally`, para o VU não disparar requests em sequência quando a jornada para no meio. No modelo aberto não há sleep no fim da iteração, porque o ritmo já vem da taxa de chegada. |
| **Checks** | `services/*.js` | Toda request dos services tem `check()` validando o status esperado **e** o conteúdo. Exemplos: o login retorna `token`; o produto retornado tem o `id` pedido; `GET /auth/me` devolve o e-mail do usuário do token; o pedido criado está `PENDING`; `GET /orders` contém o pedido recém-criado. O JSON é lido pela função `campo()` (`utils/http.js`), que não quebra quando a resposta de erro não é JSON. O `GET /status` do `setup` não tem check: se falhar, o teste é abortado. |
| **Thresholds** | `config/thresholds.js` | Para cada endpoint da lista `ENDPOINTS`, dois thresholds de **SLO**: `http_req_duration{endpoint:X}: avg<=400` e `erros_aplicacao{endpoint:X}: rate<=0.01`. Há também thresholds de **validade do teste**: `http_reqs{endpoint:X}: count>0`, `respostas_4xx{endpoint:X}: rate==0` e `dropped_iterations: count==0`. Detalhes e justificativa em [SLO e critérios do teste](#slo-e-critérios-do-teste). |
| **Geração dinâmica de dados únicos** | `factories/dataFactory.js` | A API rejeita e-mail repetido (409). Cada iteração cadastra um cliente novo, com e-mail que combina o **id da execução** (gerado uma vez no `setup` com `novoRunId`), o **id do VU** (`exec.vu.idInTest`) e a **iteração do VU** (`exec.vu.iterationInScenario`): `cliente.<runId>-vu<N>-it<M>@k6.teste`. Não colide entre VUs, iterações nem execuções. O `setup` e o cenário do admin também criam produtos com nome único (`novoProduto`). |
| **Reaproveitamento de dados de outra request** | `flows/compraFlow.js` e `flows/preparacaoFlow.js` | O `token` devolvido por `POST /auth/login` (`services/authService.js`, função `login`) vai no header `Authorization: Bearer` de `GET /auth/me`, `POST /cart/items`, `GET /cart`, `POST /orders`, `GET /orders` e `GET /orders/:id`. Também se reaproveitam: o `id` de um produto da busca (usado em detalhe, estoque e carrinho), o `id` do pedido criado (usado em `GET /orders/:id`), o token do admin obtido no `setup` (usado para cadastrar e remover produtos no `setup`, no cenário do admin e no `teardown`) e os ids dos produtos criados no `setup` (usados pelo modelo aberto). |
| **Variáveis de ambiente** | `config/env.js` | Toda configuração vem de `__ENV` com valor padrão: `BASE_URL`, credenciais, pico de VUs, taxa de chegada, platô, think time. Passadas com `-e NOME=valor` (tabela em [Variáveis de ambiente](#variáveis-de-ambiente)). |
| **Massa de dados em arquivo externo com SharedArray (Data Driven Test)** | `data/buscas.json` e `data/massaDeDados.js` | `buscas.json` tem 10 critérios de busca (termo, categoria e faixas de preço variadas, que sempre retornam produtos do seed). `massaDeDados.js` carrega o arquivo **uma vez**, no init context, numa `SharedArray`, compartilhada entre todos os VUs. A cada iteração os dois fluxos sorteiam uma linha (`sortearBusca`) para montar os filtros de `GET /search/products` e `GET /products`. |
| **Função setup** | `flows/preparacaoFlow.js` (função `preparar`), exportada como `setup` em `tests/*.test.js` | Roda uma vez antes dos VUs: confere `GET /status` (aborta com `exec.test.abort` se a API não responde), faz login do administrador, gera o id da execução e cadastra produtos com o token do admin. Retorna `{ runId, tokenAdmin, produtosCriados }`, que chega a cada VU como parâmetro das funções `jornadaDeCompra`, `navegacaoCatalogo` e `gestaoCatalogo`. O `teardown` (`limpar`) remove os produtos criados. |
| **Métricas customizadas** | `metrics/customMetrics.js`, alimentadas em `utils/http.js` (`registrarResposta`) e `flows/compraFlow.js` | `erros_aplicacao` (**Rate**, com tag `endpoint`): só conta 5xx e falha de conexão. É a métrica do SLO de erro por endpoint. `respostas_4xx` (**Rate**, com tag `endpoint`): prova que o teste não enviou request inválida. `jornada_compra_duracao` (**Trend**): tempo de ponta a ponta das jornadas concluídas, com think time. `jornada_compra_tempo_api` (**Trend**): soma só do tempo de resposta das requests dessas jornadas. `jornada_compra_sucesso` (**Rate**): jornadas que terminaram com pedido criado e consultado. `pedidos_criados` e `usuarios_cadastrados` (**Counter**). |
| **Carga com modelo fechado (VUs)** | `config/workloads.js`, funções `compraModeloFechado` (executor `ramping-vus`) e `gestaoCatalogoAdmin` (`constant-vus`) | A carga é a quantidade de usuários virtuais. Cada VU só começa a próxima iteração quando termina a anterior. |
| **Carga com modelo aberto (throughput)** | `config/workloads.js`, função `navegacaoModeloAberto` (executor `ramping-arrival-rate`) | A carga é a **taxa de chegada**: iterações iniciadas por segundo (`timeUnit: '1s'`), mesmo com a API lenta. `preAllocatedVUs` e `maxVUs` foram dimensionados para a taxa (ver [Dimensionamento](#cenários)). O threshold `dropped_iterations: count==0` reprova o teste se alguma iteração planejada não for iniciada. |
| **Modularização** | todo o `test/k6` (ver [Estrutura](#estrutura-do-projeto)) | ES modules (`import`/`export`) em camadas: config, dados, factories, métricas, services por domínio, flows e scripts de entrada curtos. Os dois testes reaproveitam os mesmos fluxos e thresholds e mudam só o workload. |

Outros recursos usados: `group()` para separar as etapas da jornada de compra; tag `endpoint` com o **template da rota** (ex.: `GET /products/:id`) para agrupar métricas sem estourar a cardinalidade; `handleSummary` (`utils/relatorio.js`) com o resumo padrão (`textSummary`) mais uma tabela de SLO por endpoint em Markdown; web dashboard exportado em HTML.

## Resultados

Execuções de 13/12/2026, k6 v2.4.0, macOS (Apple Silicon), API e k6 na mesma máquina, API reiniciada antes de cada execução. Os números variam um pouco entre execuções, porque a API sorteia os erros.

### Linha de base (carga baixa): todos os endpoints dentro do SLO

`k6 run -e BASE_URL=http://localhost:3001 tests/baseline.test.js`, exit code **0**: todos os thresholds passaram. Maior média: ~55 ms (`GET /products`, `GET /search/products`, `POST /orders`, `GET /orders`). Erro da aplicação de 0% em todos os endpoints. Tabela completa em [`docs/evidencias/baseline-slo-por-endpoint.md`](docs/evidencias/baseline-slo-por-endpoint.md).

### Carga (20 VUs + 15 it/s + admin): 4 endpoints fora do SLO

`k6 run -e BASE_URL=http://localhost:3001 tests/carga.test.js`, exit code **99**. Foram 13.589 requests em 3m35s (~63 req/s). Os thresholds de validade passaram: 0 iterações descartadas, 0 respostas 4xx e todos os 15 endpoints medidos. Só reprovaram os thresholds de SLO destes 4 endpoints:

| Endpoint | Requests | Média | p95 | Erros da aplicação | SLO |
|---|---:|---:|---:|---:|:---:|
| `GET /products` | 2505 | **708 ms** | 816 ms | 0,00% | **violado** (latência) |
| `GET /search/products` | 341 | **1650 ms** | 2015 ms | 0,00% | **violado** (latência) |
| `POST /orders` | 341 | 56 ms | 69 ms | **88,56%** | **violado** (erros) |
| `GET /orders` | 341 | 55 ms | 66 ms | **21,70%** | **violado** (erros) |
| demais 11 endpoints | | ≤ 28 ms | ≤ 34 ms | 0,00% | ok |

`GET /orders/:id` teve só 39 amostras: ele só é chamado quando `POST /orders` cria o pedido, e 88,56% das criações falharam.

Tabela completa em [`docs/evidencias/carga-slo-por-endpoint.md`](docs/evidencias/carga-slo-por-endpoint.md). O web dashboard dessa execução está em [`docs/evidencias/carga-dashboard.html`](docs/evidencias/carga-dashboard.html); baixe e abra no navegador.

## Bônus: endpoints fora do SLO

Os quatro endpoints acima violam o SLO só sob carga: com carga baixa, todos ficam bem abaixo dele. A análise completa está em [`docs/bonus-endpoints-fora-do-slo.md`](docs/bonus-endpoints-fora-do-slo.md), com a request de cada endpoint, as métricas, as evidências e como reproduzir.
