{
const { shuffledBag, letterFor, newTiebreakSession, drawTiebreakStone, finishTiebreakRound, startNextTiebreakRound, validTiebreakSession, validGame } = window.BingoEngine;

const storageKey = 'gira-bingo-game-v1';
const $ = id => document.getElementById(id);
const soundKey = 'gira-bingo-sound-v1';
const els = {
  board: $('board'), history: $('history'), machine: $('machine'), resultBall: $('result-ball'),
  ballLetter: $('ball-letter'), ballNumber: $('ball-number'), drawCaption: $('draw-caption'),
  drawButton: $('draw-button'), drawButtonText: $('draw-button-text'), resetButton: $('reset-button'),
  drawnCount: $('drawn-count'), totalCount: $('total-count'), remainingCount: $('remaining-count'),
  latestBall: $('latest-ball'), historyCount: $('history-count'), gameStatus: $('game-status'), announcement: $('announcement'),
  saveStatus: $('save-status'), fullscreenButton: $('fullscreen-button'), soundButton: $('sound-button'),
  recentBalls: $('recent-balls'), tiebreakGame: $('tiebreak-game'), tiebreakCurrent: $('tiebreak-current'),
  tiebreakTurn: $('tiebreak-turn'), tiebreakResult: $('tiebreak-result'), tiebreakButton: $('tiebreak-button'),
  tiebreakFinish: $('tiebreak-finish'), tiebreakRepeat: $('tiebreak-repeat'), tiebreakRestart: $('tiebreak-restart'),
  tiebreakRounds: $('tiebreak-rounds')
};
let game;
let spinning = false;
let tiebreakSpinning = false;
let storageWorks = true;
let soundEnabled = true;
let audioCtx;
let masterGain;
let compressor;

function loadSoundPreference() {
  try { const saved = localStorage.getItem(soundKey); if (saved === 'off') return false; if (saved === 'on') return true; } catch { /* ignore */ }
  return true;
}
function saveSoundPreference() {
  try { localStorage.setItem(soundKey, soundEnabled ? 'on' : 'off'); } catch { /* ignore */ }
}
function renderSoundButton() {
  if (!els.soundButton) return;
  els.soundButton.textContent = soundEnabled ? '🔊 Som ligado' : '🔇 Som desligado';
  els.soundButton.setAttribute('aria-pressed', String(soundEnabled));
  els.soundButton.setAttribute('aria-label', soundEnabled ? 'Desativar som' : 'Ativar som');
}
function ensureAudio() {
  if (!soundEnabled) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 1.0;
    compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 24;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    masterGain.connect(compressor).connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') { audioCtx.resume().catch(() => {}); }
  return audioCtx;
}
function connectOutput(node) {
  if (masterGain) node.connect(masterGain);
  else node.connect(audioCtx.destination);
}
function tone({ freq = 440, endFreq = freq, duration = 0.14, type = 'sine', volume = 0.12, when = 0, attack = 0.01, release = 0.08, pan = 0 } = {}) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), start);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  let last = gain;
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan, start);
    gain.connect(p);
    last = p;
  }
  connectOutput(last);
  osc.start(start);
  osc.stop(start + duration + release);
}
function noiseBurst({ duration = 0.2, volume = 0.06, when = 0, highpass = 700, lowpass = 9000 } = {}) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(highpass, start);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(lowpass, start);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(hp).connect(lp).connect(gain);
  connectOutput(gain);
  source.start(start);
  source.stop(start + duration + 0.03);
}
const sfx = {
  click() {
    tone({ freq: 920, endFreq: 520, duration: 0.08, type: 'triangle', volume: 0.16, attack: 0.003, release: 0.04 });
    noiseBurst({ duration: 0.035, volume: 0.08, highpass: 1000, lowpass: 8000 });
  },
  spin() {
    // drum-roll / raffle tumble
    noiseBurst({ duration: 1.15, volume: 0.16, when: 0, highpass: 450, lowpass: 5000 });
    noiseBurst({ duration: 0.45, volume: 0.09, when: 0.12, highpass: 1600, lowpass: 9000 });
    const ticks = [0, 0.06, 0.12, 0.19, 0.27, 0.36, 0.46, 0.58, 0.72, 0.88, 1.04];
    ticks.forEach((when, i) => {
      const p = i / Math.max(1, ticks.length - 1);
      tone({ freq: 170 + (1 - p) * 260, endFreq: 80, duration: 0.06, type: 'square', volume: 0.055 - p * 0.02, when, attack: 0.001, release: 0.03, pan: i % 2 ? 0.18 : -0.18 });
      tone({ freq: 620 - p * 220, endFreq: 240, duration: 0.045, type: 'triangle', volume: 0.035, when: when + 0.008, attack: 0.001, release: 0.02 });
    });
    tone({ freq: 120, endFreq: 65, duration: 1.0, type: 'sine', volume: 0.11, when: 0.02, attack: 0.02, release: 0.12 });
  },
  reveal() {
    // pop + bright bingo chime
    noiseBurst({ duration: 0.08, volume: 0.14, when: 0, highpass: 700, lowpass: 8000 });
    tone({ freq: 140, endFreq: 70, duration: 0.12, type: 'sine', volume: 0.18, when: 0, attack: 0.002, release: 0.06 }); // thump
    tone({ freq: 523.25, duration: 0.14, type: 'triangle', volume: 0.16, when: 0.02, attack: 0.004, release: 0.07 }); // C5
    tone({ freq: 783.99, duration: 0.2, type: 'sine', volume: 0.2, when: 0.07, attack: 0.006, release: 0.1 }); // G5
    tone({ freq: 1046.5, duration: 0.28, type: 'sine', volume: 0.18, when: 0.14, attack: 0.008, release: 0.14 }); // C6
    tone({ freq: 1567.98, duration: 0.34, type: 'triangle', volume: 0.1, when: 0.2, attack: 0.01, release: 0.18 }); // G6 sparkle
    tone({ freq: 2093, duration: 0.18, type: 'sine', volume: 0.05, when: 0.24, attack: 0.01, release: 0.12 }); // C7 shimmer
  },
  complete() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    notes.forEach((freq, i) => {
      tone({ freq, duration: 0.32, type: 'sine', volume: 0.16, when: i * 0.1, attack: 0.008, release: 0.14 });
      tone({ freq: freq / 2, duration: 0.28, type: 'triangle', volume: 0.06, when: i * 0.1, attack: 0.01, release: 0.12 });
    });
    noiseBurst({ duration: 0.22, volume: 0.09, when: 0.04, highpass: 1000, lowpass: 10000 });
    tone({ freq: 130.81, duration: 0.5, type: 'sine', volume: 0.1, when: 0, attack: 0.01, release: 0.2 });
  },
  reset() {
    tone({ freq: 520, endFreq: 180, duration: 0.16, type: 'triangle', volume: 0.14, attack: 0.004, release: 0.07 });
    tone({ freq: 260, endFreq: 110, duration: 0.18, type: 'sine', volume: 0.08, when: 0.02, attack: 0.005, release: 0.08 });
  },
  toggle(on) {
    if (on) {
      tone({ freq: 523.25, duration: 0.09, type: 'sine', volume: 0.14, when: 0, attack: 0.005, release: 0.05 });
      tone({ freq: 1046.5, duration: 0.14, type: 'triangle', volume: 0.11, when: 0.05, attack: 0.005, release: 0.08 });
    } else {
      tone({ freq: 320, endFreq: 160, duration: 0.1, type: 'triangle', volume: 0.1, when: 0, attack: 0.005, release: 0.05 });
    }
  }
};

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (validGame(saved)) {
      if (saved.tiebreak && !validTiebreakSession(saved.tiebreak, saved.total)) delete saved.tiebreak;
      return saved;
    }
  } catch { /* Storage can be unavailable. */ }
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
function renderRecent() {
  const numbers = game.bag.slice(Math.max(0, game.cursor - 5), game.cursor).reverse();
  if (!numbers.length) { els.recentBalls.innerHTML = '<span class="recent-empty">Aguardando a primeira pedra</span>'; return; }
  const fragment = document.createDocumentFragment();
  numbers.forEach((n, i) => {
    const chip = document.createElement('span'); chip.className = `recent-chip${i === 0 ? ' current' : ''}`;
    chip.textContent = label(n); chip.setAttribute('aria-label', `${i === 0 ? 'Última pedra' : 'Pedra anterior'}: ${label(n)}`); fragment.append(chip);
  });
  els.recentBalls.replaceChildren(fragment);
}
function displayedTiebreakDraw(session) {
  const draws = session.rounds.at(-1).draws;
  if (['tied', 'finished'].includes(session.phase) && draws.length) {
    const highest = Math.max(...draws.map(draw => draw.number));
    return draws.find(draw => draw.number === highest);
  }
  return draws.at(-1);
}
function renderTiebreak() {
  const session = game.tiebreak || newTiebreakSession();
  const current = session.rounds.at(-1);
  const displayed = displayedTiebreakDraw(session);
  const nextId = session.phase === 'collecting' ? session.nextId : session.contenders[current.draws.length];
  els.tiebreakCurrent.textContent = displayed ? label(displayed.number) : '?';
  els.tiebreakTurn.textContent = displayed ? `RODADA ${session.round} · ${session.phase === 'tied' ? 'MAIOR PEDRA' : `GANHADOR ${displayed.id}`}` : `RODADA ${session.round}`;
  if (session.phase === 'collecting') {
    els.tiebreakResult.textContent = current.draws.length ? `${current.draws.length} ${current.draws.length === 1 ? 'pessoa já puxou' : 'pessoas já puxaram'}. Encerre quando todos jogarem.` : 'Cada ganhador puxa uma pedra por vez';
    els.tiebreakButton.textContent = `Puxar pedra para ganhador ${nextId}`;
  } else if (session.phase === 'replay') {
    els.tiebreakResult.textContent = `Rodada ${session.round}: ${current.draws.length} de ${session.contenders.length} empatados já puxaram.`;
    els.tiebreakButton.textContent = `Puxar pedra para ganhador ${nextId}`;
  } else if (session.phase === 'tied') {
    const highest = Math.max(...current.draws.map(draw => draw.number));
    els.tiebreakResult.textContent = `Empate na maior pedra ${label(highest)}: ganhadores ${session.contenders.join(' e ')}.`;
    els.tiebreakButton.textContent = `Iniciar rodada ${session.round + 1} entre empatados`;
  } else {
    const winner = session.contenders[0];
    const number = current.draws.find(draw => draw.id === winner).number;
    els.tiebreakResult.textContent = `Ganhador ${winner} venceu com a pedra ${label(number)}!`;
  }
  els.tiebreakButton.hidden = session.phase === 'finished';
  els.tiebreakButton.disabled = spinning || tiebreakSpinning;
  els.tiebreakFinish.hidden = session.phase !== 'collecting' || current.draws.length < 2;
  els.tiebreakFinish.disabled = spinning || tiebreakSpinning;
  els.tiebreakRepeat.hidden = !displayed || !('speechSynthesis' in window);
  els.tiebreakRepeat.disabled = spinning || tiebreakSpinning || !soundEnabled;
  els.tiebreakRestart.hidden = session.round === 1 && current.draws.length === 0;
  els.tiebreakRestart.disabled = spinning || tiebreakSpinning;
  const fragment = document.createDocumentFragment();
  session.rounds.forEach((round, index) => {
    const section = document.createElement('div'); section.className = 'tiebreak-round';
    const title = document.createElement('strong'); title.className = 'tiebreak-round-title'; title.textContent = `RODADA ${index + 1}`; section.append(title);
    const list = document.createElement('div'); list.className = 'tiebreak-round-list';
    const completed = index < session.round - 1 || ['tied', 'finished'].includes(session.phase);
    const highest = completed && round.draws.length ? Math.max(...round.draws.map(draw => draw.number)) : null;
    round.draws.forEach(draw => {
      const chip = document.createElement('span'); chip.className = `tiebreak-chip${draw.number === highest ? ' top' : ''}`;
      chip.textContent = `#${draw.id} · ${label(draw.number)}`;
      chip.setAttribute('aria-label', `Ganhador ${draw.id}, pedra ${label(draw.number)}${draw.number === highest ? ', maior da rodada' : ''}`);
      list.append(chip);
    });
    if (!round.draws.length) { const empty = document.createElement('span'); empty.className = 'tiebreak-list-empty'; empty.textContent = 'Aguardando pedras'; list.append(empty); }
    section.append(list); fragment.append(section);
  });
  els.tiebreakRounds.replaceChildren(fragment);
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
  els.drawButton.disabled = spinning || tiebreakSpinning || count === game.total;
  els.gameStatus.textContent = count === game.total ? 'FINALIZADO' : 'EM JOGO';
  renderBoard(); renderHistory(); renderRecent(); renderTiebreak();
}
function newGame(total, announce = true) {
  game = { total, bag: shuffledBag(total), cursor: 0 };
  saveGame();
  render();
  if (announce) {
    sfx.reset();
    els.announcement.textContent = `Nova partida de ${total} pedras iniciada.`;
  }
}

