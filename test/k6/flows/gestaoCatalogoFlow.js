import { novoProduto } from '../factories/dataFactory.js';
import { criarProduto, removerProduto } from '../services/catalogService.js';
import { campo } from '../utils/http.js';
import { pensar } from '../utils/thinkTime.js';

// Administrador mantendo o catálogo durante a carga: cadastra um produto novo
// (nome único) e o remove em seguida. Usa o token do admin obtido no setup,
// para que POST /products e DELETE /products/:id também sejam medidos sob carga.
export function gestaoCatalogo({ runId, tokenAdmin }) {
  const criado = criarProduto(novoProduto(runId), tokenAdmin);
  const id = campo(criado, 'id'); // id reaproveitado na remoção
  pensar();
  if (id) removerProduto(id, tokenAdmin);
  pensar();
}
