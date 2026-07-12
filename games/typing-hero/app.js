const $ = (id) => document.getElementById(id);
const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const difficulties = {
  home: { keys: rows[1], label: "中央列だけ" },
  top: { keys: rows[0], label: "上の列だけ" },
  bottom: { keys: rows[2], label: "下の列だけ" },
  all: { keys: rows.join(""), label: "全部のキー" }
};
const enemies = [
  ["GOBLIN KNIGHT", "goblin"],
  ["ORC WARLORD", "orc"],
  ["DARK DRAGON", "dragon"]
];
const COIN_STORAGE_KEY = "typing-hero-coins";
const COLLECTION_STORAGE_KEY = "typing-hero-gacha-collection";
const GACHA_COST = 30;
const TIME_LIMIT_SECONDS = 60;
const HEROES = {
  mage: { label: "魔法使い", ariaLabel: "主人公：魔法使い" },
  archer: { label: "弓使い", ariaLabel: "主人公：弓使い" },
  swordsman: { label: "剣士", ariaLabel: "主人公：剣士" }
};
const HERO_ORDER = ["mage", "archer", "swordsman"];
const DEFAULT_HERO = "mage";
const ranks = [
  { min: 0, title: "駆け出し冒険者" }, { min: 2, title: "見習い剣士" },
  { min: 4, title: "一人前の戦士" }, { min: 6, title: "歴戦の冒険者" },
  { min: 8, title: "王国の騎士" }, { min: 10, title: "精鋭騎士団長" },
  { min: 12, title: "魔物狩りの達人" }, { min: 14, title: "救国の英雄" },
  { min: 16, title: "選ばれし勇者" }, { min: 18, title: "伝説の勇者" }
];
const rarityRates = [{ rarity: 1, rate: 55 }, { rarity: 2, rate: 25 }, { rarity: 3, rate: 12 }, { rarity: 4, rate: 6 }, { rarity: 5, rate: 2 }];
const prizeGroups = [
  { rarity: 1, prizes: [["equip-wood-sword", "🗡️", "木の剣", "冒険者が最初に手にする素朴な剣。"], ["equip-cloth-robe", "🥋", "旅人の服", "軽くて動きやすい丈夫な旅装。"], ["equip-round-shield", "🛡️", "丸い盾", "町の鍛冶屋で作られた小さな盾。"], ["equip-herb-pouch", "🌿", "薬草ポーチ", "森の香りが残る手縫いの小袋。"], ["equip-leather-boots", "🥾", "革のブーツ", "長い旅にも耐える履き慣れた靴。"]] },
  { rarity: 2, prizes: [["equip-silver-blade", "⚔️", "白銀の剣", "月明かりのような光を返す長剣。"], ["equip-hunter-bow", "🏹", "狩人の弓", "森の獣を狙うために磨かれた弓。"], ["equip-wolf-cloak", "🐺", "狼皮の外套", "北の寒風を防ぐ灰色のマント。"], ["equip-song-bell", "🔔", "旅楽師の鈴", "澄んだ音色が道行く人を励ます。"], ["equip-alchemy-flask", "⚗️", "錬金フラスコ", "不思議な色の液体が揺れる小瓶。"]] },
  { rarity: 3, prizes: [["equip-arcane-staff", "🪄", "星読みの杖", "先端の宝石に小さな星空が映る。"], ["equip-crimson-katana", "⚔️", "紅蓮の刀", "抜けば赤い残光を引く東方の名刀。"], ["equip-holy-armor", "✨", "聖騎士の鎧", "祈りの紋章が刻まれた純白の鎧。"], ["equip-shadow-mask", "🥷", "影縫いの面", "着けた者の気配を夜に溶かす仮面。"], ["equip-spirit-orb", "🔮", "幻獣の宝珠", "眠る幻獣の鼓動がかすかに伝わる。"]] },
  { rarity: 4, prizes: [["equip-dragon-lance", "🐉", "竜鱗の槍", "古竜の鱗を穂先に鍛えた灼熱の槍。"], ["equip-ancient-grimoire", "📕", "古代賢者の書", "失われた時代の知識を記した魔導書。"], ["equip-valkyrie-wings", "🪽", "戦乙女の翼", "空を駆けた戦乙女が残した羽飾り。"], ["equip-hero-crown", "👑", "勇者の王冠", "幾つもの王国に語り継がれる黄金冠。"], ["equip-demon-gauntlet", "🔥", "魔王の籠手", "握るたび紫炎が指先を包む籠手。"]] },
  { rarity: 5, prizes: [["equip-starblade", "🌟", "星界剣アステリオン", "星の欠片から生まれた光の大剣。"], ["equip-phoenix-mail", "🦅", "不死鳥の神衣", "尽きない炎をまとう伝説の装束。"], ["equip-galaxy-aegis", "🌌", "銀河盾コスモス", "その表面に無数の銀河が巡る神盾。"], ["equip-chronos-ring", "⌛", "時環クロノス", "一瞬だけ世界の時を忘れさせる指輪。"], ["equip-miracle-prism", "🌈", "奇跡の虹晶", "七色の願いを宿す、この世に一つの秘宝。"]] }
];
const gachaPrizes = prizeGroups.flatMap(({ rarity, prizes }) => prizes.map(([id, icon, name, description]) => ({ id, icon, name, description, rarity })));
const loadCoins = () => Math.max(0, Number(localStorage.getItem(COIN_STORAGE_KEY)) || 0);
function loadCollection() { try { return JSON.parse(localStorage.getItem(COLLECTION_STORAGE_KEY) || "{}"); } catch { return {}; } }
const els = { time: $("time-left"), defeated: $("defeated-count"), score: $("score"), coins: $("coin-count"), hp: $("hp-bar"), enemyHp: $("enemy-hp"), enemyName: $("enemy-name"), field: $("battlefield"), hero: $("hero"), enemy: $("enemy"), enemyCard: $("enemy-card"), slash: $("slash"), damage: $("damage"), message: $("message"), japanese: $("japanese"), typed: $("typed"), nextKey: $("next-key"), remaining: $("remaining"), feedback: $("feedback"), keyboard: $("keyboard"), result: $("result"), finalScore: $("final-score"), finalDefeated: $("final-defeated"), rankStars: $("rank-stars"), rankTitle: $("rank-title"), detail: $("result-detail"), sound: $("sound"), gacha: $("gacha"), gachaResult: $("gacha-result"), gachaCapsule: $("gacha-capsule"), gachaMachine: $("gacha-machine"), gachaEffects: $("gacha-effects"), gachaRarity: $("gacha-rarity"), collection: $("gacha-collection") };
els.difficulty = $("difficulty"); els.menu = $("start-menu"); els.hud = $("hud"); els.typingPanel = $("typing-panel");
const state = { index: 0, input: "", score: 0, combo: 0, maxCombo: 0, correctKeys: 0, coins: loadCoins(), collection: loadCollection(), hp: 100, locked: false, sound: true, difficulty: "all", round: [], misses: 0, defeated: 0, timeLeft: TIME_LIMIT_SECONDS, finished: false, timerStarted: false };
let audio, timerId, keyNoiseBuffer;

