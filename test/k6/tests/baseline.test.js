// Linha de base com carga baixa: os mesmos fluxos e o mesmo SLO do teste de carga,
// mas com 1 usuário no modelo fechado e 1 chegada por segundo no modelo aberto
// (VUS_PICO e TAXA_PICO não se aplicam aqui; PLATO padrão de 1m).
// Serve para comparar: o que está fora do SLO só sob carga aparece no carga.test.js.
import { thresholds } from '../config/thresholds.js';
import { compraModeloFechado, navegacaoModeloAberto, gestaoCatalogoAdmin } from '../config/workloads.js';
import { preparar, limpar } from '../flows/preparacaoFlow.js';
import { gerarRelatorio } from '../utils/relatorio.js';

export { jornadaDeCompra } from '../flows/compraFlow.js';
export { navegacaoCatalogo } from '../flows/navegacaoFlow.js';
export { gestaoCatalogo } from '../flows/gestaoCatalogoFlow.js';

export const options = {
  scenarios: {
    compra_modelo_fechado: compraModeloFechado({ vusPico: 1, plato: __ENV.PLATO || '1m' }),
    navegacao_modelo_aberto: navegacaoModeloAberto({ taxaPico: 1, plato: __ENV.PLATO || '1m' }),
    gestao_catalogo_admin: gestaoCatalogoAdmin({ plato: __ENV.PLATO || '1m' }),
  },
  thresholds,
  summaryTrendStats: ['count', 'avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};

export const setup = preparar;
export const teardown = limpar;
export const handleSummary = gerarRelatorio('baseline');
