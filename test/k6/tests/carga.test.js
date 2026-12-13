// Teste de carga da API de eCommerce: três cenários simultâneos.
//  - compra_modelo_fechado: jornada de compra com N usuários virtuais (ramping-vus)
//  - navegacao_modelo_aberto: navegação no catálogo com taxa de chegada (ramping-arrival-rate)
//  - gestao_catalogo_admin: 1 administrador cadastrando e removendo produtos (constant-vus)
import { env } from '../config/env.js';
import { thresholds } from '../config/thresholds.js';
import { compraModeloFechado, navegacaoModeloAberto, gestaoCatalogoAdmin } from '../config/workloads.js';
import { preparar, limpar } from '../flows/preparacaoFlow.js';
import { gerarRelatorio } from '../utils/relatorio.js';

export { jornadaDeCompra } from '../flows/compraFlow.js';
export { navegacaoCatalogo } from '../flows/navegacaoFlow.js';
export { gestaoCatalogo } from '../flows/gestaoCatalogoFlow.js';

export const options = {
  scenarios: {
    compra_modelo_fechado: compraModeloFechado({ vusPico: env.vusPico, plato: env.plato }),
    navegacao_modelo_aberto: navegacaoModeloAberto({ taxaPico: env.taxaPico, plato: env.plato }),
    gestao_catalogo_admin: gestaoCatalogoAdmin({ plato: env.plato }),
  },
  thresholds,
  summaryTrendStats: ['count', 'avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};

export const setup = preparar;
export const teardown = limpar;
export const handleSummary = gerarRelatorio('carga');
