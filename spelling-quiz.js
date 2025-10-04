/* Advanced Spelling Quiz
 * Features: dynamic word loading, shuffle, stats, streak, accuracy, auto-play, adjustable auto-advance, dark mode,
 * export/import progress, keyboard shortcuts, end summary, retry missed.
 */
(function(){
  const VERSION = 2;
  const STORAGE_KEY = 'advSpellingQuizStateV2';
  const compliments = ["Excellent!","Great job!","Outstanding!","Brilliant!","Impressive!","Bravo!","You're on fire!","Superb!","Fantastic!","Nicely done!","Keep it up!","Well done!","You're amazing!","Marvelous!","Spectacular!,Wonderful","You're a star!","phenominal!","You're crushing it","You're unstoppable!","You're a rockstar!","You're nailing it!"];

  // Elements
  const el = id => document.getElementById(id);
  const answerInput = el('answerInput');
  const feedbackEl = el('feedback');
  const wordReveal = el('wordReveal');
  const posText = el('posText');
  const originText = el('originText');
  const defText = el('defText');
  const progressFill = el('progressFill');
  const statsPanel = {
    index: el('statIndex'),
    correct: el('statCorrect'),
    incorrect: el('statIncorrect'),
    streak: el('statStreak'),
    accuracy: el('statAccuracy')
  };
  const summaryPanel = el('summaryPanel');
  const summaryStats = el('summaryStats');
  const missedList = el('missedList');

  // Settings controls
  const shuffleToggle = el('shuffleToggle');
  const autoPlayToggle = el('autoPlayToggle');
  const darkModeToggle = el('darkModeToggle');
  const advanceDelaySelect = el('advanceDelaySelect');
  const importFile = el('importFile');

  // Buttons
  const btn = id => el(id);
  const submitBtn = btn('submitBtn');
  const playWordBtn = btn('playWordBtn');
  const playPOSBtn = btn('playPOSBtn');
  const playOriginBtn = btn('playOriginBtn');
  const playDefBtn = btn('playDefBtn');
  const playAllBtn = btn('playAllBtn');
  const prevBtn = btn('prevBtn');
  const nextBtn = btn('nextBtn');
  const skipBtn = btn('skipBtn');
  const restartBtn = btn('restartBtn');
  const exportBtn = btn('exportBtn');
  const retryMissedBtn = btn('retryMissedBtn');
  const restartFullBtn = btn('restartFullBtn');
  const closeSummaryBtn = btn('closeSummaryBtn');

  // State
  let words = []; // loaded dynamically
  let order = []; // index order
  let dictCache = new Map();
  let advanceTimer = null;
  let state = {
    version: VERSION,
    index: 0,
    correct: 0,
    incorrect: 0,
    streak: 0,
    maxStreak: 0,
    results: {}, // word -> {correct:boolean, attempts:number}
    settings: {
      shuffle: false,
      autoPlay: false,
      darkMode: false,
      advanceDelay: '2000'
    },
    order: [],
    completed: false
  };

  function saveState(){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e){} }
  function loadState(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return;
      const saved = JSON.parse(raw);
      if(!saved || saved.version !== VERSION) return;
      state = {...state, ...saved};
    } catch(e){}
  }

  function applySettingsToUI(){
    shuffleToggle.checked = state.settings.shuffle;
    autoPlayToggle.checked = state.settings.autoPlay;
    darkModeToggle.checked = state.settings.darkMode;
    advanceDelaySelect.value = state.settings.advanceDelay;
    document.body.classList.toggle('dark', state.settings.darkMode);
  }

  function randomShuffle(arr){ for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; } return arr; }

  async function loadWords(){

    const fileName = document.getElementById('fileName').value.trim();
    document.getElementById('headerText').textContent = "Spelling Quiz - Level " + fileName;

    const res = await fetch('input-words-lists/' + fileName + '-bee.txt');
    const text = await res.text();
    words = text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    if(!state.order.length || state.order.length !== words.length){
      order = words.map((_,i)=>i);
      if(state.settings.shuffle) randomShuffle(order);
      state.order = order;
      state.index = 0;
    } else {
      order = state.order.slice();
    }
  }

  function currentWord(){ return words[ order[state.index] ]; }
  function progressPercent(){ return (state.index / Math.max(1, order.length)) *100; }

  function updateProgressUI(){
    statsPanel.index.textContent = `${state.index+1} / ${order.length}`;
    progressFill.style.width = `${Math.min(100, progressPercent())}%`;
  }

  function updateStatsUI(){
    statsPanel.correct.textContent = `Correct: ${state.correct}`;
    statsPanel.incorrect.textContent = `Incorrect: ${state.incorrect}`;
    statsPanel.streak.textContent = `Streak: ${state.streak}`;
    const totalAnswered = state.correct + state.incorrect;
    const acc = totalAnswered ? Math.round((state.correct / totalAnswered)*100) : 0;
    statsPanel.accuracy.textContent = `Accuracy: ${acc}%`;
  }

  function inferOriginHeuristic(word){
    const w = word.toLowerCase();
    if(/(tion|sion|ique|eau|oir|ette|elle|eaux)$/.test(w) || /[àâêîôûéèëïüçœæ]/.test(w)) return 'French';
    if(/(sch|kra|berg|stein|reich)$/.test(w)) return 'German';
    if(/(ski|wicz|icz)$/.test(w)) return 'Polish';
    if(/(ova|ovae|iev|yev|nik)$/.test(w)) return 'Slavic';
    if(/(ng|ao|zh|xi)/.test(w)) return 'Chinese (approx.)';
    if(/(allah|uddin|ullah|qur|sheikh)/.test(w)) return 'Arabic';
    if(/(kara|giri|bh|pur|ram|esh)$/.test(w)) return 'Indic';
    return 'Unknown';
  }

  async function fetchDictionary(word){
    const key = word.toLowerCase();
    if(dictCache.has(key)) return dictCache.get(key);
    try {
      const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if(!r.ok) throw 0;
      const j = await r.json();
      const entry = j[0] || {};
      const meaning = (entry.meanings && entry.meanings[0]) || {};
      const definition = (meaning.definitions && meaning.definitions[0] && meaning.definitions[0].definition) || '';
      const pos = meaning.partOfSpeech || '';
      const origin = entry.origin || inferOriginHeuristic(word);
      const data = {definition,pos,origin};
      dictCache.set(key,data); return data;
    } catch(e){
      const data = {definition:'',pos:'',origin:inferOriginHeuristic(word)};
      dictCache.set(key,data); return data;
    }
  }

  function clearFeedback(){ feedbackEl.textContent=''; feedbackEl.className='feedback'; }

  function prepareQuestion(){
    clearFeedback();
    wordReveal.textContent='(hidden)'; wordReveal.classList.remove('revealed');
    posText.textContent='-'; originText.textContent='-'; defText.textContent='-';
    answerInput.value='';
    focusAnswerInput();
    updateProgressUI(); updateStatsUI();
    if(state.settings.autoPlay) speak(currentWord());
  }

  // Ensure the text input reliably regains focus after navigation & microtasks
  function focusAnswerInput(select=false){
    if(!answerInput || state.completed) return;
    const attempt = () => {
      answerInput.focus({preventScroll:true});
      if(select) {
        try { answerInput.select(); } catch(e){}
      }
    };
    attempt();
    // Microtask & macrotask retries guard against other handlers stealing focus
    Promise.resolve().then(()=>{
      if(document.activeElement !== answerInput) attempt();
    });
    setTimeout(()=>{
      if(document.activeElement !== answerInput && !state.completed) attempt();
    },0);
  }

  function speak(text){ if(!('speechSynthesis' in window)||!text) return; const u=new SpeechSynthesisUtterance(text); u.lang='en-US'; window.speechSynthesis.speak(u); }
  function queueSpeak(lines){ if(!('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); let d=0; lines.forEach(line=>{ if(!line) return; const u=new SpeechSynthesisUtterance(line); u.lang='en-US'; setTimeout(()=>window.speechSynthesis.speak(u), d); d+= Math.max(900, line.split(' ').length*250); }); }

  async function fillInfo(revealWord=false){
    const w = currentWord();
    const data = await fetchDictionary(w);
    if(revealWord){
      wordReveal.textContent = w; wordReveal.classList.add('revealed');
      posText.textContent = data.pos || '-';
      originText.textContent = data.origin || '-';
      defText.textContent = data.definition || '(definition unavailable)';
    }
    return data;
  }

  function scheduleAdvance(){
    if(state.settings.advanceDelay === 'manual') return; // user manual
    if(advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(()=>{
      nextQuestion();
    }, parseInt(state.settings.advanceDelay,10));
  }

  function recordResult(correct){
    const w = currentWord();
    const r = state.results[w] || {correct:null, attempts:0};
    r.attempts += 1;
    if(correct && r.correct !== true){ r.correct = true; }
    if(!correct && r.correct === null){ r.correct = false; }
    state.results[w] = r;
  }

  async function submitAnswer(){
    if(state.completed) return; // ignore if finished
    const user = answerInput.value.trim();
    const w = currentWord();
    const data = await fillInfo(true);
    const correct = user.toLowerCase() === w.toLowerCase();
    recordResult(correct);
    if(correct){
      const compliment = compliments[Math.floor(Math.random()*compliments.length)];
      feedbackEl.textContent = compliment; feedbackEl.className='feedback correct'; speak(compliment);
      state.correct++; state.streak++; state.maxStreak = Math.max(state.maxStreak, state.streak);
    } else {
      feedbackEl.textContent = `Incorrect. Correct spelling: ${w}`; feedbackEl.className='feedback incorrect'; speak(`Incorrect. The correct spelling is ${w}`);
      state.incorrect++; state.streak=0;
      if(state.settings.advanceDelay === 'manual') focusAnswerInput(true);
    }
    saveState(); updateStatsUI();
    scheduleAdvance();
  }

  function nextQuestion(){
    if(state.index < order.length -1){
      state.index++; saveState(); prepareQuestion(); focusAnswerInput();
    } else {
      endQuiz();
    }
  }
  function prevQuestion(){ if(state.index>0){ state.index--; saveState(); prepareQuestion(); focusAnswerInput(); } }
  function skipQuestion(){ nextQuestion(); }

  function endQuiz(){
    state.completed = true; saveState();
    renderSummary();
    summaryPanel.classList.remove('hidden');
    document.getElementById('mainArea').classList.add('hidden');
  }

  function computeMissed(){
    return Object.entries(state.results).filter(([_,v]) => v.correct===false).map(([w])=>w);
  }

  function renderSummary(){
    const total = order.length;
    const answered = state.correct + state.incorrect;
    const acc = answered? Math.round(state.correct/answered*100):0;
    summaryStats.innerHTML = `
      <span>Total Words: <strong>${total}</strong></span>
      <span>Answered: <strong>${answered}</strong></span>
      <span>Correct: <strong>${state.correct}</strong></span>
      <span>Incorrect: <strong>${state.incorrect}</strong></span>
      <span>Accuracy: <strong>${acc}%</strong></span>
      <span>Max Streak: <strong>${state.maxStreak}</strong></span>`;
    missedList.innerHTML = '';
    computeMissed().forEach(w => {
      const li = document.createElement('li'); li.textContent = w; missedList.appendChild(li);
    });
  }

  function restart(shuffleRequested){
    state.index=0; state.correct=0; state.incorrect=0; state.streak=0; state.maxStreak=0; state.results={}; state.completed=false;
    state.settings.shuffle = shuffleRequested !== undefined ? shuffleRequested : state.settings.shuffle;
    order = words.map((_,i)=>i);
    if(state.settings.shuffle) randomShuffle(order);
    state.order = order; saveState();
    summaryPanel.classList.add('hidden');
    document.getElementById('mainArea').classList.remove('hidden');
    prepareQuestion();
  }

  function retryMissed(){
    const missed = computeMissed();
    if(!missed.length){ restart(); return; }
    const set = new Set(missed);
    order = words.map((w,i)=> set.has(w)? i : -1).filter(i=>i>=0);
    state.order = order; state.index=0; state.correct=0; state.incorrect=0; state.streak=0; state.maxStreak=0; state.results={}; state.completed=false;
    saveState(); summaryPanel.classList.add('hidden'); document.getElementById('mainArea').classList.remove('hidden'); prepareQuestion();
  }

  function exportProgress(){
    const blob = new Blob([JSON.stringify(state,null,2)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'spelling-progress.json'; a.click();
  }

  function importProgress(file){
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        if(data.version === VERSION && Array.isArray(data.order)){
          state = {...state, ...data};
          applySettingsToUI();
          order = state.order.slice();
          prepareQuestion();
          saveState();
          alert('Progress imported.');
        } else {
          alert('Invalid progress file.');
        }
      } catch(err){ alert('Failed to import.'); }
    };
    reader.readAsText(file);
  }

  function handleShortcut(e){
    if(e.target.tagName === 'INPUT') return; // do not intercept typing
    switch(e.key.toLowerCase()){
      case 'enter': submitAnswer(); break;
      case 'o': playOrigin(); break;
      case 'd': playDefinition(); break;
      case 'l': state.settings.autoPlay = !state.settings.autoPlay; autoPlayToggle.checked = state.settings.autoPlay; saveState(); break;
    }
  }

  function playWord(){ speak(currentWord()); }
  function playPOS(){ fetchDictionary(currentWord()).then(d=> speak(`Part of speech: ${d.pos||'unknown'}`)); }
  function playOrigin(){ fetchDictionary(currentWord()).then(d=> speak(`Origin: ${d.origin||'unknown'}`)); }
  function playDefinition(){ fetchDictionary(currentWord()).then(d=> speak(`Definition: ${d.definition||'not available'}`)); }
  function playAll(){ fetchDictionary(currentWord()).then(d=> queueSpeak([currentWord(), d.pos?`Part of speech: ${d.pos}`:'', d.origin?`Origin: ${d.origin}`:'', d.definition?`Definition: ${d.definition}`:''])); }

  // Event bindings
  submitBtn.addEventListener('click', submitAnswer);
  answerInput.addEventListener('keydown', e=>{ if(e.key==='Enter') submitAnswer(); });
  nextBtn.addEventListener('click', nextQuestion);
  prevBtn.addEventListener('click', prevQuestion);
  skipBtn.addEventListener('click', skipQuestion);
  playWordBtn.addEventListener('click', playWord);
  playPOSBtn.addEventListener('click', playPOS);
  playOriginBtn.addEventListener('click', playOrigin);
  playDefBtn.addEventListener('click', playDefinition);
  playAllBtn.addEventListener('click', playAll);
  restartBtn.addEventListener('click', ()=> restart());
  retryMissedBtn.addEventListener('click', retryMissed);
  restartFullBtn.addEventListener('click', ()=> restart(true));
  closeSummaryBtn.addEventListener('click', ()=> { summaryPanel.classList.add('hidden'); document.getElementById('mainArea').classList.remove('hidden'); });
  exportBtn.addEventListener('click', exportProgress);
  importFile.addEventListener('change', e=>{ if(e.target.files[0]) importProgress(e.target.files[0]); });
  shuffleToggle.addEventListener('change', ()=> { state.settings.shuffle = shuffleToggle.checked; restart(); saveState(); });
  autoPlayToggle.addEventListener('change', ()=> { state.settings.autoPlay = autoPlayToggle.checked; saveState(); });
  darkModeToggle.addEventListener('change', ()=> { state.settings.darkMode = darkModeToggle.checked; document.body.classList.toggle('dark', state.settings.darkMode); saveState(); });
  advanceDelaySelect.addEventListener('change', ()=> { state.settings.advanceDelay = advanceDelaySelect.value; saveState(); });
  document.addEventListener('keydown', handleShortcut);

  async function init(){
    loadState();
    await loadWords();
    order = state.order.slice();
    applySettingsToUI();
    updateProgressUI(); updateStatsUI();
    prepareQuestion();
  }

  init();
})();
