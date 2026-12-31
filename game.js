(() => {
  const $ = sel => document.querySelector(sel);
  const lobby = $('#lobby'), battle = $('#battle'), overlay = $('#overlay');
  const start = $('#start'), pause = $('#pause'), shake = $('#shake');
  const kinds = Object.keys(Combat.roster);
  const params = new URLSearchParams(location.search);
  const choices = ['samurai', 'target'].map((fallback, i) => {
    const pick = params.get('p'+(i+1));
    return kinds.includes(pick) ? pick : fallback;
  });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let shaking = !reduce.matches;
  let match = null, paused = false, previous = 0, lastPaint = 0;
  const music = $('#music');
  let musicOn = true;
  function syncMusic(reset = false) {
    AudioFx.music(musicOn && !!match && !match.over && !paused && !document.hidden, reset);
  }
  music.onclick = () => {
    musicOn = !musicOn;
    music.setAttribute('aria-pressed', String(musicOn));
    music.title = musicOn ? '전투 음악 끄기' : '전투 음악 켜기';
    syncMusic();
  };
  let animationTime = 0;
  const portraits = [];
  const panels = [...document.querySelectorAll('.player')];
  const picks = [...document.querySelectorAll('.pick')];

  function updatePick(side) {
    const box = picks[side], info = Combat.roster[choices[side]];
    const name=box.querySelector('.name');
    name.textContent=info.name;
    if(info.fullName){
      const full=document.createElement('small');
      full.textContent=info.fullName;
      name.append(full);
    }
    box.querySelector('.hp b').textContent = info.hp.toLocaleString('en-US') + ' HP';
    Art.portrait(portraits[side],choices[side],side,animationTime);
    start.disabled = choices.every(kind => kind === 'target');
    $('#warning').textContent = start.disabled ? '공격 가능한 캐릭터를 한 명 이상 선택하세요.' : '';
  }
  picks.forEach((box,side) => {
    box.append($('#choice').content.cloneNode(true));
    panels[side].append($('#stats').content.cloneNode(true));
    portraits.push(box.querySelector('canvas'));
    box.querySelector('.side').textContent = 'P'+(side+1);
    box.querySelectorAll('button').forEach((button,index) => {
      button.setAttribute('aria-label','P'+(side+1)+(index?' 다음':' 이전')+' 캐릭터');
      button.onclick = () => {
        const current = kinds.indexOf(choices[side]);
        choices[side] = kinds[(current + (index ? 1 : -1) + kinds.length) % kinds.length];
        updatePick(side);
      };
    });
    updatePick(side);
  });
  const skillsByKind = {
    treasureHunter: [['shovel','도굴삽'],['excavation','발굴'],['knowledge','지식의 힘']],
    gww: [['points','검은 안개','Black smoke'],['mist','검은 안개'],['portraits','자화상']],
    horrorMan: [['blackout','암전'],['fearCd','공포'],['changed','변신']],
    commando: [['training','코만도 훈련'],['drop','데드 드롭'],['operation','작전 개시']],
    doorMan: [['cane','지팡이'], ['door','문'], ['sabotage','문의 공작']],
    samurai: [['mist','안개 동화'], ['thrust','찌르기']],
    majorJoe: [['grenade','수류탄'], ['bayonet','총검 돌격'], ['bundle','수류탄 묶음']],
    robot333: [['pods','미사일 포드'], ['shieldIn','전술 방패']],
    nuclearPlanner: [['ground','초록생 땅'], ['littleBoy','작은 남자'], ['smr','소형 핵분열기']],
    lastKnight: [['lastSword','마지막 검'], ['dagger','피의 단검'], ['storm','폭풍의 눈']],
    target: []
  };
  const timers = [];
  function setupTimers(panel, side) {
    const row = panel.querySelector('.cooldowns');
    panel.dataset.kind = choices[side];
    row.replaceChildren();
    timers[side] = skillsByKind[choices[side]].map(([key, name, translation]) => {
      const item = document.createElement('div');
      const value = document.createElement('strong');
      const title = document.createElement('em');
      title.className = 'skill-name';
      const english = document.createElement('small');
      english.lang = 'en';
      english.textContent = translation || Combat.skillEnglish[name];
      title.append(name, english);
      item.append(title, value);
      row.append(item);
      return {key, value, item};
    });
  }
  const pad = n => String(Math.floor(n)).padStart(2,'0');
  function hud() {
    const clock = pad(match.time / 60)+':'+pad(match.time % 60);
    if ($('#clock').textContent !== clock) $('#clock').textContent = clock;
    for (const f of match.fighters) {
      const panel = panels[f.side], hp = panel.querySelector('span');
      const value = f.hp.toLocaleString('en-US',{maximumFractionDigits:1});
      if (hp.textContent !== value) {
        hp.textContent = value;
        panel.querySelector('i').style.width = f.hp / f.maxHp * 100 + '%';
      }
      let skill = '';
      for (const {key,value,item} of timers[f.side]) {
        const tenths = key==='points' ? 0 : key==='changed' ? (f.changed ? 0 : 1) : Math.ceil(f[key]*10 - 1e-8);
        let label = tenths > 0 ? (tenths/10).toFixed(1)+'초' : '준비';
        if(key==='excavation' && f.dig) label='발굴 중';
        if(key==='shovel' && f.dig && !f.shovel) label='대기';
        if(key==='shovel') item.classList.toggle('empowered',f.empowered);
        const podsOff = key==='pods' && !f.salvo && !Combat.podsScheduled(f);
        const daggerWaiting = key==='dagger' && !tenths && Combat.daggerLocked(match,f);
        const suspended=f.inside?.visited && (key==='door' || key==='cane');
        if (key==='points') label=f.points.length+'/4';
        if (key==='portraits') label=f.portraits===3?'종료':'HP '+(67-33*f.portraits)+'%';
        if (key==='changed') label=f.changed?'활성':'HP 50%';
        if (key==='fearCd' && match.fighters[1-f.side].eyes.length===10) label='최대';
        if (key==='training' && f.inbound) label='진입 전';
        if (key==='drop' && f.radio) label='무전 중';
        if (key==='operation' && f.burst) label=f.burst+'회';
        if (key==='drop') item.classList.toggle('active',f.radio>0);
        if (key==='operation') item.classList.toggle('active',f.burst>0);
        if (key==='door' && f.doors.length>=Combat.doorLimit) label=Combat.doorLimit+'/'+Combat.doorLimit;
        else if (suspended) label='중지';
        if (key==='sabotage' && f.inside?.visited) label='활성';
        if (daggerWaiting) label = '대기';
        else if (podsOff) label = '종료';
        else if (key==='pods' && f.salvo) label = '연사 중';
        if ((key==='shieldIn' && f.shield) || (key==='smr' && f.reactor)) label = '활성';
        if (value.textContent !== label) {
          value.textContent = label;
          value.classList.toggle('ready', !suspended && !podsOff && !daggerWaiting && tenths <= 0);
        }
      }
      if (match.combo?.attackers.includes(f)) skill = '안개 동화 ×' + Math.ceil(match.combo.ticks / 6);
      else if (f.smoke > 0) skill = '안개 동화';
      else if (f.push?.ticks) skill='날아가는 중 '+(Math.ceil(f.push.ticks*Combat.step*10)/10).toFixed(1)+'초';
      else if (f.pin || f.rooted) skill = '고정';
      else if (f.stun) skill = '기절';
      else if (f.kind==='horrorMan') {
        const left=Combat.flickerDuration+1-(match.time-f.darkAt);
        if(left>0) skill='암전 · '+left.toFixed(1)+'초';
        else if(f.changed) skill='변신 중';
      }
      else if (f.kind==='commando') {
        if (f.inbound) skill=match.time<3 ? '작전 · 포격 '+(3-match.time).toFixed(1)+'초' : '헬기 강하 '+(5-match.time).toFixed(1)+'초';
        else if (f.radio) skill='무전 중 '+f.radio.toFixed(1)+'초';
        else if (Combat.inOperation(f)) skill='작전 개시 · 0.5× · '+(f.burst ? f.burst+'회 남음' : '마지막 일격');
        else skill=f.attack?.type==='knife' ? '단검 찌르기' : '특수전 권총';
      }
      else if (f.kind==='treasureHunter') {
        if (f.dig) skill='발굴 중';
        else if (f.attack) skill=f.attack.empowered ? '강화 도굴삽' : '도굴삽';
      }
      else if (f.kind==='doorMan') {
        const state=f.inside;
        if (state?.visited) {
          const left=Math.ceil((Combat.visitTicks-state.ticks)*Combat.step*10)/10;
          skill='공작 '+state.visited.size+'/'+f.doors.length+' · '+left.toFixed(1)+'초';
        } else if (state) skill='문 안 · '+(1-state.ticks*Combat.step).toFixed(1)+'초';
        else skill=f.attack ? '지팡이' : !f.sabotage ? '문 접촉 대기' : !f.cane ? '지팡이 대기' : '문 '+f.doors.length+'개';
      }
      else if (f.kind === 'robot333') {
        if (f.parry && match.time-f.parry.time<.32) skill = f.parry.projectile ? '투사체 반사' : '피해 반사';
        else if (Combat.guarding(f)) skill = '반사 대기 '+(Math.ceil(f.windup.left*10-1e-8)/10).toFixed(1)+'초';
        else if (f.charge || f.attack) skill = '메탈 소드 어택';
        else if (f.salvo && !Combat.hidden(match.fighters[1-f.side])) skill = '크레벨스 미사일 포드';
        else if (f.shield && match.time-f.shield.opened<1) skill = '전술 방패 활성화';
        else if (f.shield && match.time-f.shield.lastBlock<.4) skill = '방패 방어 · 피해 −'+Combat.shieldReductionPct+'%';
      }
      else if (f.kind==='nuclearPlanner') skill = '☢ '+Math.min(100,f.fission)+' / 100' + (f.reactor ? ' · SMR +1/s' : '');
      else if (f.kind==='lastKnight') {
        const k=f.knight;
        if (k?.mode==='windup') {
          const label=k.followup==='crescent' ? '검기 준비' : '강타 준비';
          skill=label+' '+((Combat.knightPrepTicks-k.ticks)*Combat.step).toFixed(2)+'초';
        }
        else if (k?.mode==='storm') skill='폭풍의 눈';
        else if (k?.mode==='advance') skill='마지막 검 · 전진';
        else if (k?.mode==='lunge') skill='마지막 검 · 돌진';
        else if (f.attack) skill=f.attack.type==='cleave' ? '마지막 검 · 강타' : '마지막 검';
        else if (match.time-f.daggerAt<.4) skill='피의 단검';
      }
      else if (f.charge) skill = f.charge.phase === 'prepare' ? '돌격 준비' : '총검 돌격';
      else if (f.kind === 'majorJoe' && match.time - f.bundleAt < .76) skill = '수류탄 묶음';
      else if (f.kind === 'majorJoe' && match.time - f.thrownAt < .76) skill = '수류탄';
      else if (f.attack) skill = f.attack.type==='thrust' ? '찌르기' : '베기';
      const slow = f.slowTicks ? '감속 '+f.slowPct+'% '+(Math.ceil(f.slowTicks*Combat.step*10)/10).toFixed(1)+'초' : '';
      const find=f.kind==='treasureHunter' && match.fx.find(e=>e.type==='treasure' && e.side===f.side);
      const loot=find ? find.item.name+' +'+find.gain+' · 보물 '+f.treasure :
        f.kind==='treasureHunter' ? '보물 '+f.treasure+' · '+(f.empowered ? '다음 삽 +' : '강화 시 +')+Combat.treasureBonus(f) : '';
      const line = [f.claw?'':skill, f.claw?'손아귀 · 공격 및 쿨타임 정지':'',loot,f.eyes.length?'공포 '+f.eyes.length+'/10':'', f.bleed ? '출혈 '+f.bleed : '', slow].filter(Boolean).join(' · ');
      const action = panel.querySelector('.action');
      if (action.textContent !== line) {
        action.textContent = line;
        action.style.color = find ? find.item.color : '';
      }
    }
  }
  function drainSounds() {
    for (const event of match.sounds) AudioFx.play(event, match.time);
    match.sounds.length = 0;
  }
  function begin() {
    if (start.disabled) return;
    Recording.stop();
    AudioFx.unlock();
    match = Combat.create(...choices);
    paused = false;
    previous = performance.now();
    lobby.hidden = true;
    battle.hidden = false;
    document.body.classList.add('fighting');
    overlay.hidden = true;
    pause.disabled = false;
    pause.textContent = '일시 정지';
    panels.forEach((panel,i) => {
      setupTimers(panel,i);
      panel.querySelector('b').textContent = Combat.roster[choices[i]].name;
      panel.querySelector('span').textContent = '';
    });
    hud();
    Arena.draw(match,shaking);
    Recording.begin();
    syncMusic(true);
    window.scrollTo(0,0);
  }
  start.onclick = begin;
  $('#restart').onclick = begin;
  $('#choose').onclick = () => {
    Recording.stop();
    match = null;
    syncMusic(true);
    battle.hidden = true;
    lobby.hidden = false;
    document.body.classList.remove('fighting');
    window.scrollTo(0,0);
  };
  pause.onclick = () => {
    if (!match || match.over) return;
    paused = !paused;
    syncMusic();
    Recording.pause(paused);
    overlay.hidden = !paused;
    overlay.textContent = '일시 정지';
    pause.textContent = paused ? '계속하기' : '일시 정지';
    previous = performance.now();
  };
  function syncShake() {
    shake.setAttribute('aria-pressed',String(shaking));
    shake.title = shaking ? '히트쉐이크 끄기' : '히트쉐이크 켜기';
  }
  syncShake();
  shake.onclick = () => {
    shaking = !shaking;
    syncShake();
    if(match) Arena.draw(match,shaking);
  };
  const full = $('#full');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange',() => {
    full.title = document.fullscreenElement ? '전체 화면 종료' : '전체 화면';
    full.setAttribute('aria-label',full.title);
  });
  document.addEventListener('visibilitychange',() => {
    previous = performance.now();
    syncMusic();
  });

  function frame(now) {
    const dt = Math.max(0,Math.min(.1,(now - previous) / 1000));
    previous = now;
    if (!match) {
      if (!reduce.matches && now - lastPaint >= 1000/30) {
        lastPaint = now;
        animationTime = now / 1000;
        portraits.forEach((c,i) => Art.portrait(c,choices[i],i,animationTime));
      }
    } else if (!paused && (overlay.hidden || !match.over)) {
      Combat.advance(match,dt,{realtime:true});
      Arena.draw(match,shaking);
      hud();
      Recording.paint(match.sounds.length > 0);
      drainSounds();
      if (match.over) {
        if (!pause.disabled) syncMusic(true);
        pause.disabled = true;
        if (!match.fx.length) {
          const winner = match.fighters.find(f => f.hp>0);
          overlay.textContent = winner ? 'P'+(winner.side+1)+' 승리' : '무승부';
          overlay.hidden = false;
          Recording.finish(overlay.textContent);
        }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
