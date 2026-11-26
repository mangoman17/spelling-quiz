const inputFilePath = 'input-word-list/super-bee-2027.json';

/* Spelling Quiz App - See spelling-quiz.html for UI structure */
(function(){
  const VERSION = 1;
  const STORAGE_KEY = 'spellingQuizStateV1';
  const compliments = [
    "Excellent!",
    "Great job!",
    "Outstanding!",
    "Brilliant!",
    "Impressive!",
    "Bravo!",
    "You're on fire!",
    "Superb!",
    "Fantastic!",
    "Nicely done!",
    "Keep it up!",
    "Well done!",
    "You're amazing!",
    "Marvelous!",
    "Spectacular!",
    "Wonderful!",
    "You're a star!",
    "Phenomenal!",
    "You're crushing it!",
    "You're unstoppable!",
    "You're a rockstar!",
    "You're nailing it!"
  ];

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
  const levelSelect = el('levelSelect');
  // Settings controls
  const shuffleToggle = el('shuffleToggle');
  const autoPlayToggle = el('autoPlayToggle');
  const darkModeToggle = el('darkModeToggle');
  const advanceDelaySelect = el('advanceDelaySelect');
  const importFile = el('importFile');
  // Buttons
  const submitBtn = el('submitBtn');
  const playWordBtn = el('playWordBtn');
  const playPOSBtn = el('playPOSBtn');
  const playOriginBtn = el('playOriginBtn');
  const playDefBtn = el('playDefBtn');
  const playAllBtn = el('playAllBtn');
  const prevBtn = el('prevBtn');
  const nextBtn = el('nextBtn');
  const skipBtn = el('skipBtn');
  const restartBtn = el('restartBtn');
  const exportBtn = el('exportBtn');
  const retryMissedBtn = el('retryMissedBtn');
  const restartFullBtn = el('restartFullBtn');
  const closeSummaryBtn = el('closeSummaryBtn');

  // State
  let beeWordsData = [];
  let levelMap = new Map();
  let currentLevel = null;
  let words = [];
  let order = [];
  let advanceTimer = null;
  let state = {
    version: VERSION,
    index: 0,
    correct: 0,
    incorrect: 0,
    streak: 0,
    maxStreak: 0,
    results: {},
    settings: {
      shuffle: false,
      autoPlay: true,
      darkMode: true,
      advanceDelay: '3000'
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

  async function loadBeeWordsJson() {
    const res = await fetch(inputFilePath);
    beeWordsData = await res.json();
    levelMap.clear();
    beeWordsData.forEach(levelObj => {
      levelMap.set(levelObj.level, levelObj.words);
    });
    currentLevel = beeWordsData[0]?.level || null;
    updateLevelSelector();
    loadWordsForLevel(currentLevel);
  }

  function updateLevelSelector() {
    if (!levelSelect) return;
    levelSelect.innerHTML = '';
    beeWordsData.forEach(levelObj => {
      const opt = document.createElement('option');
      opt.value = levelObj.level;
      opt.textContent = levelObj.level;
      levelSelect.appendChild(opt);
    });
    levelSelect.value = currentLevel;
  }

  function loadWordsForLevel(level) {
    currentLevel = level;
    words = (levelMap.get(level) || []).map(w => w.word);
    order = words.map((_,i)=>i);
    if(state.settings.shuffle) randomShuffle(order);
    state.order = order;
    state.index = 0;
    saveState();
    prepareQuestion();
  }

  function getWordDetails(word) {
    for (const levelObj of beeWordsData) {
      const found = levelObj.words.find(w => w.word === word);
      if (found) return found;
    }
    return { word, partOfSpeech: '', origin: '', definition: '' };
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

  function focusAnswerInput(select=false){
    if(!answerInput || state.completed) return;
    const attempt = () => {
      answerInput.focus({preventScroll:true});
      if(select) {
        try { answerInput.select(); } catch(e){}
      }
    };
    attempt();
    Promise.resolve().then(()=>{
      if(document.activeElement !== answerInput) attempt();
    });
    setTimeout(()=>{
      if(document.activeElement !== answerInput && !state.completed) attempt();
    },0);
  }

  function speak(text){ if(!('speechSynthesis' in window)||!text) return; const u=new SpeechSynthesisUtterance(text); u.lang='en-US'; window.speechSynthesis.speak(u); }
  function queueSpeak(lines){ if(!('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); let d=0; lines.forEach(line=>{ if(!line) return; const u=new SpeechSynthesisUtterance(line); u.lang='en-US'; setTimeout(()=>window.speechSynthesis.speak(u), d); d+= Math.max(900, line.split(' ').length*250); }); }

  async function fillInfo(word, revealWord=false){
    const data = getWordDetails(word);

    posText.textContent = data.partOfSpeech || '-';
    originText.textContent = data.origin || '-';
    defText.textContent = data.definition || '(definition unavailable)';

    if(revealWord){
      wordReveal.textContent = word;
      wordReveal.classList.add('revealed');
    }
    return data;
  }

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

  function recordResult(correct){
    const w = currentWord();
    const r = state.results[w] || {correct:null, attempts:0};
    r.attempts += 1;
    if(correct && r.correct !== true){ r.correct = true; }
    if(!correct && r.correct === null){ r.correct = false; }
    state.results[w] = r;
  }

  async function submitAnswer(){
    if(state.completed) return;
    const user = answerInput.value.trim().replace(/\s/g, '');
    const w = currentWord();
    const wordForComparison = currentWord().replace(/\s/g, '');
    const data = await fillInfo(w, true);
    const correct = user.toLowerCase() === wordForComparison.toLowerCase();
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

  function scheduleAdvance(){
    if(state.settings.advanceDelay === 'manual') return;
    if(advanceTimer) clearTimeout(advanceTimer);
    advanceTimer = setTimeout(()=>{
      nextQuestion();
    }, parseInt(state.settings.advanceDelay,10));
  }

  function currentWord() {
    const word = words[ order[state.index] ];
    fillInfo(word, false);
    return word;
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
    if(e.target.tagName === 'INPUT') return;
    switch(e.key.toLowerCase()){
      case 'enter': submitAnswer(); break;
      case 'o': { const d=getWordDetails(currentWord()); speak(`Origin: ${d.origin||'unknown'}`); break; }
      case 'd': { const d=getWordDetails(currentWord()); speak(`Definition: ${d.definition||'not available'}`); break; }
      case 'l': state.settings.autoPlay = !state.settings.autoPlay; autoPlayToggle.checked = state.settings.autoPlay; saveState(); break;
    }
  }

  // Event bindings
  submitBtn.addEventListener('click', submitAnswer);
  answerInput.addEventListener('keydown', e=>{ if(e.key==='Enter') submitAnswer(); });
  nextBtn.addEventListener('click', nextQuestion);
  prevBtn.addEventListener('click', prevQuestion);
  skipBtn.addEventListener('click', skipQuestion);
  playWordBtn.addEventListener('click', ()=>speak(currentWord()));
  playPOSBtn.addEventListener('click', ()=>{ const d=getWordDetails(currentWord()); speak(`Part of speech: ${d.partOfSpeech||'unknown'}`); });
  playOriginBtn.addEventListener('click', ()=>{ const d=getWordDetails(currentWord()); speak(`Origin: ${d.origin||'unknown'}`); });
  playDefBtn.addEventListener('click', ()=>{ const d=getWordDetails(currentWord()); speak(`Definition: ${d.definition||'not available'}`); });
  playAllBtn.addEventListener('click', ()=>{ const d=getWordDetails(currentWord()); queueSpeak([currentWord(), d.partOfSpeech?`Part of speech: ${d.partOfSpeech}`:'', d.origin?`Origin: ${d.origin}`:'', d.definition?`Definition: ${d.definition}`:'']); });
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
  levelSelect.addEventListener('change', ()=> {
    loadWordsForLevel(levelSelect.value);
  });
  document.addEventListener('keydown', handleShortcut);

  async function init(){
    loadState();
    await loadBeeWordsJson();
    order = state.order.slice();
    applySettingsToUI();
    updateProgressUI(); updateStatsUI();
    prepareQuestion();
  }

  init();
})();

