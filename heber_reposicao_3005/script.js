// =============================================
// script.js – Cérebro do Dashboard SCADA
// Funções: validarAcesso, gerarListaMaquinas,
//          verificarStatus, monitorarSensor
// =============================================

// ── Variáveis globais ──────────────────────────────────────────
var sistemaAtivo    = false; // controla se o painel já foi iniciado
var emergenciaAtiva = false; // trava o sistema em caso de emergência
var tempoCritico    = 0;     // conta quantos segundos acima de 95°C


// ── Relógio ────────────────────────────────────────────────────
// Atualiza o relógio a cada 1 segundo
function atualizarRelogio() {
  var agora = new Date();
  var h = String(agora.getHours()).padStart(2, '0');
  var m = String(agora.getMinutes()).padStart(2, '0');
  var s = String(agora.getSeconds()).padStart(2, '0');
  document.getElementById('relogio').textContent = h + ':' + m + ':' + s;
}

setInterval(atualizarRelogio, 1000);
atualizarRelogio(); // chama imediatamente para não ficar "--:--:--"


// ── 1. validarAcesso() ─────────────────────────────────────────
// Usa if/else para verificar se o nome foi preenchido
function validarAcesso() {
  var nome  = document.getElementById('campoNome').value;
  var msgEl = document.getElementById('msgAcesso');

  if (nome.trim() === '') {
    // Campo vazio: mostra mensagem de erro em vermelho
    msgEl.textContent = 'Erro: informe o nome do operador.';
    msgEl.className   = 'msg msg-erro';

  } else {
    // Nome preenchido: libera o painel
    msgEl.textContent = 'Acesso liberado. Bem-vindo, ' + nome.trim() + '!';
    msgEl.className   = 'msg msg-ok';

    // Mostra a tag com o nome do operador
    var tag = document.getElementById('tagOperador');
    tag.textContent   = 'Operador: ' + nome.trim().toUpperCase();
    tag.style.display = 'inline-block';

    // Remove o blur e libera o painel principal
    var painel = document.getElementById('painelPrincipal');
    painel.classList.remove('bloqueado');
    painel.classList.add('ativo');

    // Só inicia os módulos uma vez
    if (!sistemaAtivo) {
      sistemaAtivo = true;
      gerarListaMaquinas();
      iniciarSensor();
      registrarLog('Acesso concedido: ' + nome.trim(), 'l-acesso');
    }
  }
}


// ── 2. gerarListaMaquinas() ────────────────────────────────────
// Usa um laço FOR para criar as opções do <select> dinamicamente
function gerarListaMaquinas() {
  var select   = document.getElementById('selectMaquina');
  var maquinas = ['Prensa 1', 'Torno 2', 'CNC 3', 'Robô Soldador 4', 'Esteira 5'];

  // O laço for evita repetir o mesmo código 5 vezes
  for (var i = 0; i < maquinas.length; i++) {
    var opcao         = document.createElement('option');
    opcao.value       = maquinas[i];
    opcao.textContent = maquinas[i];
    select.appendChild(opcao);
  }

  // Já exibe o status da primeira máquina
  verificarStatus(select.value);
}


// ── 3. verificarStatus() ───────────────────────────────────────
// Usa SWITCH para retornar um status diferente por máquina
function verificarStatus(maquina) {
  var statusEl = document.getElementById('statusMaquina');
  var status;

  switch (maquina) {
    case 'Prensa 1':
      status = 'Em operação';
      break;
    case 'Torno 2':
      status = 'Manutenção necessária';
      break;
    case 'CNC 3':
      status = 'Calibração em andamento';
      break;
    case 'Robô Soldador 4':
      status = 'Desligada';
      break;
    case 'Esteira 5':
      status = 'Em operação';
      break;
    default:
      status = 'Status desconhecido';
  }

  statusEl.textContent = status;
  registrarLog('Máquina selecionada: ' + maquina + ' — ' + status, 'l-maq');
}