function draw() {
  if (spinning || tiebreakSpinning || game.cursor >= game.total) return;
  ensureAudio();
  sfx.click();
  sfx.spin();
  spinning = true; els.drawButton.disabled = true; els.tiebreakButton.disabled = true; els.drawButtonText.textContent = 'GIRANDO...';
  els.drawCaption.textContent = 'Misturando as pedras...'; els.machine.classList.add('spinning');
  const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 1250;
  window.setTimeout(() => {
    game.cursor += 1; saveGame(); spinning = false;
    els.machine.classList.remove('spinning'); render();
    els.resultBall.classList.remove('pop'); void els.resultBall.offsetWidth; els.resultBall.classList.add('pop');
    const n = game.bag[game.cursor - 1]; els.announcement.textContent = `Pedra sorteada: ${letterFor(n, game.total) ? `${letterFor(n, game.total)}, ` : ''}${n}.`;
    if (game.cursor === game.total) sfx.complete(); else sfx.reveal();
  }, delay);
}

function runTiebreak() {
  if (spinning || tiebreakSpinning) return;
  if (!game.tiebreak) game.tiebreak = newTiebreakSession();
  if (game.tiebreak.phase === 'tied') {
    startNextTiebreakRound(game.tiebreak);
    saveGame(); render();
    els.announcement.textContent = `Rodada ${game.tiebreak.round} apenas entre os ganhadores empatados.`;
    return;
  }
  if (game.tiebreak.phase === 'finished') return;
  ensureAudio(); sfx.click(); sfx.spin();
  tiebreakSpinning = true;
  els.tiebreakGame.classList.add('drawing');
  els.tiebreakButton.disabled = true; els.tiebreakFinish.disabled = true; els.tiebreakRestart.disabled = true; els.drawButton.disabled = true;
  els.tiebreakButton.textContent = 'Sorteando...';
  els.tiebreakResult.textContent = 'Puxando uma pedra...';
  const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 1250;
  window.setTimeout(() => {
    const drawn = drawTiebreakStone(game.tiebreak, game.total);
    saveGame(); tiebreakSpinning = false;
    els.tiebreakGame.classList.remove('drawing'); render(); sfx.reveal();
    speakTiebreakStone(drawn);
    els.announcement.textContent = `Ganhador ${drawn.id} puxou a pedra ${label(drawn.number)}. ${game.tiebreak.phase === 'finished' ? els.tiebreakResult.textContent : ''}`;
  }, delay);
}

