// Cópia local de https://jslib.k6.io/k6-summary/0.0.2/index.js (biblioteca oficial do k6),
// para o teste rodar sem internet.
import { textSummary } from './vendor/k6-summary-0.0.2.js';
import { ENDPOINTS, SLO } from '../config/thresholds.js';

const fmt = (v, casas = 0) => (v === undefined || v === null ? '-' : Number(v).toFixed(casas));

// Monta uma tabela endpoint a endpoint comparando com o SLO (avg <= 400 ms, erros <= 1%).
// Só usa submétricas que têm threshold, que são as que o k6 inclui no objeto do resumo.
export function tabelaSlo(data) {
  const linhas = [
    `| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros da aplicação | Respostas 4xx | Dentro do SLO? |`,
    `|---|---:|---:|---:|---:|---:|---:|:---:|`,
  ];
  for (const endpoint of ENDPOINTS) {
    const dur = data.metrics[`http_req_duration{endpoint:${endpoint}}`];
    const err = data.metrics[`erros_aplicacao{endpoint:${endpoint}}`];
    if (!dur || !dur.values || !dur.values.count) {
      linhas.push(`| ${endpoint} | 0 | - | - | - | - | - | sem amostras |`);
      continue;
    }
    const v = dur.values;
    const taxaErro = err && err.values ? err.values.rate : 0;
    const r4 = data.metrics[`respostas_4xx{endpoint:${endpoint}}`];
    const taxa4xx = r4 && r4.values ? r4.values.rate : 0;
    const ok = v.avg <= SLO.latenciaMediaMs && taxaErro <= SLO.taxaErroMax;
    linhas.push(
      `| ${endpoint} | ${v.count} | ${fmt(v.avg)} | ${fmt(v['p(95)'])} | ${fmt(v.max)} | ${fmt(taxaErro * 100, 2)}% | ${fmt(taxa4xx * 100, 2)}% | ${ok ? 'sim' : '**NÃO**'} |`,
    );
  }
  return linhas.join('\n');
}

// Pasta das saídas. Padrão "reports", relativo à pasta de onde o k6 é executado (test/k6).
const pastaRelatorios = __ENV.REPORT_DIR || 'reports';

export function gerarRelatorio(nomeTeste) {
  return function handleSummary(data) {
    const tabela = tabelaSlo(data);
    return {
      stdout: `${textSummary(data, { indent: ' ', enableColors: true })}\n\nSLO por endpoint (${nomeTeste})\n${tabela}\n`,
      [`${pastaRelatorios}/${nomeTeste}-slo-por-endpoint.md`]: `# SLO por endpoint: ${nomeTeste}\n\n${tabela}\n`,
      [`${pastaRelatorios}/${nomeTeste}-summary.json`]: JSON.stringify(data, null, 2),
    };
  };
}
