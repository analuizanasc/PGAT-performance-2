import { env } from '../config/env.js';
import { errosAplicacao, respostas4xx } from '../metrics/customMetrics.js';

export const url = (caminho) => `${env.baseUrl}${caminho}`;

// Parâmetros padrão de toda request: JSON, token (se houver) e a tag "endpoint"
// com o TEMPLATE da rota (sem ids), para agrupar métricas e evitar alta cardinalidade.
export function params(endpoint, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { headers, tags: { endpoint } };
}

// Classifica a resposta:
//  - erro da APLICAÇÃO: 5xx ou status 0 (timeout/conexão) -> métrica do SLO
//  - 4xx: não esperado neste teste (dados válidos) -> métrica de validade do teste
export function registrarResposta(res, endpoint) {
  errosAplicacao.add(res.status === 0 || res.status >= 500, { endpoint });
  respostas4xx.add(res.status >= 400 && res.status < 500, { endpoint });
  return res;
}

// Lê um campo do JSON sem quebrar a iteração quando o corpo não é JSON.
export function campo(res, caminho) {
  try {
    return res.json(caminho);
  } catch (e) {
    return undefined;
  }
}