function setHero(heroId) {
  const id = HEROES[heroId] ? heroId : DEFAULT_HERO;
  els.hero.dataset.character = id;
  els.hero.setAttribute("aria-label", HEROES[id].ariaLabel);
  $("hero-toggle").textContent = HEROES[id].label;
}
function toggleHero() {
  const currentIndex = HERO_ORDER.indexOf(els.hero.dataset.character);
  setHero(HERO_ORDER[(currentIndex + 1) % HERO_ORDER.length]);
}

function practiceWords(keys, count = 10) {
  return Array.from({ length: count }, () => {
    let roman = "";
    const length = 3 + Math.floor(Math.random() * 4);
    while (roman.length < length) {
      const letter = keys[Math.floor(Math.random() * keys.length)];
      if (letter !== roman.at(-1)) roman += letter;
    }
    return { japanese: difficulties[state.difficulty].label, roman };
  });
}
function shuffledWords() {
  if (state.difficulty !== "all") return practiceWords(difficulties[state.difficulty].keys);
  return [...wordDictionary].sort(() => Math.random() - .5).slice(0, 10);
}
function updateKeyboardDifficulty() {
  const allowed = difficulties[state.difficulty].keys;
  els.keyboard.querySelectorAll("button").forEach((key) => {
    const enabled = allowed.includes(key.dataset.key);
    key.classList.toggle("disabled", !enabled);
    key.disabled = !enabled;
  });
}
function current() { return state.round[state.index % state.round.length]; }
function currentEnemy() {
  const progress = Math.min(state.index, state.round.length - 1) / state.round.length;
  return enemies[progress < .4 ? 0 : progress < .7 ? 1 : 2];
}
function render() {
  const word = current();
  els.time.textContent = Math.ceil(state.timeLeft);
  els.time.parentElement.classList.toggle("danger", state.timeLeft <= 10);
  els.defeated.textContent = state.defeated;
  els.score.textContent = String(state.score).padStart(6, "0");
  els.coins.textContent = state.coins;
  els.hp.style.width = `${state.hp}%`;
  if (!word) return;
  if (state.locked) {
    els.japanese.textContent = "";
    els.typed.textContent = "";
    els.nextKey.textContent = "";
    els.remaining.textContent = "";
    els.keyboard.querySelector(".next")?.classList.remove("next");
    return;
  }
  const nextKey = word.roman[state.input.length] || "";
  els.japanese.textContent = word.japanese;
  els.typed.textContent = word.roman.slice(0, state.input.length);
  els.nextKey.textContent = nextKey;
  els.remaining.textContent = word.roman.slice(state.input.length + 1);
  els.keyboard.querySelector(".next")?.classList.remove("next");
  els.keyboard.querySelector(`[data-key="${nextKey}"]`)?.classList.add("next");
  els.enemyHp.style.width = `${100 * (1 - state.input.length / word.roman.length)}%`;
}
function createKeyboard() {
  rows.forEach((row) => { const line = document.createElement("div");
    [...row].forEach((letter) => { const key = document.createElement("button"); key.textContent = letter.toUpperCase(); key.dataset.key = letter; key.addEventListener("click", () => type(letter)); line.append(key); });
    els.keyboard.append(line);
  });
}
function keyClickSound() {
  if (!state.sound) return;
  audio ||= new AudioContext();
  const now = audio.currentTime;

  if (!keyNoiseBuffer) {
    keyNoiseBuffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .035), audio.sampleRate);
    const samples = keyNoiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  const noise = audio.createBufferSource();
  const highpass = audio.createBiquadFilter();
  const clickGain = audio.createGain();
  noise.buffer = keyNoiseBuffer;
  highpass.type = "highpass";
  highpass.frequency.value = 1800 + Math.random() * 500;
  clickGain.gain.setValueAtTime(.035, now);
  clickGain.gain.exponentialRampToValueAtTime(.001, now + .026);
  noise.connect(highpass).connect(clickGain).connect(audio.destination);
  noise.start(now);
  noise.stop(now + .03);

  const clack = audio.createOscillator();
  const clackGain = audio.createGain();
  clack.type = "triangle";
  clack.frequency.setValueAtTime(165 + Math.random() * 35, now);
  clack.frequency.exponentialRampToValueAtTime(85, now + .045);
  clackGain.gain.setValueAtTime(.026, now);
  clackGain.gain.exponentialRampToValueAtTime(.001, now + .05);
  clack.connect(clackGain).connect(audio.destination);
  clack.start(now);
  clack.stop(now + .052);
}
function beep(kind) {
  if (!state.sound) return;
  audio ||= new AudioContext(); const osc = audio.createOscillator(); const gain = audio.createGain();
  const tones = { hit: [180, 95, .06], miss: [90, 55, .13], kill: [260, 620, .22], start: [220, 330, .1] };
  const [from, to, duration] = tones[kind]; osc.type = kind === "kill" ? "square" : "sawtooth"; osc.frequency.setValueAtTime(from, audio.currentTime); osc.frequency.exponentialRampToValueAtTime(to, audio.currentTime + duration); gain.gain.setValueAtTime(.055, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration); osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
}
function magicHitSound(magicType) {
  if (!state.sound) return;
  audio ||= new AudioContext();
  const now = audio.currentTime;
  const pitches = { fire: [150, 72], ice: [920, 310], lightning: [540, 120] };
  const [high, low] = pitches[magicType];
  [["square", high, .075, .065], ["sine", low, .16, .11]].forEach(([wave, frequency, duration, volume]) => {
    const osc = audio.createOscillator(); const gain = audio.createGain();
    osc.type = wave; osc.frequency.setValueAtTime(frequency, now); osc.frequency.exponentialRampToValueAtTime(Math.max(45, frequency * .55), now + duration);
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain).connect(audio.destination); osc.start(now); osc.stop(now + duration);
  });
}
function animateHit(letter, onImpact) {
  document.querySelector(`[data-key="${letter}"]`)?.classList.add("pressed");
  setTimeout(() => document.querySelector(`[data-key="${letter}"]`)?.classList.remove("pressed"), 90);
  const magicTypes = ["fire", "ice", "lightning"];
  const magicType = magicTypes[Math.floor((state.combo - 1) / 5) % magicTypes.length];
  const damage = 6 + Math.floor(state.combo * .8) + Math.floor(Math.random() * 6);
  const flightDuration = 720 + Math.floor(Math.random() * 260);
  const arcDirection = Math.random() < .5 ? -1 : 1;
  const arcHeight = arcDirection * (35 + Math.floor(Math.random() * 61));
  const projectile = document.createElement("i");
  projectile.className = `magic-projectile magic-${magicType}`;
  projectile.style.setProperty("--magic-scale", String(1 + Math.min(state.combo, 30) * .025));
  projectile.style.setProperty("--magic-duration", `${flightDuration}ms`);
  projectile.style.setProperty("--arc-y", `${arcHeight}px`);
  projectile.style.setProperty("--arc-y-soft", `${Math.round(arcHeight * .72)}px`);
  projectile.style.animation = "none";
  projectile.addEventListener("animationend", () => projectile.remove(), { once: true });
  els.field.append(projectile);
  const projectileRect = projectile.getBoundingClientRect();
  const enemyRectAtLaunch = els.enemy.getBoundingClientRect();
  const targetX = enemyRectAtLaunch.left + enemyRectAtLaunch.width / 2 - (projectileRect.left + projectileRect.width / 2);
  const targetY = enemyRectAtLaunch.top + enemyRectAtLaunch.height / 2 - (projectileRect.top + projectileRect.height / 2);
  projectile.style.setProperty("--magic-x-25", `${targetX * .25}px`);
  projectile.style.setProperty("--magic-x-50", `${targetX * .5}px`);
  projectile.style.setProperty("--magic-x-75", `${targetX * .75}px`);
  projectile.style.setProperty("--magic-x", `${targetX}px`);
  projectile.style.setProperty("--magic-y-25", `${targetY * .25 + arcHeight * .72}px`);
  projectile.style.setProperty("--magic-y-50", `${targetY * .5 + arcHeight}px`);
  projectile.style.setProperty("--magic-y-75", `${targetY * .75 + arcHeight * .72}px`);
  projectile.style.setProperty("--magic-y", `${targetY}px`);
  void projectile.offsetWidth;
  projectile.style.animation = `magic-fly ${flightDuration}ms linear forwards`;
  els.hero.classList.remove("attack");
  void els.hero.offsetWidth; els.hero.classList.add("attack");
  setTimeout(() => els.hero.classList.remove("attack"), 260);
  setTimeout(() => {
    if (!els.enemy.classList.contains("defeated")) { els.enemy.classList.remove("hurt"); void els.enemy.offsetWidth; els.enemy.classList.add("hurt"); }
    const impact = document.createElement("i");
    impact.className = `magic-impact impact-${magicType}`;
    const enemyRect = els.enemy.getBoundingClientRect();
    const fieldRect = els.field.getBoundingClientRect();
    const impactAngle = Math.random() * Math.PI * 2;
    const impactRadius = Math.sqrt(Math.random()) * 36;
    const impactCenterX = enemyRect.left - fieldRect.left + enemyRect.width / 2;
    const impactCenterY = enemyRect.top - fieldRect.top + enemyRect.height / 2;
    impact.style.left = `${impactCenterX - 64 + Math.cos(impactAngle) * impactRadius}px`;
    impact.style.top = `${impactCenterY - 64 + Math.sin(impactAngle) * impactRadius}px`;
    impact.addEventListener("animationend", () => impact.remove(), { once: true });
    els.field.append(impact);
    for (let i = 0; i < Math.min(3 + Math.floor(state.combo / 4), 9); i++) {
      const spark = document.createElement("i");
      spark.className = "hit-spark";
      spark.style.left = `${impactCenterX}px`;
      spark.style.top = `${impactCenterY}px`;
      spark.style.right = "auto";
      spark.style.bottom = "auto";
      spark.style.setProperty("--spark-angle", `${-105 + i * 35 + Math.random() * 18}deg`);
      spark.style.setProperty("--spark-distance", `${45 + Math.random() * 50}px`);
      spark.addEventListener("animationend", () => spark.remove(), { once: true });
      els.field.append(spark);
    }
    els.damage.textContent = `${damage}`; els.damage.className = `damage ${magicType}`; els.damage.style.left = `${impactCenterX - 24}px`; els.damage.style.top = `${impactCenterY - 34}px`; els.damage.style.right = "auto"; els.damage.style.bottom = "auto"; void els.damage.offsetWidth; els.damage.classList.add("show");
    magicHitSound(magicType);
    onImpact?.();
  }, Math.round(flightDuration * .86));
}
function type(letter) {
  if (state.locked || state.finished || !/^[a-z]$/.test(letter) || !current() || !difficulties[state.difficulty].keys.includes(letter)) return;
  keyClickSound();
  if (!state.timerStarted) startTimer();
  const expected = current().roman[state.input.length];
  if (letter !== expected) {
    state.combo = 0; state.misses++; state.hp = Math.max(1, state.hp - 4); els.feedback.textContent = `MISS! 次は「${expected.toUpperCase()}」`; els.field.classList.remove("shake"); void els.field.offsetWidth; els.field.classList.add("shake"); beep("miss"); render(); return;
  }
  state.input += letter; state.correctKeys++; state.combo++; state.maxCombo = Math.max(state.maxCombo, state.combo); state.score += 100 + state.combo * 10; els.feedback.textContent = state.combo >= 10 ? `${state.combo} HIT COMBO!` : "攻撃成功！";
  const isFinalHit = state.input === current().roman;
  if (isFinalHit) state.locked = true;
  animateHit(letter, isFinalHit ? defeatEnemy : null); beep("hit"); render();
}
function defeatEnemy() {
  state.locked = true; state.defeated++; state.score += 1000 + state.combo * 25;
  const coinReward = Math.max(1, Math.min(10, Math.ceil(state.combo / 3)));
  els.enemyHp.style.width = "0%"; els.enemy.classList.add("defeated"); els.field.classList.add("flash"); els.message.textContent = `ENEMY DEFEATED!  +${coinReward} COIN`; els.message.classList.add("show"); beep("kill"); render();
  setTimeout(() => { if (state.finished) return; state.coins += coinReward; localStorage.setItem(COIN_STORAGE_KEY, String(state.coins)); showCoinReward(coinReward); coinChime(state.combo); render(); }, 320);
  setTimeout(() => { if (state.finished) return; els.field.classList.remove("flash"); els.message.classList.remove("show"); state.index++; walkToNext(); }, 850);
}
function coinChime(combo) {
  if (!state.sound) return; audio ||= new AudioContext();
  [0, .075].forEach((offset, index) => { const osc = audio.createOscillator(); const gain = audio.createGain(); osc.type = "square"; osc.frequency.value = 920 + Math.min(combo, 20) * 12 + index * 330; gain.gain.setValueAtTime(.045, audio.currentTime + offset); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + offset + .11); osc.connect(gain).connect(audio.destination); osc.start(audio.currentTime + offset); osc.stop(audio.currentTime + offset + .12); });
}
function gachaFanfare(rarity) {
  if (!state.sound || rarity < 4) return;
  audio ||= new AudioContext();
  const notes = rarity === 5 ? [523, 659, 784, 1047, 1319] : [392, 523, 659, 784];
  notes.forEach((frequency, index) => {
    const startAt = audio.currentTime + index * .095;
    const osc = audio.createOscillator(); const gain = audio.createGain();
    osc.type = rarity === 5 ? "triangle" : "square"; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, startAt); gain.gain.exponentialRampToValueAtTime(.07, startAt + .015); gain.gain.exponentialRampToValueAtTime(.001, startAt + .22);
    osc.connect(gain).connect(audio.destination); osc.start(startAt); osc.stop(startAt + .24);
  });
}
function showCoinReward(reward) {
  for (let i = 0; i < Math.min(reward, 6); i++) { const coin = document.createElement("span"); coin.className = "coin-pop"; coin.style.setProperty("--coin-x", `${68 + Math.random() * 15}%`); coin.style.setProperty("--coin-delay", `${i * 35}ms`); coin.addEventListener("animationend", () => coin.remove(), { once: true }); els.field.append(coin); }
}
function renderCollection() {
  els.collection.replaceChildren(...gachaPrizes.map((prize) => { const count = state.collection[prize.id] || 0; const item = document.createElement("div"); item.className = `collection-item rarity-${prize.rarity}${count ? " unlocked" : ""}`; item.innerHTML = `<span>${count ? prize.icon : "?"}</span><strong>${count ? prize.name : "？？？"}</strong><em>${"★".repeat(prize.rarity)}</em><p>${count ? prize.description : "まだ見つけていない装備品"}</p><small>${count ? `所持 ×${count}` : "未発見"}</small>`; return item; }));
}
function showGacha() { if (!state.finished) return; els.field.hidden = true; document.querySelector(".typing-panel").hidden = true; els.result.hidden = true; els.gacha.hidden = false; els.gachaResult.textContent = `1回 ${GACHA_COST}コイン`; els.gachaCapsule.textContent = "?"; els.gachaRarity.textContent = ""; els.gachaMachine.dataset.rarity = "0"; els.gacha.classList.remove("high-rarity", "legendary"); renderCollection(); render(); }
function hideGacha() { els.gacha.hidden = true; if (state.finished) els.result.hidden = false; else { els.field.hidden = false; document.querySelector(".typing-panel").hidden = false; } render(); }
function drawGacha() {
  if (state.coins < GACHA_COST) { els.gachaResult.textContent = `あと ${GACHA_COST - state.coins}コイン必要です`; return; }
  state.coins -= GACHA_COST; let total = 0; const roll = Math.random() * 100; const rarity = rarityRates.find((entry) => { total += entry.rate; return roll < total; }).rarity; const pool = gachaPrizes.filter((prize) => prize.rarity === rarity); const prize = pool[Math.floor(Math.random() * pool.length)]; state.collection[prize.id] = (state.collection[prize.id] || 0) + 1; localStorage.setItem(COIN_STORAGE_KEY, String(state.coins)); localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(state.collection)); render(); renderCollection(); els.gachaCapsule.textContent = prize.icon; els.gachaResult.textContent = `${prize.name}を手に入れた！\n${prize.description}`; els.gachaRarity.textContent = "★".repeat(prize.rarity); els.gachaMachine.dataset.rarity = String(prize.rarity); els.gacha.classList.toggle("high-rarity", rarity >= 4); els.gacha.classList.toggle("legendary", rarity === 5); const effectCount = rarity >= 4 ? 18 + rarity * 4 : 4 + rarity * 3; els.gachaEffects.replaceChildren(...Array.from({ length: effectCount }, (_, i) => { const spark = document.createElement("i"); spark.className = rarity >= 4 && i % 3 === 0 ? "confetti" : ""; spark.style.setProperty("--spark-angle", `${360 / effectCount * i}deg`); spark.style.setProperty("--spark-distance", `${48 + rarity * 16 + (i % 3) * 16}px`); spark.style.setProperty("--spark-delay", `${(i % 5) * 25}ms`); return spark; })); els.gachaMachine.classList.remove("reveal"); void els.gachaMachine.offsetWidth; els.gachaMachine.classList.add("reveal"); gachaFanfare(rarity);
}
function walkToNext() {
  const enemy = currentEnemy();
  state.input = ""; els.hero.classList.remove("attack"); els.hero.classList.add("walk"); els.field.classList.add("scrolling"); els.enemy.className = "enemy actor incoming"; els.enemy.dataset.kind = enemy[1]; els.enemyName.textContent = enemy[0]; els.enemyCard.classList.add("hidden"); els.feedback.textContent = "次の敵へ移動中…"; render();
  setTimeout(() => { if (state.finished) return; els.hero.classList.remove("walk"); els.field.classList.remove("scrolling"); els.enemy.classList.remove("incoming", "defeated", "hurt"); els.enemyCard.classList.remove("hidden"); els.message.textContent = `${enemy[0]} APPEARS!`; els.message.classList.add("show"); beep("start"); render(); setTimeout(() => { if (state.finished) return; els.message.classList.remove("show"); state.locked = false; els.feedback.textContent = "タイピングで攻撃！"; render(); }, 520); }, 1050);
}
function getRank(defeated) { return [...ranks].reverse().find((rank) => defeated >= rank.min); }
function statRating(value, thresholds) { return 1 + thresholds.filter((threshold) => value >= threshold).length; }
function statStars(rating) { return `${"★".repeat(rating)}${"☆".repeat(5 - rating)}`; }
function startTimer() {
  state.timerStarted = true; const startedAt = performance.now();
  timerId = setInterval(() => { state.timeLeft = Math.max(0, TIME_LIMIT_SECONDS - (performance.now() - startedAt) / 1000); render(); if (state.timeLeft <= 0) finish(); }, 100);
}
function finish() {
  if (state.finished) return;
  state.finished = true; state.locked = true; clearInterval(timerId);
  const rank = getRank(state.defeated); const stars = ranks.indexOf(rank) + 1; const nextRank = ranks[stars];
  const elapsedMinutes = Math.max(.01, (TIME_LIMIT_SECONDS - state.timeLeft) / 60); const cpm = Math.round(state.correctKeys / elapsedMinutes); const accuracy = state.correctKeys + state.misses ? state.correctKeys / (state.correctKeys + state.misses) * 100 : 100; const cpmRating = statRating(cpm, [100, 180, 260, 340]); const accuracyRating = statRating(accuracy, [80, 90, 95, 98]);
  els.field.hidden = true; document.querySelector(".typing-panel").hidden = true; els.result.hidden = false; els.finalScore.textContent = String(state.score).padStart(6, "0"); els.finalDefeated.textContent = state.defeated; $("final-cpm").textContent = cpm; $("final-accuracy").textContent = accuracy.toFixed(1); $("cpm-stars").textContent = statStars(cpmRating); $("cpm-stars").setAttribute("aria-label", `CPM 星${cpmRating}`); $("accuracy-stars").textContent = statStars(accuracyRating); $("accuracy-stars").setAttribute("aria-label", `正確さ 星${accuracyRating}`); els.rankStars.textContent = `${"★".repeat(stars)}${"☆".repeat(10 - stars)}`; els.rankTitle.textContent = rank.title; els.detail.textContent = nextRank ? `次の称号「${nextRank.title}」まであと ${nextRank.min - state.defeated} 体` : `最大コンボ ${state.maxCombo} HIT・ミス ${state.misses} 回`; localStorage.setItem("typing-hero-best", Math.max(state.score, Number(localStorage.getItem("typing-hero-best") || 0)));
}
function showMenu() {
  clearInterval(timerId); state.locked = true; state.finished = false; els.menu.hidden = false; els.hud.hidden = true; els.field.hidden = true; els.typingPanel.hidden = true; els.result.hidden = true; els.gacha.hidden = true; $("restart").hidden = true; render();
}
function startFromMenu(difficulty) {
  els.difficulty.value = difficulty; start(); els.menu.hidden = true; els.hud.hidden = false; $("restart").hidden = false;
}
function showMenuGacha() {
  clearInterval(timerId); els.menu.hidden = true; els.hud.hidden = true; els.field.hidden = true; els.typingPanel.hidden = true; els.result.hidden = true; els.gacha.hidden = false; els.gachaResult.textContent = `1回 ${GACHA_COST}コイン`; els.gachaCapsule.textContent = "?"; els.gachaRarity.textContent = ""; els.gachaMachine.dataset.rarity = "0"; els.gacha.classList.remove("high-rarity", "legendary"); renderCollection(); render();
}
function start() {
  clearInterval(timerId); state.difficulty = els.difficulty.value; Object.assign(state, { index: 0, input: "", score: 0, combo: 0, maxCombo: 0, correctKeys: 0, hp: 100, locked: false, round: shuffledWords(), misses: 0, defeated: 0, timeLeft: TIME_LIMIT_SECONDS, finished: false, timerStarted: false }); updateKeyboardDifficulty(); els.field.hidden = false; document.querySelector(".typing-panel").hidden = false; els.result.hidden = true; els.gacha.hidden = true; els.enemy.className = "enemy actor"; els.enemy.dataset.kind = enemies[0][1]; els.enemyName.textContent = enemies[0][0]; els.feedback.textContent = "最初のキー入力から60秒！"; render();
}
document.addEventListener("keydown", (event) => { if (!event.repeat) type(event.key.toLowerCase()); });
$("restart").addEventListener("click", start); $("again").addEventListener("click", start); $("gacha-button").addEventListener("click", showGacha); $("back-to-game").addEventListener("click", hideGacha); $("draw-gacha").addEventListener("click", drawGacha); els.sound.addEventListener("click", () => { state.sound = !state.sound; els.sound.textContent = state.sound ? "音 ON" : "音 OFF"; els.sound.setAttribute("aria-pressed", state.sound); });
$("hero-toggle").addEventListener("click", toggleHero);
els.difficulty.addEventListener("change", start);
document.querySelectorAll("[data-difficulty]").forEach((button) => button.addEventListener("click", () => startFromMenu(button.dataset.difficulty)));
$("menu-gacha").addEventListener("click", showMenuGacha); $("back-to-game").addEventListener("click", showMenu); $("restart").addEventListener("click", showMenu); $("again").addEventListener("click", showMenu);
setHero(DEFAULT_HERO); createKeyboard(); start(); showMenu();
