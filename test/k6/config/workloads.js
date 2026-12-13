import { env } from './env.js';

// Modelo FECHADO: a carga é definida pela quantidade de usuários virtuais.
// Rampup (subida), platô e rampdown (descida até 0) com stages.
export function compraModeloFechado({ vusPico = env.vusPico, plato = env.plato } = {}) {
  return {
    executor: 'ramping-vus',
    exec: 'jornadaDeCompra',
    startVUs: 0,
    stages: [
      { duration: '30s', target: Math.ceil(vusPico / 2) }, // rampup
      { duration: '30s', target: vusPico },                // rampup até o pico
      { duration: plato, target: vusPico },                // platô
      { duration: '30s', target: 0 },                      // rampdown
    ],
    gracefulRampDown: '30s',
    tags: { modelo: 'fechado' },
  };
}

// Modelo ABERTO: a carga é definida pela taxa de chegada (iterações iniciadas por segundo),
// independente de quanto a API demora para responder.
export function navegacaoModeloAberto({ taxaPico = env.taxaPico, plato = env.plato } = {}) {
  return {
    executor: 'ramping-arrival-rate',
    exec: 'navegacaoCatalogo',
    startRate: 1,
    timeUnit: '1s',
    // Cada iteração faz 4 requests; mesmo com a API lenta (~3 s por iteração no pior caso)
    // 3 x taxa VUs dão conta. maxVUs dá uma folga pequena (doc do k6 recomenda evitar folga grande).
    preAllocatedVUs: Math.max(5, taxaPico * 3),
    maxVUs: Math.max(10, taxaPico * 5),
    stages: [
      { duration: '30s', target: Math.ceil(taxaPico / 2) }, // rampup
      { duration: '30s', target: taxaPico },                // rampup até o pico
      { duration: plato, target: taxaPico },                // platô
      { duration: '30s', target: 0 },                       // rampdown
    ],
    tags: { modelo: 'aberto' },
  };
}

// Administrador mantendo o catálogo (modelo fechado, carga leve e constante) durante toda a execução,
// para medir POST /products e DELETE /products/:id junto com os outros cenários.
export function gestaoCatalogoAdmin({ plato = env.plato } = {}) {
  return {
    executor: 'constant-vus',
    exec: 'gestaoCatalogo',
    vus: 1,
    duration: somarDuracoes(['30s', '30s', plato, '30s']),
    tags: { modelo: 'fechado' },
  };
}

// Soma durações no formato do k6 ('30s', '2m', '1m30s') para alinhar cenários.
function somarDuracoes(lista) {
  const segundos = (d) => {
    let total = 0;
    for (const [, n, u] of d.matchAll(/(\d+)(h|m|s)/g)) total += Number(n) * { h: 3600, m: 60, s: 1 }[u];
    return total;
  };
  return `${lista.reduce((t, d) => t + segundos(d), 0)}s`;
}
