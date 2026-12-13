import http from 'k6/http';
import { check } from 'k6';
import { url, params, registrarResposta, campo } from '../utils/http.js';

export function adicionarItem(token, productId, quantity) {
  const endpoint = 'POST /cart/items';
  const res = http.post(url('/cart/items'), JSON.stringify({ productId, quantity }), params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'carrinho: item adicionado (201)': (r) => r.status === 201,
    'carrinho: contém o produto': (r) => (campo(r, 'items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function consultarCarrinho(token) {
  const endpoint = 'GET /cart';
  const res = http.get(url('/cart'), params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'carrinho: status 200': (r) => r.status === 200,
    'carrinho: tem itens': (r) => (campo(r, 'items') || []).length > 0,
  });
  return res;
}
