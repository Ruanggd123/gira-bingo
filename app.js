{
const { shuffledBag, letterFor, validGame } = window.BingoEngine;

const storageKey = 'gira-bingo-game-v1';
const $ = id => document.getElementById(id);
const els = {
  board: $('board'), history: $('history'), machine: $('machine'), resultBall: $('result-ball'),
  ballLetter: $('ball-letter'), ballNumber: $('ball-number'), drawCaption: $('draw-caption'),
  drawButton: $('draw-button'), drawButtonText: $('draw-button-text'), resetButton: $('reset-button'),
  drawnCount: $('drawn-count'), totalCount: $('total-count'), remainingCount: $('remaining-count'),
  latestBall: $('latest-ball'), historyCount: $('history-count'), gameStatus: $('game-status'), announcement: $('announcement'),
  saveStatus: $('save-status'), fullscreenButton: $('fullscreen-button')
};
let game;
let spinning = false;
let storageWorks = true;

function loadGame() {
  try { const saved = JSON.parse(localStorage.getItem(storageKey)); if (validGame(saved)) return saved; } catch { /* Storage can be unavailable. */ }
  return { total: 75, bag: shuffledBag(75), cursor: 0 };
}
function saveGame() {
  try { localStorage.setItem(storageKey, JSON.stringify(game)); storageWorks = true; }
  catch { storageWorks = false; }
  els.saveStatus.textContent = storageWorks ? 'A partida é salva automaticamente neste aparelho.' : 'Atenção: este navegador não permitiu salvar a partida. Use o site em uma aba normal.';
  els.saveStatus.classList.toggle('save-error', !storageWorks);
}
function label(number) { return `${letterFor(number, game.total)}${number}`; }

function renderBoard() {
  const drawn = new Set(game.bag.slice(0, game.cursor));
  const fragment = document.createDocumentFragment();
  if (game.total === 75) {
    for (let column = 0; column < 5; column++) {
      const group = document.createElement('div'); group.className = 'board-column';
      const heading = document.createElement('div'); heading.className = 'column-heading'; heading.textContent = 'BINGO'[column]; group.append(heading);
      for (let n = column * 15 + 1; n <= column * 15 + 15; n++) group.append(makeBoardCell(n, drawn));
      fragment.append(group);
    }
  } else {
    const group = document.createElement('div'); group.className = 'board-ninety';
    for (let n = 1; n <= 90; n++) group.append(makeBoardCell(n, drawn));
    fragment.append(group);
  }
  els.board.replaceChildren(fragment);
}
function makeBoardCell(n, drawn) {
  const cell = document.createElement('div'); cell.className = `board-cell${drawn.has(n) ? ' called' : ''}`;
  cell.textContent = n; cell.setAttribute('aria-label', `Pedra ${label(n)}${drawn.has(n) ? ', sorteada' : ', não sorteada'}`);
  return cell;
}
function renderHistory() {
  const numbers = game.bag.slice(0, game.cursor);
  if (!numbers.length) { els.history.innerHTML = '<p class="empty-history">As pedras aparecerão aqui conforme forem sorteadas.</p>'; return; }
  const fragment = document.createDocumentFragment();
  numbers.forEach((n, i) => {
    const chip = document.createElement('span'); chip.className = `history-chip${i === numbers.length - 1 ? ' newest' : ''}`;
    const order = document.createElement('small'); order.textContent = `#${i + 1}`;
    const value = document.createElement('strong'); value.textContent = label(n);
    chip.append(order, value); chip.setAttribute('aria-label', `${i + 1}ª pedra: ${label(n)}`); fragment.append(chip);
  });
  els.history.replaceChildren(fragment);
}
function render() {
  const count = game.cursor, latest = count ? game.bag[count - 1] : null;
  document.querySelectorAll('.mode').forEach(button => { const active = Number(button.dataset.mode) === game.total; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  els.drawnCount.textContent = count; els.totalCount.textContent = `/ ${game.total}`; els.remainingCount.textContent = game.total - count;
  els.latestBall.textContent = latest ? label(latest) : '—'; els.historyCount.textContent = `${count} ${count === 1 ? 'pedra' : 'pedras'}`;
  els.ballLetter.textContent = latest ? letterFor(latest, game.total) : '';
  els.ballNumber.textContent = latest ?? '?';
  els.resultBall.classList.toggle('has-result', Boolean(latest));
  els.drawCaption.textContent = count === game.total ? 'Todas as pedras foram sorteadas!' : latest ? (game.total === 75 ? `Letra ${letterFor(latest, game.total)} · Número ${latest}` : `Número ${latest} sorteado`) : 'Toque para revelar a primeira pedra';
  els.drawButtonText.textContent = count === game.total ? 'PARTIDA CONCLUÍDA' : 'GIRAR O GLOBO';
  els.drawButton.disabled = spinning || count === game.total;
  els.gameStatus.textContent = count === game.total ? 'FINALIZADO' : 'EM JOGO';
  renderBoard(); renderHistory();
}
function newGame(total) { game = { total, bag: shuffledBag(total), cursor: 0 }; saveGame(); render(); els.announcement.textContent = `Nova partida de ${total} pedras iniciada.`; }

function draw() {
  if (spinning || game.cursor >= game.total) return;
  spinning = true; els.drawButton.disabled = true; els.drawButtonText.textContent = 'GIRANDO...';
  els.drawCaption.textContent = 'Misturando as pedras...'; els.machine.classList.add('spinning');
  const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 1250;
  window.setTimeout(() => {
    game.cursor += 1; saveGame(); spinning = false;
    els.machine.classList.remove('spinning'); render();
    els.resultBall.classList.remove('pop'); void els.resultBall.offsetWidth; els.resultBall.classList.add('pop');
    const n = game.bag[game.cursor - 1]; els.announcement.textContent = `Pedra sorteada: ${letterFor(n, game.total) ? `${letterFor(n, game.total)}, ` : ''}${n}.`;
  }, delay);
}

try { game = loadGame(); saveGame(); render(); }
catch {
  els.drawButton.disabled = true;
  els.drawButtonText.textContent = 'NAVEGADOR INCOMPATÍVEL';
  els.drawCaption.textContent = 'Abra o site no Chrome, Safari ou Firefox atualizado.';
  els.saveStatus.textContent = 'Não foi possível iniciar o sorteio neste navegador.';
}
if (game) {
els.drawButton.addEventListener('click', draw);
if (!document.documentElement.requestFullscreen) els.fullscreenButton.hidden = true;
els.fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { els.fullscreenButton.hidden = true; }
});
document.addEventListener('fullscreenchange', () => { els.fullscreenButton.textContent = document.fullscreenElement ? '⛶ Sair da tela cheia' : '⛶ Tela cheia'; });
els.resetButton.addEventListener('click', () => { if (confirm('Começar uma nova partida? O sorteio atual será apagado.')) newGame(game.total); });
document.querySelectorAll('.mode').forEach(button => button.addEventListener('click', () => {
  const total = Number(button.dataset.mode); if (total === game.total || spinning) return;
  if (game.cursor > 0 && !confirm(`Mudar para ${total} pedras e começar uma nova partida?`)) return;
  newGame(total);
}));
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.repeat && !['BUTTON', 'INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { event.preventDefault(); draw(); }
});
}
}
