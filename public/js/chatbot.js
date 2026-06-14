/* ============================================================
   CarPrices.ae — site-wide AI assistant ("CarPrices AI")
   Conversational concierge: answers UAE car questions, recommends
   from inventory, explains true cost, and hands off to leads.
   Live via window.claude.complete with a robust local fallback.
   ============================================================ */
(function () {
  'use strict';

  var CARS = window.CARS || [];
  var PT = window.PTLABEL || { ice: 'Petrol', hybrid: 'Hybrid', ev: 'Electric' };
  var fmt = window.fmtAED || function (n) { return Math.round(n).toLocaleString(); };
  var KEY = 'cp_chat_v1';

  var SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>';

  var STARTERS = [
    'Best family SUV under 150k?',
    'What does a Land Cruiser really cost?',
    'Cheapest car to run in Dubai?',
    'EV or hybrid for me?'
  ];

  var GREETING = "Hi! I'm CarPrices AI \u2014 your UAE car-buying assistant. Tell me your budget and how you drive, and I'll find cars that fit and what they truly cost to own. What are you looking for?";

  /* ---------- state ---------- */
  var msgs = [];       // {role:'user'|'assistant', content, cars?:[ids], lead?:{type,car}}
  var open = false, busy = false, nudgeShown = false, speakerOn = false;

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.msgs)) { msgs = s.msgs; open = !!s.open; }
    } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-20), open: open })); } catch (e) {}
  }

  /* ---------- DOM ---------- */
  var launcher, nudge, panel, body, quick, input, sendBtn, mic, spk;

  function build() {
    launcher = el('button', 'cpc-launcher', '<span class="cpc-orb">' + SPARK + '<span class="cpc-pulse"></span></span><span class="cpc-label">Ask CarPrices AI</span>');
    launcher.setAttribute('aria-label', 'Open AI assistant');
    document.body.appendChild(launcher);

    nudge = el('div', 'cpc-nudge', '<span class="cpc-nx" aria-label="Dismiss">\u2715</span>\ud83d\udc4b Not sure which car? <b>Ask me anything</b> \u2014 I\u2019ll match your needs &amp; show the true cost.');
    document.body.appendChild(nudge);

    panel = el('div', 'cpc-panel', '');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'CarPrices AI assistant');
    panel.innerHTML =
      '<div class="cpc-head">' +
        '<div class="cpc-av">' + SPARK + '</div>' +
        '<div class="cpc-id"><h4>CarPrices AI</h4><div class="cpc-status"><span class="dotg"></span> Online \u00b7 replies in seconds</div></div>' +
        '<button class="cpc-btn cpc-spk" data-act="speak" aria-label="Read replies aloud" title="Read replies aloud"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg></button>' +
        '<button class="cpc-btn" data-act="reset" aria-label="New chat" title="New chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9 9 0 0 0-7 3.3"/><path d="M3 4v4h4"/></svg></button>' +
        '<button class="cpc-btn" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '</div>' +
      '<div class="cpc-body"></div>' +
      '<div class="cpc-quick"></div>' +
      '<div class="cpc-foot">' +
        '<div class="cpc-inputrow">' +
          '<button class="cpc-mic" aria-label="Speak your question" title="Speak"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg></button>' +
          '<textarea rows="1" placeholder="Ask about any car, budget or cost\u2026"></textarea>' +
          '<button class="cpc-send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/></svg></button>' +
        '</div>' +
        '<div class="cpc-disc">AI assistant \u00b7 figures are illustrative estimates</div>' +
      '</div>';
    document.body.appendChild(panel);

    body = panel.querySelector('.cpc-body');
    quick = panel.querySelector('.cpc-quick');
    input = panel.querySelector('textarea');
    sendBtn = panel.querySelector('.cpc-send');
    mic = panel.querySelector('.cpc-mic');
    spk = panel.querySelector('.cpc-spk');

    launcher.addEventListener('click', toggle);
    nudge.querySelector('.cpc-nx').addEventListener('click', function (e) { e.stopPropagation(); dismissNudge(); });
    nudge.addEventListener('click', function () { dismissNudge(); openPanel(); });
    panel.querySelector('[data-act=close]').addEventListener('click', closePanel);
    panel.querySelector('[data-act=reset]').addEventListener('click', resetChat);
    sendBtn.addEventListener('click', onSend);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); }
    });
    input.addEventListener('input', autoGrow);

    // voice: speaker (TTS) toggle — read assistant replies aloud
    try { speakerOn = localStorage.getItem('cp_chat_speak') === 'on'; } catch (e) {}
    if (spk) { spk.classList.toggle('on', speakerOn); spk.addEventListener('click', toggleSpeaker); }
    // voice: mic (STT) — hide if the browser/device can't record
    if (mic) {
      if (!window.cpVoice || !window.cpVoice.sttSupported) mic.style.display = 'none';
      else mic.addEventListener('click', enterVoice);
    }

    buildVoiceUI();

    // offset launcher above mobile lead bar if present (model page)
    if (document.querySelector('.mobile-leadbar')) {
      var mq = window.matchMedia('(max-width: 940px)');
      var applyOffset = function () {
        var off = mq.matches ? 84 : 22;
        launcher.style.bottom = off + 'px';
        nudge.style.bottom = (off + 58) + 'px';
      };
      applyOffset(); mq.addEventListener('change', applyOffset);
    }
  }

  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function autoGrow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 96) + 'px'; }

  /* ---------- open/close ---------- */
  function toggle() { open ? closePanel() : openPanel(); }
  function openPanel() {
    open = true; launcher.classList.add('hide'); panel.classList.add('open'); dismissNudge();
    if (!msgs.length) { pushAssistant(GREETING); }
    renderQuick();
    save(); setTimeout(function () { input.focus(); scrollBottom(); }, 60);
  }
  function closePanel() { open = false; launcher.classList.remove('hide'); panel.classList.remove('open'); save(); }
  function resetChat() { msgs = []; body.innerHTML = ''; pushAssistant(GREETING); renderQuick(); save(); }

  function showNudge() {
    if (nudgeShown || open) return;
    try { if (localStorage.getItem('cp_chat_nudge') === 'off') return; } catch (e) {}
    nudgeShown = true; nudge.classList.add('on');
    setTimeout(function () { nudge.classList.remove('on'); }, 9000);
  }
  function dismissNudge() { nudge.classList.remove('on'); try { localStorage.setItem('cp_chat_nudge', 'off'); } catch (e) {} }

  /* ---------- render ---------- */
  function pushAssistant(text, extra) {
    var m = { role: 'assistant', content: text };
    if (extra) { if (extra.cars) m.cars = extra.cars; if (extra.lead) m.lead = extra.lead; }
    msgs.push(m); renderMsg(m); save();
  }
  function pushUser(text) { var m = { role: 'user', content: text }; msgs.push(m); renderMsg(m); save(); }

  function renderAll() { body.innerHTML = ''; msgs.forEach(renderMsg); }

  function renderMsg(m) {
    var wrap = el('div', 'cpc-msg ' + m.role, '');
    if (m.role === 'assistant') wrap.innerHTML = '<div class="cpc-mav">' + SPARK + '</div>';
    var bubble = el('div', 'cpc-bubble', formatText(m.content));
    wrap.appendChild(bubble);
    body.appendChild(wrap);

    if (m.cars && m.cars.length) {
      var box = el('div', 'cpc-cars', '');
      m.cars.forEach(function (id) {
        var c = CARS.find(function (x) { return x.id === id; });
        if (!c) return;
        var name = c.brand + ' ' + c.model + ' ' + c.year;
        var card = el('div', 'cpc-carc',
          '<div class="cpc-thumb ph"></div>' +
          '<div class="cpc-ci"><div class="cpc-cn">' + c.brand + ' ' + c.model + '</div>' +
          '<div class="cpc-cm">From AED ' + fmt(c.priceFrom) + ' \u00b7 <b>AED ' + fmt(c.tc) + '/mo</b> true</div></div>' +
          '<button class="cpc-cgo" data-lead="best-price" data-lead-car="' + name + '">Best price</button>');
        var th = card.querySelector('.cpc-thumb');
        if (c.img) { th.classList.remove('ph'); th.style.cssText = 'background:url("' + c.img + '") center/cover; border:1px solid var(--line)'; }
        else { th.innerHTML = '<span class="ph-tag" style="font-size:8px">' + c.brand + ' ' + c.model + '</span>'; }
        // clicking the card (not the button) opens the real detail page
        card.addEventListener('click', function (e) { if (!e.target.closest('[data-lead]')) window.location.href = c.href || 'model.html'; });
        box.appendChild(card);
      });
      body.appendChild(box);
    }

    if (m.lead) {
      var lb = el('div', 'cpc-leadbtn', '');
      var labels = { 'best-price': 'Get the best price', finance: 'Get pre-approved', insurance: 'Get insurance quotes', tradein: 'Value my car', testdrive: 'Book a test drive' };
      lb.innerHTML = '<button class="btn btn-primary btn-sm" data-lead="' + m.lead.type + '"' + (m.lead.car ? ' data-lead-car="' + m.lead.car + '"' : '') + '>' + (labels[m.lead.type] || 'Continue') + ' \u2192</button>';
      body.appendChild(lb);
    }
    scrollBottom();
  }

  function formatText(t) {
    var esc = String(t).replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; });
    esc = esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return esc.split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  function renderQuick() {
    var pool = msgs.length <= 1 ? STARTERS : ['Compare top 2', 'Cheaper option?', 'Get me finance', 'Book a test drive'];
    quick.innerHTML = pool.map(function (q) { return '<button>' + q + '</button>'; }).join('');
    quick.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { input.value = b.textContent; onSend(); });
    });
  }

  var typingEl = null;
  function showTyping() {
    typingEl = el('div', 'cpc-typing', '<div class="cpc-mav">' + SPARK + '</div><div class="cpc-dots"><i></i><i></i><i></i></div>');
    body.appendChild(typingEl); scrollBottom();
  }
  function hideTyping() { if (typingEl) { typingEl.remove(); typingEl = null; } }
  function scrollBottom() { body.scrollTop = body.scrollHeight; }

  /* ---------- voice (STT mic + TTS speaker) ---------- */
  function toggleSpeaker() {
    speakerOn = !speakerOn;
    spk.classList.toggle('on', speakerOn);
    try { localStorage.setItem('cp_chat_speak', speakerOn ? 'on' : 'off'); } catch (e) {}
    if (!speakerOn && window.cpVoice) window.cpVoice.stopSpeaking();
  }
  function speakReply(text) {
    if (speakerOn && window.cpVoice && text) window.cpVoice.speak(text).catch(function () {});
  }
  /* ---------- full-screen voice mode (GPT/Gemini-style) ----------
     One tap enters a hands-free loop: listen → (auto-stop on silence) →
     transcribe → answer → speak → listen again. An audio-reactive orb
     visualises the mic level; pause + end controls below. */
  var voiceEl, vOrb, vLabel, vCap, vDots, vPauseBtn;
  var vActive = false, vState = '';            // '', listening, thinking, speaking, paused
  var vStream = null, vCtx = null, vAnalyser = null, vRec = null, vData = null;
  var vChunks = [], vRaf = 0, vSpoke = false, vSilence = 0, vLast = 0;

  var V_SPEAK_TH = 0.085;   // amplitude above this = speech
  var V_SILENCE_MS = 1150;  // trailing silence that ends a turn
  var V_MAXTURN_MS = 15000; // hard cap on one utterance

  function buildVoiceUI() {
    var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
    voiceEl = el('div', 'cpc-voice',
      '<div class="cpc-v-stage">' +
        '<div class="cpc-v-orb"></div>' +
        '<div class="cpc-v-status">' +
          '<div class="cpc-v-dots">' + MIC + '<i></i><i></i><i></i><i></i></div>' +
          '<div class="cpc-v-label">Start speaking</div>' +
        '</div>' +
        '<div class="cpc-v-cap"></div>' +
      '</div>' +
      '<div class="cpc-v-controls">' +
        '<button class="cpc-v-btn cpc-v-pause" aria-label="Pause listening"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg></button>' +
        '<button class="cpc-v-end" aria-label="End voice chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '</div>');
    panel.appendChild(voiceEl);
    vOrb = voiceEl.querySelector('.cpc-v-orb');
    vLabel = voiceEl.querySelector('.cpc-v-label');
    vCap = voiceEl.querySelector('.cpc-v-cap');
    vDots = voiceEl.querySelectorAll('.cpc-v-dots i');
    vPauseBtn = voiceEl.querySelector('.cpc-v-pause');
    vPauseBtn.addEventListener('click', vTogglePause);
    voiceEl.querySelector('.cpc-v-end').addEventListener('click', exitVoice);
  }

  function setVState(s) { vState = s; voiceEl.setAttribute('data-state', s); }
  function setVLabel(t) { if (vLabel) vLabel.textContent = t; }

  function enterVoice() {
    if (vActive || !window.cpVoice || !window.cpVoice.sttSupported) return;
    if (!open) openPanel();
    vActive = true;
    panel.classList.add('voice-on');
    voiceEl.classList.add('on');
    startListening();
  }

  function exitVoice() {
    vActive = false;
    teardownMic();
    if (window.cpVoice) window.cpVoice.stopSpeaking();
    setVState(''); orbScale(0);
    voiceEl.classList.remove('on');
    panel.classList.remove('voice-on');
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 60);
  }

  function startListening() {
    if (!vActive) return;
    setVState('listening');
    // keep the last reply on screen; only prompt — don't wipe it
    setVLabel(vCap && vCap.textContent ? 'Your turn — just speak' : 'Start speaking');
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      if (!vActive) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      vStream = stream;
      var AC = window.AudioContext || window.webkitAudioContext;
      vCtx = new AC();
      vAnalyser = vCtx.createAnalyser();
      vAnalyser.fftSize = 512; vAnalyser.smoothingTimeConstant = 0.8;
      vCtx.createMediaStreamSource(stream).connect(vAnalyser);
      vData = new Uint8Array(vAnalyser.fftSize);
      var mime = window.cpVoice.pickMime ? window.cpVoice.pickMime() : '';
      vChunks = [];
      vRec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      vRec.ondataavailable = function (e) { if (e.data && e.data.size) vChunks.push(e.data); };
      vRec.start();
      vSpoke = false; vSilence = 0; vLast = now(); vStart = now();
      vRaf = requestAnimationFrame(vLoop);
    }).catch(function () { setVLabel('Allow microphone access'); });
  }

  var vStart = 0;
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function vLoop() {
    if (!vActive || vState !== 'listening' || !vAnalyser) return;
    vRaf = requestAnimationFrame(vLoop);
    vAnalyser.getByteTimeDomainData(vData);
    var sum = 0;
    for (var i = 0; i < vData.length; i++) { var d = (vData[i] - 128) / 128; sum += d * d; }
    var rms = Math.sqrt(sum / vData.length);
    var level = Math.min(1, rms * 3.5);
    orbScale(level); updateDots(level);

    var t = now(), dt = t - vLast; vLast = t;
    if (level > V_SPEAK_TH) {
      if (!vSpoke) { vSpoke = true; setVLabel('Listening…'); if (vCap) vCap.textContent = ''; }
      vSilence = 0;
    } else if (vSpoke) {
      vSilence += dt;
      if (vSilence > V_SILENCE_MS) return stopAndProcess();
    }
    if (vSpoke && t - vStart > V_MAXTURN_MS) stopAndProcess();
  }

  function stopAndProcess() {
    cancelAnimationFrame(vRaf);
    setVState('thinking'); setVLabel('Thinking…'); orbScale(0);
    if (!vRec) { if (vActive) startListening(); return; }
    vRec.onstop = function () {
      var type = (vRec && vRec.mimeType) || 'audio/webm';
      var blob = new Blob(vChunks, { type: type });
      teardownMic();
      if (blob.size < 600) { if (vActive) startListening(); return; }
      window.cpVoice.transcribe(blob, type).then(function (text) {
        if (!vActive) return;
        if (!text) { startListening(); return; }
        handleVoiceTurn(text);
      }).catch(function () { if (vActive) startListening(); });
    };
    try { vRec.stop(); } catch (e) { if (vActive) startListening(); }
  }

  function handleVoiceTurn(text) {
    pushUser(text);
    answer(text).then(function (res) {
      if (!vActive) { renderQuick(); return; }
      pushAssistant(res.text, { cars: res.cars, lead: res.lead }); renderQuick();
      voiceSpeak(res.text);
    }).catch(function () {
      var fb = localAnswer(text);
      pushAssistant(fb.text, { cars: fb.cars, lead: fb.lead }); renderQuick();
      voiceSpeak(fb.text);
    });
  }

  function voiceSpeak(text) {
    if (!vActive) return;
    if (vCap) vCap.textContent = text;     // reply stays on screen until the user speaks again
    var resume = function () {
      vOrb.classList.remove('speaking');
      // small pause so the hand-off doesn't feel abrupt
      if (vActive) setTimeout(function () { if (vActive && vState === 'speaking') startListening(); }, 450);
    };
    if (window.cpVoice) {
      setVState('speaking'); setVLabel('Speaking…'); vOrb.classList.add('speaking');
      // speak() resolves when audio finishes; rejects if TTS is unavailable
      // (e.g. out of credits) — either way we show the reply, then listen again
      window.cpVoice.speak(text).then(resume).catch(resume);
    } else {
      setVState('speaking'); setVLabel('Reply ready'); resume();
    }
  }

  function vTogglePause() {
    if (!vActive) return;
    if (vState === 'paused') {
      vPauseBtn.classList.remove('resume'); startListening();
    } else {
      setVState('paused'); setVLabel('Paused · tap to resume'); orbScale(0);
      vPauseBtn.classList.add('resume');
      teardownMic(); if (window.cpVoice) window.cpVoice.stopSpeaking();
    }
  }

  function orbScale(level) {
    if (!vOrb) return;
    vOrb.style.setProperty('--lvl', level.toFixed(3));
  }
  function updateDots(level) {
    if (!vDots) return;
    var n = Math.round(level * 4);
    for (var i = 0; i < vDots.length; i++) vDots[i].classList.toggle('on', i < n);
  }
  function teardownMic() {
    cancelAnimationFrame(vRaf); vRaf = 0;
    if (vStream) { vStream.getTracks().forEach(function (t) { t.stop(); }); vStream = null; }
    if (vCtx) { try { vCtx.close(); } catch (e) {} vCtx = null; }
    vAnalyser = null; vRec = null;
  }

  /* ---------- send ---------- */
  function onSend() {
    var text = input.value.trim();
    if (!text || busy) return;
    input.value = ''; autoGrow();
    pushUser(text);
    busy = true; sendBtn.disabled = true; showTyping();

    answer(text).then(function (res) {
      hideTyping();
      pushAssistant(res.text, { cars: res.cars, lead: res.lead });
      renderQuick(); speakReply(res.text);
      busy = false; sendBtn.disabled = false;
    }).catch(function () {
      hideTyping();
      var fb = localAnswer(text);
      pushAssistant(fb.text, { cars: fb.cars, lead: fb.lead });
      renderQuick(); speakReply(fb.text);
      busy = false; sendBtn.disabled = false;
    });
  }

  /* ---------- AI ---------- */
  function compactInv() {
    return CARS.map(function (c) {
      return c.id + '|' + c.brand + ' ' + c.model + '|' + c.body + '|' + PT[c.pt] + '|AED' + c.priceFrom + '|true AED' + Math.round(c.tc) + '/mo|' + c.seats + 'st|' + c.power + 'hp';
    }).join('\n');
  }

  function answer(text) {
    if (!window.claude || typeof window.claude.complete !== 'function') return Promise.reject(new Error('no ai'));
    var transcript = msgs.slice(-7).map(function (m) { return (m.role === 'user' ? 'User' : 'AI') + ': ' + m.content; }).join('\n');
    var sys =
      "You are CarPrices AI, a warm, concise car-buying assistant for the United Arab Emirates (CarPrices.ae). " +
      "You help buyers choose NEW cars, understand the true cost to own (loan + fuel/charging + insurance + Salik tolls + registration/service, plus depreciation), and you can start finance, insurance, trade-in or best-price requests. " +
      "Keep replies short and friendly (2-4 sentences max). Use AED. Only recommend cars from this inventory (pipe-separated: id|name|body|fuel|price|trueMonthly|seats|power):\n" + compactInv() + "\n\n" +
      "After your reply, you MAY append control lines on their own line:\n" +
      "CARS: <id>, <id>  (1-3 ids to show as cards when recommending specific cars)\n" +
      "LEAD: <type>  where type is best-price, finance, insurance, tradein or testdrive (only when the user shows clear intent to buy/finance/insure/sell/test-drive)\n" +
      "Do NOT mention these control lines in your prose.\n\n" +
      "Conversation so far:\n" + transcript + "\n\nReply now as CarPrices AI:";
    return window.claude.complete({ messages: [{ role: 'user', content: sys }] }).then(function (raw) {
      if (!raw) throw new Error('empty');
      return parseReply(raw);
    });
  }

  function parseReply(raw) {
    var cars = [], lead = null;
    var lines = String(raw).split('\n');
    var keep = [];
    lines.forEach(function (ln) {
      var mc = ln.match(/^\s*CARS\s*:\s*(.+)$/i);
      var ml = ln.match(/^\s*LEAD\s*:\s*([a-z\-]+)\s*(?:\|\s*(.+))?$/i);
      if (mc) {
        mc[1].split(',').forEach(function (id) {
          id = id.trim().toLowerCase();
          if (CARS.some(function (c) { return c.id === id; }) && cars.indexOf(id) < 0) cars.push(id);
        });
      } else if (ml) {
        var t = ml[1].toLowerCase();
        if (['best-price', 'finance', 'insurance', 'tradein', 'testdrive'].indexOf(t) >= 0) lead = { type: t, car: ml[2] ? ml[2].trim() : null };
      } else { keep.push(ln); }
    });
    var text = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) text = "Here are a couple of options that could suit you.";
    return { text: text, cars: cars.slice(0, 3), lead: lead };
  }

  /* ---------- local fallback ---------- */
  function localAnswer(text) {
    var t = text.toLowerCase();
    var lead = null;
    if (/finance|loan|pre.?approv|emi|instal/.test(t)) lead = { type: 'finance' };
    else if (/insur|cover|premium/.test(t)) lead = { type: 'insurance' };
    else if (/sell|trade.?in|my car worth|valuation|value my/.test(t)) lead = { type: 'tradein' };
    else if (/test.?drive/.test(t)) lead = { type: 'testdrive' };
    else if (/best price|cheapest deal|offer|discount|buy/.test(t)) lead = { type: 'best-price' };

    // true-cost explainer
    if (/true cost|really cost|cost to own|running cost|salik|depreciat/.test(t)) {
      var named = CARS.find(function (c) { return t.indexOf(c.model.toLowerCase()) >= 0; });
      if (named) {
        return { text: "The " + named.brand + " " + named.model + " starts at **AED " + fmt(named.priceFrom) + "**, but the true cost to own is about **AED " + fmt(named.tc) + "/month** once you add finance, fuel, insurance, Salik and depreciation. Want competing dealer prices?", cars: [named.id], lead: { type: 'best-price', car: named.brand + ' ' + named.model + ' ' + named.year } };
      }
      return { text: "True cost to own = your loan EMI + fuel or charging + insurance + Salik tolls + registration/service \u2014 plus the depreciation you don't see. It's usually far above the sticker EMI. Tell me a model and I'll break it down.", cars: [], lead: null };
    }

    var picks = localRecommend(t);
    var ids = picks.map(function (p) { return p.id; });
    var lead2 = lead || { type: 'best-price' };
    var head;
    if (picks.length) {
      head = "Based on that, here " + (picks.length > 1 ? "are my top picks" : "is my top pick") + " \u2014 ranked by true cost to own:";
    } else {
      head = "Tell me your budget and how you drive (city, family, highway, off-road) and I'll find the right fit.";
    }
    return { text: head, cars: ids, lead: picks.length ? lead2 : null };
  }

  function localRecommend(t) {
    var budget = parseBudget(t);
    var has = function (arr) { return arr.some(function (k) { return t.indexOf(k) >= 0; }); };
    var wantEco = has(['cheap', 'economical', 'economy', 'running cost', 'efficient', 'fuel', 'save', 'lowest']);
    var wantFamily = has(['family', 'kids', '7 seat', 'seven', 'space', 'spacious', 'luggage']);
    var wantOff = has(['off-road', 'offroad', 'desert', '4x4', '4wd', 'mountain']);
    var wantEV = has(['electric', 'ev', 'tesla', 'battery']);
    var wantLux = has(['luxury', 'premium', 'executive']);
    var tcs = CARS.map(function (c) { return c.tc; });
    var mn = Math.min.apply(null, tcs), mx = Math.max.apply(null, tcs);
    var scored = CARS.map(function (c) {
      var s = 0, eco = (mx - c.tc) / (mx - mn);
      if (budget) { if (c.priceFrom <= budget) s += 3; else if (c.priceFrom <= budget * 1.12) s += 0.5; else s -= 5; }
      if (wantEco) s += eco * 4;
      if (wantFamily) s += c.seats >= 7 ? 3 : c.seats >= 5 ? 1 : 0;
      if (wantOff) s += (c.body === 'SUV' ? 3 : -1);
      if (wantEV) s += c.pt === 'ev' ? 6 : -2;
      if (wantLux) s += ['BMW', 'Mercedes', 'Lexus'].indexOf(c.brand) >= 0 ? 3 : 0;
      if (!wantEco && !wantFamily && !wantOff && !wantEV && !wantLux) s += eco * 2 + (budget && c.priceFrom <= budget ? 1.5 : 0.5);
      s += c.rating * 0.25;
      return { c: c, s: s };
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    var top = scored.slice(0, budget || wantEco || wantFamily || wantOff || wantEV || wantLux ? 2 : 0);
    return top.map(function (o) { return o.c; });
  }
  function parseBudget(t) {
    var k = t.match(/(\d{2,3})\s*k\b/); if (k) return +k[1] * 1000;
    var f = t.match(/(\d{2,3}[, ]?\d{3})/); if (f) return +f[1].replace(/[, ]/g, '');
    return 0;
  }

  /* ---------- boot ---------- */
  function init() {
    if (window.__cpChatReady || document.querySelector('.cpc-launcher')) return; // single instance, site-wide
    window.__cpChatReady = true;
    load();
    build();
    if (msgs.length) renderAll();
    if (open) { openPanel(); } else { setTimeout(showNudge, 3200); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // public hook (lets pages open chat with a preset question)
  window.cpChat = {
    open: function (q) { openPanel(); if (q) { input.value = q; setTimeout(onSend, 200); } },
    ask: function (q) { openPanel(); input.value = q; input.focus(); }
  };
})();