// ── 4. monitorarSensor() ───────────────────────────────────────
// Simula leitura de temperatura e aplica a Cascata Lógica (if/else if/else)
function monitorarSensor() {
  // Se emergência ativa, para tudo
  if (emergenciaAtiva) return;

  // Gera uma temperatura aleatória entre 20°C e 110°C
  var temp = Math.floor(Math.random() * 91) + 20;

  // Pega os elementos do HTML
  var tempEl   = document.getElementById('tempValor');
  var barraEl  = document.getElementById('barraTemp');
  var statusEl = document.getElementById('tempStatus');

  // Atualiza o número na tela
  tempEl.textContent = temp;

  // Calcula a porcentagem para a barra (20°C = 0%, 110°C = 100%)
  var porcentagem = Math.round(((temp - 20) / 90) * 100);
  barraEl.style.width = porcentagem + '%';

  // ── Cascata Lógica ──────────────────────────
  if (temp < 50) {
    // Normal: cor verde
    tempEl.style.color          = '#1fd18a';
    barraEl.style.backgroundColor = '#1fd18a';
    statusEl.style.color         = '#1fd18a';
    statusEl.textContent         = 'Normal';
    tempoCritico = 0;

  } else if (temp >= 50 && temp <= 80) {
    // Alerta: cor laranja
    tempEl.style.color          = '#f5a623';
    barraEl.style.backgroundColor = '#f5a623';
    statusEl.style.color         = '#f5a623';
    statusEl.textContent         = 'Alerta';
    registrarLog('Sensor: ' + temp + '°C — Alerta', 'l-alerta');
    tempoCritico = 0;

  } else {
    // Perigo: cor vermelha e texto em maiúsculo
    tempEl.style.color          = '#e63946';
    barraEl.style.backgroundColor = '#e63946';
    statusEl.style.color         = '#e63946';
    statusEl.textContent         = 'PERIGO — SUPERAQUECIMENTO';
    registrarLog('Sensor: ' + temp + '°C — PERIGO', 'l-perigo');

    // Desafio Extra: conta tempo acima de 95°C
    if (temp > 95) {
      tempoCritico += 2; // cada tick = 2 segundos
      if (tempoCritico >= 5) {
        ativarEmergencia();
      }
    }
  }
}

// Inicia o sensor e o atualiza a cada 2 segundos (setInterval)
function iniciarSensor() {
  monitorarSensor(); // leitura imediata ao logar
  setInterval(monitorarSensor, 2000);
}


// ── Desafio Extra: Emergência ──────────────────────────────────
function ativarEmergencia() {
  if (emergenciaAtiva) return;
  emergenciaAtiva = true;

  // Bloqueia o painel novamente
  var painel = document.getElementById('painelPrincipal');
  painel.classList.remove('ativo');
  painel.classList.add('bloqueado');

  registrarLog('PARADA DE EMERGÊNCIA ATIVADA!', 'l-perigo');

  // Alerta obrigatório conforme o enunciado
  alert('PARADA DE EMERGÊNCIA ATIVADA!\nReinicialize a página para continuar.');
}


// ── Utilitário: registrarLog() ─────────────────────────────────
// Adiciona uma linha no log de eventos com horário
function registrarLog(mensagem, tipo) {
  var lista = document.getElementById('listaLog');
  var agora = new Date();
  var ts = String(agora.getHours()).padStart(2, '0') + ':' +
           String(agora.getMinutes()).padStart(2, '0') + ':' +
           String(agora.getSeconds()).padStart(2, '0');

  var item = document.createElement('li');
  item.className   = tipo || '';
  item.textContent = '[' + ts + '] ' + mensagem;

  // Adiciona no topo da lista
  lista.prepend(item);

  // Mantém no máximo 20 entradas no log
  if (lista.children.length > 20) {
    lista.removeChild(lista.lastChild);
  }
}


// ── Pressionar Enter no campo de nome também faz login ─────────
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('campoNome').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      validarAcesso();
    }
  });
});
