// Dois grupos de thresholds, com papéis diferentes:
//
// 1) SLO informado pelo professor, válido para TODOS os endpoints da API:
//    latência média de até 400 ms e no máximo 1% de erros da aplicação.
//    É o critério de aprovação da API. Não foi ajustado ao que a API entrega:
//    se falhar, é achado (ver docs/bonus-endpoints-fora-do-slo.md).
//
// 2) Validade do teste: garantem que a medição vale. Se falharem, o problema é
//    do teste (carga não aplicada, endpoint não medido, request inválida), não do SLO.
export const SLO = {
  latenciaMediaMs: 400,
  taxaErroMax: 0.01,
};

// Todos os endpoints exercitados pelos fluxos. O nome é a tag "endpoint" usada nos services.
export const ENDPOINTS = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /auth/me',
  'GET /categories',
  'GET /products',
  'POST /products',
  'GET /products/:id',
  'GET /products/:id/stock',
  'DELETE /products/:id',
  'GET /search/products',
  'POST /cart/items',
  'GET /cart',
  'POST /orders',
  'GET /orders',
  'GET /orders/:id',
];

function sloPorEndpoint() {
  const t = {};
  for (const endpoint of ENDPOINTS) {
    t[`http_req_duration{endpoint:${endpoint}}`] = [`avg<=${SLO.latenciaMediaMs}`];
    t[`erros_aplicacao{endpoint:${endpoint}}`] = [`rate<=${SLO.taxaErroMax}`];
  }
  return t;
}

// Validade por endpoint:
//  - http_reqs count>0: no k6, threshold de submétrica SEM amostras passa (avg=0, rate=0);
//    este reprova o teste se algum endpoint do SLO não foi medido.
//  - respostas_4xx rate==0: a massa e os payloads são válidos, então nenhum 4xx é esperado.
//    Se aparecer, é bug do script (ex.: e-mail repetido) ou comportamento inesperado da API
//    a investigar. Fica fora do SLO, que mede só erros da aplicação (5xx).
function validadePorEndpoint() {
  const t = {};
  for (const endpoint of ENDPOINTS) {
    t[`http_reqs{endpoint:${endpoint}}`] = ['count>0'];
    t[`respostas_4xx{endpoint:${endpoint}}`] = ['rate==0'];
  }
  return t;
}

export const thresholds = {
  // 1) SLO por endpoint
  ...sloPorEndpoint(),

  // 2) Validade do teste
  ...validadePorEndpoint(),
  // Modelo aberto: toda iteração planejada precisa ter sido iniciada.
  dropped_iterations: ['count==0'],
};