function speakTiebreakStone(draw) {
  if (!soundEnabled || !('speechSynthesis' in window)) return;
  const letter = letterFor(draw.number, game.total);
  const speech = new SpeechSynthesisUtterance(`Ganhador ${draw.id}. ${letter ? `Letra ${letter}. ` : ''}Pedra ${draw.number}.`);
  speech.lang = 'pt-BR'; speech.rate = 0.9;
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(speech);
}

function finishTiebreak() {
  if (spinning || tiebreakSpinning || !game.tiebreak || game.tiebreak.phase !== 'collecting') return;
  finishTiebreakRound(game.tiebreak);
  saveGame(); render();
  if (game.tiebreak.phase === 'finished') sfx.complete();
  els.announcement.textContent = `${els.tiebreakResult.textContent} O bingo principal continua.`;
}

function restartTiebreak() {
  if (spinning || tiebreakSpinning) return;
  if (!confirm('Começar uma nova disputa da pedra maior? O bingo principal continuará igual.')) return;
  game.tiebreak = newTiebreakSession(); saveGame(); render();
  els.announcement.textContent = 'Nova disputa da pedra maior iniciada.';
}

soundEnabled = loadSoundPreference();
renderSoundButton();
try { game = loadGame(); saveGame(); render(); }
catch {
  els.drawButton.disabled = true;
  els.drawButtonText.textContent = 'NAVEGADOR INCOMPATÍVEL';
  els.drawCaption.textContent = 'Abra o site no Chrome, Safari ou Firefox atualizado.';
  els.saveStatus.textContent = 'Não foi possível iniciar o sorteio neste navegador.';
}
if (game) {
els.drawButton.addEventListener('click', draw);
els.tiebreakButton.addEventListener('click', runTiebreak);
els.tiebreakFinish.addEventListener('click', finishTiebreak);
els.tiebreakRestart.addEventListener('click', restartTiebreak);
els.tiebreakRepeat.addEventListener('click', () => { if (game.tiebreak) { const displayed = displayedTiebreakDraw(game.tiebreak); if (displayed) speakTiebreakStone(displayed); } });
els.soundButton?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  saveSoundPreference();
  renderSoundButton();
  if (soundEnabled) { ensureAudio(); sfx.toggle(true); } else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  renderTiebreak();
});
if (!document.documentElement.requestFullscreen) els.fullscreenButton.hidden = true;
els.fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { els.fullscreenButton.hidden = true; }
});
document.addEventListener('fullscreenchange', () => { els.fullscreenButton.textContent = document.fullscreenElement ? '⛶ Sair da tela cheia' : '⛶ Tela cheia'; });
els.resetButton.addEventListener('click', () => { if (spinning || tiebreakSpinning) return; if (confirm('Começar uma nova partida? O sorteio atual será apagado.')) { sfx.click(); newGame(game.total); } });
document.querySelectorAll('.mode').forEach(button => button.addEventListener('click', () => {
  const total = Number(button.dataset.mode); if (total === game.total || spinning || tiebreakSpinning) return;
  if (game.cursor > 0 && !confirm(`Mudar para ${total} pedras e começar uma nova partida?`)) return;
  sfx.click();
  newGame(total);
}));
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !event.repeat && !['BUTTON', 'INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { event.preventDefault(); draw(); }
});
}
}
