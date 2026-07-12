const $ = (id) => document.getElementById(id);
const QUESTION_COUNT = 10;
const HINT_INTERVAL = 6000;
const HARD_REVEAL_MISSES = 10;
const GACHA_COST = 30;
const COIN_STORAGE_KEY = "todoufuken-typing-coins";
const COLLECTION_STORAGE_KEY = "todoufuken-typing-specialties";
const ROMAN_ALTERNATIVES = {
  shi:["shi","si"], chi:["chi","ti"], tsu:["tsu","tu"], fu:["fu","hu"], ji:["ji","zi"],
  sha:["sha","sya"], shu:["shu","syu"], sho:["sho","syo"],
  cha:["cha","tya"], chu:["chu","tyu"], cho:["cho","tyo"],
  ja:["ja","zya"], ju:["ju","zyu"], jo:["jo","zyo"]
};
const ROMAN_TOKENS = Object.keys(ROMAN_ALTERNATIVES).sort((a,b) => b.length-a.length);
const els = Object.fromEntries(["start-screen","game","result","gacha","question-number","score","combo","mode-label","region","picture","picture-icon","picture-caption","japan-map","map-note","answer-name","hard-status","hint-timer","typing-line","typed","next","remaining","feedback","hints","rank","final-score","result-detail","result-icon","sound","coin-count","earned-coins","gacha-machine","gacha-effects","gacha-capsule","gacha-result","gacha-prefecture","specialty-collection","collection-count"].map(id => [id.replaceAll("-", "_"), $(id)]));
function loadCollection(){try{return JSON.parse(localStorage.getItem(COLLECTION_STORAGE_KEY)||"{}");}catch{return {};}}
const state = { mode:"easy", round:[], index:0, input:"", targetRoman:"", score:0, combo:0, misses:0, questionMisses:0, revealed:0, answerRevealed:false, startedAt:0, hintInterval:null, locked:false, sound:true, coins:Math.max(0,Number(localStorage.getItem(COIN_STORAGE_KEY))||0), collection:loadCollection(), returnScreen:"start" };
let audio;

function shuffle(items) { return [...items].sort(() => Math.random() - .5); }
function current() { return state.round[state.index]; }
function romanVariants(roman, index=0) {
  if(index===roman.length)return [""];
  const token=ROMAN_TOKENS.find(item=>roman.startsWith(item,index));
  const source=token?ROMAN_ALTERNATIVES[token]:[roman[index]];
  const rest=romanVariants(roman,index+(token?.length||1));
  return source.flatMap(prefix=>rest.map(suffix=>prefix+suffix));
}
async function buildMap() {
  const response = await fetch("assets/japan-prefectures-simplemaps.svg");
  if (!response.ok) throw new Error("日本地図を読み込めませんでした");
  els.japan_map.innerHTML = await response.text();
  const svg = els.japan_map.querySelector("svg");
  svg?.classList.add("gsi-map");
  svg?.removeAttribute("width");
  svg?.removeAttribute("height");
  // 南西端の細かな離島と下余白を表示範囲から外し、本土と沖縄本島を大きく見せる。
  svg?.setAttribute("viewBox","0 0 1000 710");
  svg?.setAttribute("preserveAspectRatio","xMidYMid meet");
  svg?.querySelectorAll('path[id^="JP"]').forEach(area=>{
    area.classList.add("prefecture");
    area.dataset.pref=String(Number(area.id.slice(2)));
  });
  if (!els.game.hidden && current()) focusMap(current());
}

