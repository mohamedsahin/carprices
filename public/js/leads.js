/* ============================================================
   CarPrices.ae — Lead capture modal (the conversion engine)
   window.openLead(type, { carName }) where type is one of:
   'best-price' | 'finance' | 'insurance' | 'tradein' | 'testdrive'
   Any element with [data-lead] (+ optional [data-lead-car]) auto-opens.
   ============================================================ */
(function () {
  'use strict';

  var I = {
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 11 3.83A2 2 0 0 0 9.59 3.24L4 3a1 1 0 0 0-1 1l.24 5.59a2 2 0 0 0 .59 1.41l9.59 9.59a2 2 0 0 0 2.82 0l4.59-4.59a2 2 0 0 0 0-2.82Z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M21 3 9 15"/><path d="M8 21H3v-5"/><path d="M3 21 15 9"/></svg>',
    wheel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>',
  };

  var TYPES = {
    'best-price': {
      icon: I.tag, title: 'Get the best price', sub: 'Authorised dealers compete to send you their lowest offer.',
      context: function (car) {
        return field('select', 'timing', 'When are you buying?', ['This week', 'This month', 'In 1–3 months', 'Just researching']) +
               field('select', 'trim', 'Trim of interest', ['Any / not sure', 'Base', 'Mid', 'Top spec']);
      },
      success: function (car) {
        return successBlock('You\u2019re in \u2014 dealers notified', 'Up to <b>5 authorised ' + (car ? esc(car.split(' ')[0]) : '') + ' dealers</b> will send their best price for the ' + (car ? esc(car) : 'car') + ' shortly.',
          ['Dealers prepare their best out-the-door price', 'You compare offers by SMS &amp; email', 'Pick a dealer \u2014 zero obligation']);
      }
    },
    finance: {
      icon: I.finance, title: 'Get pre-approved', sub: 'Compare car-loan offers from UAE banks in minutes.',
      context: function (car) {
        return field('select', 'employment', 'Employment', ['Salaried', 'Self-employed', 'Business owner']) +
               field('select', 'income', 'Monthly income', ['AED 8k \u2013 15k', 'AED 15k \u2013 25k', 'AED 25k \u2013 40k', 'AED 40k+']) +
               field('select', 'down', 'Down payment', ['0%', '10%', '20%', '30%+']);
      },
      success: function () {
        return successBlock('Pre-approval underway', 'We\u2019re matching you with <b>partner banks</b>. Expect indicative car-loan offers very soon.',
          ['Banks review your profile', 'You receive indicative rates &amp; EMIs', 'Accept the best \u2014 no impact to credit to view']);
      }
    },
    insurance: {
      icon: I.shield, title: 'Get insurance quotes', sub: 'Compare comprehensive cover from UAE insurers.',
      context: function (car) {
        return field('radio', 'cover', 'Cover type', ['Comprehensive', 'Third-party']) +
               field('select', 'age', 'Your age', ['25 \u2013 30', '31 \u2013 40', '41 \u2013 50', '50+']) +
               field('select', 'ncd', 'Claim-free years', ['0', '1', '2', '3+']);
      },
      success: function () {
        return successBlock('Quotes on the way', 'We\u2019re gathering <b>comprehensive quotes</b> from partner insurers for your car.',
          ['Insurers price your cover', 'You compare premium &amp; benefits', 'Buy online \u2014 instant policy']);
      }
    },
    tradein: {
      icon: I.swap, title: 'Value your car', sub: 'Get an instant trade-in estimate, then sell or swap.',
      context: function (car) {
        return field('text', 'cmake', 'Your car \u2014 make &amp; model', null, 'e.g. Nissan Patrol Platinum') +
               twoCol(field('select', 'cyear', 'Year', ['2024', '2023', '2022', '2021', '2020', '2019', 'Older']),
                      field('select', 'cmiles', 'Mileage', ['< 20k km', '20\u201360k km', '60\u2013100k km', '100k+ km'])) +
               field('select', 'ccond', 'Condition', ['Excellent', 'Good', 'Fair']);
      },
      success: function () {
        return successBlock('Your estimate is ready', 'Based on the market, your car is worth roughly <b>AED 78,000 \u2013 86,000</b>. Book a free 30-min inspection to lock a firm offer.',
          ['Free inspection at your location', 'Firm cash or trade-in offer', 'Get paid same day \u2014 we handle transfer'], true);
      }
    },
    testdrive: {
      icon: I.wheel, title: 'Book a test drive', sub: 'Pick a time \u2014 a dealer confirms your slot.',
      context: function (car) {
        return field('select', 'emirate', 'Emirate', ['Dubai', 'Abu Dhabi', 'Sharjah', 'Other']) +
               field('date', 'date', 'Preferred date', null) +
               field('select', 'time', 'Preferred time', ['Morning', 'Afternoon', 'Evening']);
      },
      success: function (car) {
        return successBlock('Test drive requested', 'A dealer will confirm your ' + (car ? esc(car) : 'car') + ' test-drive slot by SMS shortly.',
          ['Dealer confirms date &amp; branch', 'Bring Emirates ID &amp; licence', 'Drive it \u2014 then talk numbers']);
      }
    },
  };

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function twoCol(a,b){ return '<div class="lead-mini">'+a+b+'</div>'; }
  function field(kind, name, label, opts, ph){
    if (kind==='select'){
      return '<div class="lf"><label>'+label+'</label><select name="'+name+'">'+opts.map(function(o){return '<option>'+o+'</option>';}).join('')+'</select></div>';
    }
    if (kind==='radio'){
      return '<div class="lf"><label>'+label+'</label><div class="seg seg-accent" data-radio="'+name+'">'+
        opts.map(function(o,i){return '<button type="button" data-v="'+esc(o)+'" aria-pressed="'+(i===0)+'">'+o+'</button>';}).join('')+'</div></div>';
    }
    if (kind==='date'){
      return '<div class="lf"><label>'+label+'</label><input type="date" name="'+name+'" /></div>';
    }
    return '<div class="lf"><label>'+label+'</label><input type="text" name="'+name+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+' /><span class="err">Required</span></div>';
  }
  function successBlock(title, body, steps, hasBook){
    return '<div class="lm-success"><div class="ls-check">'+I.check+'</div>'+
      '<h3>'+title+'</h3><p>'+body+'</p>'+
      '<div class="lm-next">'+steps.map(function(s,i){return '<div class="ln"><span class="lnn">'+(i+1)+'</span><span>'+s+'</span></div>';}).join('')+'</div></div>';
  }
  function contactStep(){
    return '<div class="lf"><label>Full name</label><input type="text" name="name" placeholder="Your name" /><span class="err">Please enter your name</span></div>'+
      '<div class="lf"><label>Mobile number</label><div class="lf-phone"><span class="cc">+971</span><input type="tel" name="phone" inputmode="numeric" placeholder="50 123 4567" /></div><span class="err">Enter a valid UAE mobile</span></div>'+
      '<div class="lf"><label>Email</label><input type="email" name="email" placeholder="you@email.com" /><span class="err">Enter a valid email</span></div>'+
      '<p class="lm-consent">By continuing you agree to be contacted by CarPrices.ae and partner dealers, banks &amp; insurers about your enquiry. No spam.</p>';
  }

  /* ---------- modal singleton ---------- */
  var overlay, modal, state;
  function build(){
    overlay = document.createElement('div');
    overlay.className = 'lead-overlay';
    overlay.innerHTML = '<div class="lead-modal" role="dialog" aria-modal="true">'+
      '<button class="lm-x" aria-label="Close">\u2715</button>'+
      '<div class="lm-top"><div class="lm-bar"></div><div class="lm-headwrap"></div></div>'+
      '<div class="lm-body"></div>'+
      '<div class="lm-foot"></div></div>';
    document.body.appendChild(overlay);
    modal = overlay.querySelector('.lead-modal');
    overlay.addEventListener('click', function(e){ if(e.target===overlay) close(); });
    overlay.querySelector('.lm-x').addEventListener('click', close);
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && overlay.classList.contains('open')) close(); });
  }

  function render(){
    var cfg = TYPES[state.type];
    var totalSteps = 3; // context, contact, success
    var bar = modal.querySelector('.lm-bar');
    bar.innerHTML = '<i></i><i></i><i></i>';
    bar.querySelectorAll('i').forEach(function(d,i){ d.classList.toggle('on', i<=state.step); });

    var head = modal.querySelector('.lm-headwrap');
    var body = modal.querySelector('.lm-body');
    var foot = modal.querySelector('.lm-foot');

    if (state.step === 2){ // success
      head.innerHTML = '';
      body.innerHTML = cfg.success(state.carName);
      var waLabel = ({'tradein':'Get my valuation on WhatsApp','testdrive':'Confirm on WhatsApp'})[state.type] || 'Continue on WhatsApp';
      foot.innerHTML = '<button class="btn btn-wa" data-act="wa" style="flex:1;justify-content:center;gap:8px">'+(window.CP_WA_ICON||'')+' '+waLabel+'</button>'+
        '<button class="btn btn-ghost" data-act="done">Done</button>';
      foot.querySelector('[data-act=done]').addEventListener('click', close);
      foot.querySelector('[data-act=wa]').addEventListener('click', function(){
        var word = ({'best-price':'the best price','finance':'finance pre-approval','insurance':'an insurance quote','tradein':'a car valuation','testdrive':'a test drive'})[state.type] || 'help';
        if (window.cpWhatsApp) window.cpWhatsApp('Hi CarPrices.ae! I just requested '+word+(state.carName?' for the '+state.carName:'')+'. Please continue here.');
      });
      return;
    }

    head.innerHTML = '<div class="lm-ico">'+cfg.icon+'</div>'+
      '<h3>'+cfg.title+'</h3>'+
      '<p class="lm-sub">'+(state.step===0 ? cfg.sub : (state.carName ? 'For your '+esc(state.carName)+' \u2014 last step.' : 'Last step \u2014 how can dealers reach you?'))+'</p>';

    if (state.step === 0){
      body.innerHTML = (state.carName ? carChip(state.carName) : '') + cfg.context(state.carName);
    } else {
      body.innerHTML = contactStep();
    }
    wireRadios(body);

    foot.innerHTML = (state.step>0 ? '<button class="btn btn-ghost" data-act="back">Back</button>' : '') +
      '<button class="btn btn-primary" data-act="next">'+(state.step===1 ? 'Get my '+ctaWord() : 'Continue')+' <span class="arr">\u2192</span></button>';
    var nextBtn = foot.querySelector('[data-act=next]');
    nextBtn.addEventListener('click', function(){
      if(!validate(body)) return;
      if(state.step===0){ state.context = collectFields(body); }
      if(state.step===1){ state.contact = collectFields(body); saveLead(); }
      state.step++; render();
    });
    var backBtn = foot.querySelector('[data-act=back]');
    if (backBtn) backBtn.addEventListener('click', function(){ state.step--; render(); });
  }

  function ctaWord(){
    return ({'best-price':'offers','finance':'rates','insurance':'quotes','tradein':'valuation','testdrive':'slot'})[state.type] || 'results';
  }
  function collectFields(scope){
    var o = {};
    scope.querySelectorAll('input,select').forEach(function(el){ if(el.name) o[el.name] = el.value.trim(); });
    scope.querySelectorAll('[data-radio]').forEach(function(g){ var b = g.querySelector('[aria-pressed=true]'); if(b) o[g.getAttribute('data-radio')] = b.getAttribute('data-v') || b.textContent; });
    return o;
  }
  function saveLead(){
    if(!window.cpSaveLead) return;
    var ct = state.contact || {};
    window.cpSaveLead({
      type: state.type, carRef: state.carName || null,
      name: ct.name || null, phone: ct.phone || null, email: ct.email || null,
      payload: state.context || {}, source: 'lead-modal'
    });
  }
  function carChip(name){
    return '<div class="lm-car" aria-pressed="true" style="cursor:default"><div class="lmc-ph ph"></div><div><div style="font-weight:700">'+esc(name)+'</div><div style="font-size:12px;color:var(--text-mut);font-family:var(--font-mono)">Selected vehicle</div></div></div>';
  }
  function wireRadios(scope){
    scope.querySelectorAll('[data-radio]').forEach(function(grp){
      grp.querySelectorAll('button').forEach(function(b){
        b.addEventListener('click', function(){
          grp.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed','false');});
          b.setAttribute('aria-pressed','true');
        });
      });
    });
  }
  function validate(scope){
    var ok = true;
    scope.querySelectorAll('.lf').forEach(function(lf){
      var inp = lf.querySelector('input[type=text],input[type=tel],input[type=email]');
      if (!inp) return;
      var v = inp.value.trim(), valid = true;
      if (inp.name==='phone') valid = /^0?5\d{1,2}[\s-]?\d{3}[\s-]?\d{4}$/.test(v.replace(/\s/g,'')) || /^\d{8,9}$/.test(v.replace(/\D/g,''));
      else if (inp.type==='email') valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
      else valid = v.length > 1;
      lf.classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    return ok;
  }

  function open(type, opts){
    if (!TYPES[type]) type = 'best-price';
    if (!overlay) build();
    state = { type: type, step: 0, carName: (opts && opts.carName) || null };
    render();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function close(){
    if (!overlay) return;
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  window.openLead = open;

  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-lead]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-lead'), { carName: t.getAttribute('data-lead-car') });
  });
})();
