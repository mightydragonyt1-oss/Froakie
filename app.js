(() => {
  'use strict';
  const KEY = 'pocket-pond-save-v1';
  const initial = () => ({ hunger: 72, happiness: 78, energy: 82, sleeping: false, lastTick: Date.now() });
  let state;
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}');
    const base = initial();
    state = {
      hunger: Number.isFinite(stored.hunger) ? stored.hunger : base.hunger,
      happiness: Number.isFinite(stored.happiness) ? stored.happiness : base.happiness,
      energy: Number.isFinite(stored.energy) ? stored.energy : base.energy,
      sleeping: Boolean(stored.sleeping),
      lastTick: Number.isFinite(stored.lastTick) ? stored.lastTick : base.lastTick
    };
  } catch { state = initial(); }
  let toastTimer, animationTimer, bowlTimer, soundOn = false;
  const $ = id => document.getElementById(id);
  const clamp = n => Math.round(Math.max(0, Math.min(100, n)));
  function save() { state.lastTick = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
  function applyElapsed() {
    const hours = Math.min(72, Math.max(0, (Date.now() - (Number(state.lastTick) || Date.now())) / 3600000));
    if (state.sleeping) {
      state.energy = clamp(state.energy + hours * 300);
      if (state.energy >= 100) state.sleeping = false;
    } else {
      state.hunger = clamp(state.hunger - hours * 9);
      state.happiness = clamp(state.happiness - hours * 4);
      state.energy = clamp(state.energy - hours * 6);
    }
    state.lastTick = Date.now();
  }
  function mood() {
    if (state.sleeping) return ['Dreaming softly', 'Zzz… a cozy nap.', '☾'];
    if (state.hunger < 22) return ['A little peckish', 'My tummy is making tiny bubbles.', '♡'];
    if (state.energy < 20) return ['Ready for a rest', 'Could we find a comfy lily pad?', '☾'];
    if (state.happiness < 28) return ['Missing you', 'A little play would cheer me up.', '…'];
    if (state.happiness > 75 && state.hunger > 50) return ['Feeling bright', 'A new friend! I wonder what’s in the pond?', '✦'];
    return ['Pond-side and happy', 'It’s nice spending this little moment together.', '✧'];
  }
  function hint(value, type) {
    if (type === 'hunger') return value < 20 ? 'Very hungry — a berry would help' : value < 50 ? 'Could eat a little snack' : 'Nice and satisfied';
    if (type === 'happiness') return value < 25 ? 'A little play would cheer me up' : value < 55 ? 'Could use some company' : 'Loving this little life';
    return value < 20 ? 'Feeling sleepy' : value < 50 ? 'Could use a nap soon' : 'Ready for an adventure';
  }
  function render() {
    const m = mood(), hunger = 100 - state.hunger;
    $('hunger-value').textContent = `${hunger}%`; $('happiness-value').textContent = `${state.happiness}%`; $('energy-value').textContent = `${state.energy}%`;
    $('hunger-meter').style.width = `${hunger}%`; $('happiness-meter').style.width = `${state.happiness}%`; $('energy-meter').style.width = `${state.energy}%`;
    $('hunger-hint').textContent = hint(state.hunger, 'hunger'); $('happiness-hint').textContent = hint(state.happiness, 'happiness'); $('energy-hint').textContent = hint(state.energy, 'energy');
    $('mood-text').textContent = m[0]; $('pet-message').textContent = m[1]; $('mood-bubble').textContent = m[2]; $('pet-subtitle').textContent = 'Your little Froakie';
    $('sprite-wrap').setAttribute('aria-label', `Froakie, ${m[0].toLowerCase()}`); $('pet-sprite').setAttribute('aria-label', 'Pixel art Froakie');
    $('sprite-wrap').classList.toggle('is-sleeping', state.sleeping); $('habitat').classList.toggle('sleeping', state.sleeping);
    $('time-label').textContent = 'FROAKIE · YOUR BUDDY';
    $('sleep-label').textContent = state.sleeping ? 'Wake up' : 'Rest'; $('sleep-hint').textContent = state.sleeping ? 'Come back to play' : 'Take a little nap';
    document.querySelector('.mood-dot').style.background = state.sleeping ? '#9d93bd' : state.hunger < 20 || state.energy < 20 ? '#e49a7f' : '#69b99c';
  }
  function notify(message) {
    $('action-feedback').textContent = message;
    const toast = $('toast'); toast.textContent = message; toast.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
  }
  function chirp() {
    if (!soundOn) return;
    try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.frequency.value = 660; osc.type = 'sine'; gain.gain.setValueAtTime(.045, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .14); osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + .14); osc.onended = () => ctx.close(); } catch {}
  }
  function animatePet(action) {
    const wrap = $('sprite-wrap'), effect = $('action-effect');
    const effects = { feed: '🍓 ✨', play: '🫧 🫧', train: '💦 ✦', sleep: 'z  z  z', wake: '✧ ✨' };
    clearTimeout(animationTimer); wrap.dataset.action = action;
    wrap.classList.remove('animating'); effect.classList.remove('is-visible'); void wrap.offsetWidth;
    effect.textContent = effects[action] || '✦'; effect.classList.add('is-visible'); wrap.classList.add('animating');
    animationTimer = setTimeout(() => { wrap.classList.remove('animating'); effect.classList.remove('is-visible'); delete wrap.dataset.action; }, action === 'train' ? 1850 : action === 'feed' ? 3000 : 1350);
  }
  function fillBowl() {
    const bowl = $('bowl-food'), habitat = $('habitat');
    clearTimeout(bowlTimer); habitat.classList.remove('feeding'); void habitat.offsetWidth;
    bowl.style.display = 'inline'; $('food-bowl').setAttribute('aria-label', 'Bowl filled with colorful treats');
    habitat.classList.add('feeding');
    bowlTimer = setTimeout(() => {
      bowl.style.display = 'none'; habitat.classList.remove('feeding');
      $('food-bowl').setAttribute('aria-label', 'Empty food bowl');
    }, 2900);
  }
  function act(action) {
    if (action === 'sleep') {
      state.sleeping = !state.sleeping;
      notify(state.sleeping ? 'Sleep well, little Froakie. Energy will refill while you rest.' : 'Good morning! Let’s see what the pond is up to.');
    } else if (state.sleeping) { notify('Froakie is napping. Wake him up before starting an activity.'); return; }
    else if (action === 'feed') { state.hunger = clamp(state.hunger + 26); state.happiness = clamp(state.happiness + 3); state.energy = clamp(state.energy + 12); notify('Yum! That berry restored fullness and a little energy.'); }
    else if (action === 'play') { if (state.energy < 8) { notify('Froakie is too sleepy to play. A little rest first?'); return; } state.happiness = clamp(state.happiness + 18); state.hunger = clamp(state.hunger - 7); state.energy = clamp(state.energy - 10); notify('Bubble chase! Froakie had a lovely time.'); }
    else if (action === 'train') { if (state.energy < 15) { notify('Froakie needs more energy before training.'); return; } state.happiness = clamp(state.happiness + 7); state.hunger = clamp(state.hunger - 10); state.energy = clamp(state.energy - 16); notify('Lovely water-move practice!'); }
    save(); render(); animatePet(action === 'sleep' ? (state.sleeping ? 'sleep' : 'wake') : action);
    if (action === 'feed') fillBowl();
    chirp();
  }
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => act(button.dataset.action)));
  $('reset-button').addEventListener('click', () => {
    if (!window.confirm('Start over with a brand new Froakie save? This will erase the current pet’s progress.')) return;
    clearTimeout(bowlTimer); $('bowl-food').style.display = 'none'; $('habitat').classList.remove('feeding'); $('food-bowl').setAttribute('aria-label', 'Empty food bowl');
    state = initial(); save(); render(); notify('A fresh little adventure begins.');
  });
  $('sound-toggle').addEventListener('click', event => { soundOn = !soundOn; event.currentTarget.classList.toggle('off', !soundOn); event.currentTarget.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on'); notify(soundOn ? 'Little sounds are on.' : 'Little sounds are off.'); chirp(); });
  applyElapsed(); save(); render();
  setInterval(() => { applyElapsed(); save(); render(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { applyElapsed(); save(); render(); } });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