function focusMap(prefecture) {
  const svg=els.japan_map.querySelector("svg");
  if(!svg)return;
  let active;
  svg.querySelectorAll(".prefecture").forEach(area=>{
    const selected=Number(area.dataset.pref)===prefecture.id+1;
    area.classList.toggle("active",selected);
    if(selected)active=area;
  });
  if(!active)return;
  const box=active.getBBox();
  const width=1000/3,height=710/3; // 元の表示範囲に対して、ぴったり3倍ズーム。
  const centerX=box.x+box.width/2,centerY=box.y+box.height/2;
  const x=Math.max(0,Math.min(1000-width,centerX-width/2));
  const y=Math.max(0,Math.min(846-height,centerY-height/2));
  svg.setAttribute("viewBox",`${x} ${y} ${width} ${height}`);
}
function beep(kind) {
  if (!state.sound) return;
  audio ||= new AudioContext(); const osc=audio.createOscillator(), gain=audio.createGain();
  const tones={key:[520,680,.05],miss:[130,80,.12],clear:[420,880,.28],hint:[620,760,.12]}; const [a,b,d]=tones[kind];
  osc.type=kind==="clear"?"triangle":"sine"; osc.frequency.setValueAtTime(a,audio.currentTime); osc.frequency.linearRampToValueAtTime(b,audio.currentTime+d); gain.gain.setValueAtTime(.045,audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d); osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime+d);
}
function start(mode) {
  clearInterval(state.hintInterval); Object.assign(state,{mode,round:shuffle(PREFECTURES).slice(0,QUESTION_COUNT),index:0,input:"",score:0,combo:0,misses:0,questionMisses:0,revealed:0,answerRevealed:false,locked:false});
  els.start_screen.hidden=true; els.result.hidden=true; els.gacha.hidden=true; els.game.hidden=false; $("gacha-button").disabled=true; els.mode_label.textContent=mode.toUpperCase(); els.mode_label.className=mode; renderCoins(); nextQuestion();
}
function nextQuestion() {
  clearInterval(state.hintInterval); state.input=""; state.questionMisses=0; state.revealed=0; state.answerRevealed=false; state.locked=false; state.startedAt=performance.now();
  const p=current(); if(!p){ finish(); return; }
  state.targetRoman=p.roman;
  els.question_number.textContent=state.index+1; els.region.textContent=p.region; els.picture_icon.textContent=p.icon; els.picture_caption.textContent=p.caption;
  els.picture.style.setProperty("--hue", (p.id*37)%360); els.answer_name.textContent=state.mode==="easy"?p.name:"？？？";
  els.answer_name.classList.toggle("secret",state.mode==="hard"); els.hard_status.hidden=state.mode!=="hard"; els.hard_status.querySelector("span").textContent=`あと${HARD_REVEAL_MISSES}ミスで県名公開`; els.hints.replaceChildren();
  focusMap(p);
  els.map_note.textContent=`${p.region}の光っている場所`;
  if(state.mode==="hard") state.hintInterval=setInterval(updateHints,100);
  render();
}
function updateHints() {
  const elapsed=performance.now()-state.startedAt; const shouldReveal=Math.min(3,Math.floor(elapsed/HINT_INTERVAL));
  while(state.revealed<shouldReveal) revealHint();
  if(state.revealed<3){ const remaining=HINT_INTERVAL-(elapsed%HINT_INTERVAL); els.hint_timer.style.width=`${100*(1-remaining/HINT_INTERVAL)}%`; }
}
function easyHints(p) {
  return [
    `名前は「${p.name[0]}」から始まるよ`,
    `「${p.caption}」で知られているよ`,
    p.hints[2]
  ];
}
function revealHint() {
  const p=current(), hint=document.createElement("div"); state.revealed++;
  const label=document.createElement("b"), text=document.createElement("span");
  label.textContent=`ヒント ${state.revealed}`; text.textContent=easyHints(p)[state.revealed-1];
  hint.append(label,text); els.hints.append(hint); beep("hint");
  if(state.revealed===3){ els.hard_status.querySelector("span").textContent=`あと${HARD_REVEAL_MISSES-state.questionMisses}ミスで県名公開`; clearInterval(state.hintInterval); }
}
function render() {
  const p=current(); if(!p)return; const roman=state.targetRoman||p.roman; els.score.textContent=String(state.score).padStart(5,"0"); els.combo.textContent=state.combo;
  els.typed.textContent=roman.slice(0,state.input.length); const next=roman[state.input.length]||""; els.next.textContent=state.mode==="hard"&&!state.answerRevealed?(next?"•":""):next;
  els.remaining.textContent=state.mode==="hard"&&!state.answerRevealed?"•".repeat(Math.max(0,roman.length-state.input.length-1)):roman.slice(state.input.length+1);
}
function type(letter) {
  if(state.locked||els.game.hidden||!/^[a-z]$/.test(letter)||!current())return;
  const p=current(), nextInput=state.input+letter, variants=romanVariants(p.roman), candidates=variants.filter(roman=>roman.startsWith(nextInput));
  if(!candidates.length){
    state.combo=0; state.misses++; state.questionMisses++; state.score=Math.max(0,state.score-25);
    if(state.mode==="hard"&&!state.answerRevealed){
      const remainingMisses=HARD_REVEAL_MISSES-state.questionMisses;
      if(remainingMisses<=0){ state.answerRevealed=true; els.answer_name.textContent=p.name; els.answer_name.classList.remove("secret"); els.hard_status.querySelector("span").textContent="10回ミス：県名公開！"; }
      else els.hard_status.querySelector("span").textContent=`あと${remainingMisses}ミスで県名公開`;
    }
    els.feedback.textContent="MISS! もう一度考えてみよう"; els.typing_line.classList.remove("miss"); void els.typing_line.offsetWidth; els.typing_line.classList.add("miss"); beep("miss"); render(); return;
  }
  state.input=nextInput;
  if(!state.targetRoman.startsWith(state.input))state.targetRoman=candidates[0];
  state.combo++; state.score+=100+Math.min(state.combo,20)*5; els.feedback.textContent=state.combo>=5?`${state.combo} COMBO! いい調子！`:"GOOD!"; beep("key"); render();
  if(candidates.includes(state.input)) correct();
}
function correct() {
  state.locked=true; clearInterval(state.hintInterval); const p=current(), seconds=(performance.now()-state.startedAt)/1000; state.score+=Math.max(0,Math.round(1000-seconds*40));
  els.answer_name.textContent=p.name; els.answer_name.classList.remove("secret"); els.feedback.textContent=`正解！ ${p.name} ✨`; els.quiz_card?.classList?.add("clear"); els.game.classList.add("celebrate"); beep("clear"); render();
  setTimeout(()=>{els.game.classList.remove("celebrate"); state.index++; nextQuestion();},1100);
}
function finish() {
  clearInterval(state.hintInterval); els.game.hidden=true; els.result.hidden=false; $("gacha-button").disabled=false; els.final_score.textContent=String(state.score).padStart(5,"0");
  const coinAccuracy=Math.round(1000/(1000+state.misses)*100), reward=20+Math.floor(coinAccuracy/10)+(state.mode==="hard"?10:0);
  state.coins+=reward; localStorage.setItem(COIN_STORAGE_KEY,String(state.coins)); els.earned_coins.textContent=reward; renderCoins(); coinFanfare();
  const accuracy=Math.round(1000/(1000+state.misses)*100), ranks=state.score>=16000?["日本地理の達人","👑"]:state.score>=12000?["都道府県マスター","🏆"]:state.score>=8000?["日本一周トラベラー","🗾"]:["かけだし旅行者","🎒"];
  els.rank.textContent=ranks[0]; els.result_icon.textContent=ranks[1]; els.result_detail.textContent=`正解 ${QUESTION_COUNT}問　・　ミス ${state.misses}回　・　正確さ ${accuracy}%`;
}
function renderCoins(){els.coin_count.textContent=state.coins;}
function renderCollection(){
  els.collection_count.textContent=SPECIALTIES.filter(item=>state.collection[item.id]).length;
  els.specialty_collection.replaceChildren(...SPECIALTIES.map(item=>{const count=state.collection[item.id]||0,card=document.createElement("div");card.className=`specialty-item rarity-${item.rarity}${count?" unlocked":""}`;card.innerHTML=`<span>${count?item.icon:"?"}</span><div><strong>${count?item.name:"？？？"}</strong><small>${count?`${item.prefecture}の特産品`:"まだ見つけていません"}</small><b>${"★".repeat(item.rarity)}</b></div>${count>1?`<em>×${count}</em>`:""}`;return card;}));
}
function coinFanfare(){if(!state.sound)return;[660,880,1100].forEach((frequency,i)=>setTimeout(()=>{audio||=new AudioContext();const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=frequency;gain.gain.setValueAtTime(.04,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.12);osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.12);},i*90));}
function showGacha(from="start"){
  clearInterval(state.hintInterval);state.returnScreen=from;els.start_screen.hidden=true;els.game.hidden=true;els.result.hidden=true;els.gacha.hidden=false;els.gacha_capsule.textContent="?";els.gacha_result.textContent=`1回 ${GACHA_COST}コイン`;els.gacha_prefecture.textContent="どこの特産品が出るかな？";els.gacha_machine.dataset.rarity="0";els.gacha_machine.classList.remove("reveal");renderCoins();renderCollection();
}
function hideGacha(){els.gacha.hidden=true;if(state.returnScreen==="result")els.result.hidden=false;else els.start_screen.hidden=false;}
function drawGacha(){
  if(state.coins<GACHA_COST){els.gacha_result.textContent=`あと ${GACHA_COST-state.coins}コイン必要です`;return;}
  state.coins-=GACHA_COST;const roll=Math.random()*100,rarity=roll<10?3:roll<40?2:1,pool=SPECIALTIES.filter(item=>item.rarity===rarity),item=pool[Math.floor(Math.random()*pool.length)];state.collection[item.id]=(state.collection[item.id]||0)+1;
  localStorage.setItem(COIN_STORAGE_KEY,String(state.coins));localStorage.setItem(COLLECTION_STORAGE_KEY,JSON.stringify(state.collection));renderCoins();renderCollection();els.gacha_capsule.textContent=item.icon;els.gacha_result.textContent=`${"★".repeat(item.rarity)} 「${item.name}」を発見！`;els.gacha_prefecture.textContent=`${item.prefecture}の特産品`;els.gacha_machine.dataset.rarity=String(item.rarity);
  els.gacha_effects.replaceChildren(...Array.from({length:18},(_,i)=>{const spark=document.createElement("i");spark.style.setProperty("--angle",`${i*20}deg`);return spark;}));els.gacha_machine.classList.remove("reveal");void els.gacha_machine.offsetWidth;els.gacha_machine.classList.add("reveal");coinFanfare();
}
function showStart(){clearInterval(state.hintInterval);els.result.hidden=true;els.game.hidden=true;els.gacha.hidden=true;els.start_screen.hidden=false;$("gacha-button").disabled=false;renderCoins();}

document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.mode)));
document.addEventListener("keydown",e=>{if(!e.repeat)type(e.key.toLowerCase())});
$("again").addEventListener("click",()=>start(state.mode)); $("back").addEventListener("click",showStart);
$("gacha-button").addEventListener("click",()=>showGacha("start")); $("result-gacha").addEventListener("click",()=>showGacha("result")); $("back-from-gacha").addEventListener("click",hideGacha); $("draw-gacha").addEventListener("click",drawGacha);
els.sound.addEventListener("click",()=>{state.sound=!state.sound;els.sound.textContent=state.sound?"♪ 音 ON":"♪ 音 OFF";els.sound.setAttribute("aria-pressed",state.sound)});
buildMap().catch(error=>{els.japan_map.textContent=error.message;console.error(error)});
renderCoins();
