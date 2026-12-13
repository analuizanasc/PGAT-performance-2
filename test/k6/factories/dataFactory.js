import exec from 'k6/execution';

// Geração dinâmica de dados que NÃO podem se repetir (o e-mail é único na API: 409 se repetir).
// A chave combina: id da execução (gerado no setup) + VU + iteração do VU naquele cenário.
// Assim não há colisão entre VUs, entre iterações nem entre execuções diferentes do teste.
function chaveUnica(runId) {
  return `${runId}-vu${exec.vu.idInTest}-it${exec.vu.iterationInScenario}`;
}

const nomes = ['Ana', 'Bruno', 'Carla', 'Davi', 'Elisa', 'Fabio', 'Gabi', 'Hugo', 'Iara', 'Joao'];
const sobrenomes = ['Silva', 'Souza', 'Lima', 'Araujo', 'Costa', 'Rocha', 'Melo', 'Nunes'];
const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

export function novoCliente(runId, senha) {
  const chave = chaveUnica(runId);
  return {
    name: `${sortear(nomes)} ${sortear(sobrenomes)} ${chave}`,
    email: `cliente.${chave}@k6.teste`,
    password: senha,
  };
}

// Produto com nome único. No setup o sufixo é o índice; durante a carga, a chave do VU/iteração.
export function novoProduto(runId, sufixo = chaveUnica(runId), categoryId = 1 + Math.floor(Math.random() * 10)) {
  return {
    name: `Produto k6 ${runId}-${sufixo}`,
    description: 'Produto criado pelo teste de performance',
    categoryId,
    price: Number((10 + Math.random() * 990).toFixed(2)),
    stock: 100000,
  };
}

// Identificador da execução: gerado uma única vez no setup e repassado aos VUs.
export function novoRunId() {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
