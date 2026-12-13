import http from 'k6/http';
import exec from 'k6/execution';
import { env } from '../config/env.js';
import { novoProduto, novoRunId } from '../factories/dataFactory.js';
import { login } from '../services/authService.js';
import { criarProduto, removerProduto } from '../services/catalogService.js';
import { campo, url } from '../utils/http.js';

// setup(): roda UMA vez antes dos VUs. Prepara o que todos vão usar e devolve
// os dados (cópia JSON) para cada VU: id da execução, token do admin e ids dos produtos criados.
export function preparar() {
  const status = http.get(url('/status'), { tags: { endpoint: 'GET /status' } });
  if (status.status !== 200) {
    exec.test.abort(`API indisponível em ${env.baseUrl} (status ${status.status}). Suba a API antes do teste.`);
  }

  const tokenAdmin = campo(login(env.adminEmail, env.adminPassword), 'token');
  if (!tokenAdmin) exec.test.abort('Não foi possível autenticar o administrador no setup.');

  const runId = novoRunId();
  const produtosCriados = [];
  for (let i = 1; i <= env.produtosSetup; i++) {
    // token gerado no login do admin reaproveitado para cadastrar produtos
    const res = criarProduto(novoProduto(runId, i, i), tokenAdmin);
    const id = campo(res, 'id');
    if (res.status === 201 && id) produtosCriados.push(id);
  }
  if (produtosCriados.length === 0) exec.test.abort('Nenhum produto foi criado no setup.');

  return { runId, tokenAdmin, produtosCriados };
}

// teardown(): limpa a massa criada no setup.
export function limpar({ tokenAdmin, produtosCriados }) {
  for (const id of produtosCriados) removerProduto(id, tokenAdmin);
}
