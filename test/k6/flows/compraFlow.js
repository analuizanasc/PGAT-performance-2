import { group } from 'k6';
import { env } from '../config/env.js';
import { novoCliente } from '../factories/dataFactory.js';
import { sortearBusca } from '../data/massaDeDados.js';
import { cadastrar, login, usuarioLogado } from '../services/authService.js';
import { buscarProdutos, detalharProduto, consultarEstoque } from '../services/catalogService.js';
import { adicionarItem, consultarCarrinho } from '../services/cartService.js';
import { criarPedido, listarPedidos, consultarPedido } from '../services/orderService.js';
import { campo } from '../utils/http.js';
import { pensar } from '../utils/thinkTime.js';
import {
  jornadaCompraDuracao, jornadaCompraTempoApi, jornadaCompraSucesso, pedidosCriados, usuariosCadastrados,
} from '../metrics/customMetrics.js';

// Jornada do cliente novo: cadastra, entra, procura um produto, coloca no carrinho e compra.
// Modelo fechado: cada VU só começa a próxima jornada quando termina esta.
export function jornadaDeCompra(dadosSetup) {
  const inicio = Date.now();
  const jornada = { tempoApi: 0 };
  let sucesso = false;
  try {
    sucesso = executarJornada(dadosSetup, jornada);
  } finally {
    // Think time no fim, mesmo se a jornada parar no meio: evita que um VU
    // entre em loop rápido de requests quando algo falha.
    pensar();
  }
  jornadaCompraSucesso.add(sucesso);
  if (sucesso) {
    jornadaCompraDuracao.add(Date.now() - inicio);
    jornadaCompraTempoApi.add(jornada.tempoApi);
  }
}

function executarJornada({ runId }, jornada) {
  const medir = (res) => { jornada.tempoApi += res.timings.duration; return res; };
  const cliente = novoCliente(runId, env.senhaClientes); // dados únicos
  let token;

  group('01 Cadastro e login', () => {
    const cadastro = medir(cadastrar(cliente));
    if (cadastro.status === 201) usuariosCadastrados.add(1);
    const resLogin = medir(login(cliente.email, cliente.password));
    token = campo(resLogin, 'token'); // token reaproveitado no resto da jornada
    if (token) medir(usuarioLogado(token, cliente.email));
  });
  if (!token) return false;

  pensar(); // o cliente olha a vitrine antes de buscar

  let produto;
  group('02 Busca do produto', () => {
    const busca = sortearBusca(); // linha da massa de dados externa (SharedArray)
    const resultado = medir(buscarProdutos({
      q: busca.termo, category: busca.categoria, minPrice: busca.precoMin, maxPrice: busca.precoMax, limit: 20,
    }));
    const itens = (campo(resultado, 'items') || []).filter((p) => p.stock > 0);
    if (itens.length === 0) return;
    produto = itens[Math.floor(Math.random() * itens.length)];
    medir(detalharProduto(produto.id)); // id reaproveitado da resposta da busca
    medir(consultarEstoque(produto.id));
  });
  if (!produto) return false;

  pensar(); // o cliente decide se compra

  let carrinhoOk = false;
  group('03 Carrinho', () => {
    carrinhoOk = medir(adicionarItem(token, produto.id, 1)).status === 201;
    if (carrinhoOk) medir(consultarCarrinho(token));
  });
  if (!carrinhoOk) return false;

  pensar(); // confere o carrinho antes de fechar

  let pedidoId;
  let consultou = false;
  group('04 Pedido e acompanhamento', () => {
    const pedido = medir(criarPedido(token));
    if (pedido.status === 201) {
      pedidosCriados.add(1);
      pedidoId = campo(pedido, 'id'); // id reaproveitado nas consultas
    }
    medir(listarPedidos(token, pedidoId));
    if (pedidoId) consultou = medir(consultarPedido(token, pedidoId)).status === 200;
  });

  return Boolean(pedidoId) && consultou;
}
