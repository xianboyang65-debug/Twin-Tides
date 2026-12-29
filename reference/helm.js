/* Interface, accessibility, input and motion. The rules are in core.js. */
(function () {
  'use strict';
  const E=window.Tide, Sea=window.Sea, charts=window.Charts;
  const $=id=>document.getElementById(id);
  const all=sel=>Array.from(document.querySelectorAll(sel));
  const board=$('board'), pen=board.getContext('2d',{alpha:false}), diagram=document.createElement('canvas');
  const modal=$('modal'), body=$('modal-body');
  const course=charts.map(E.parse), pars=charts.map(c=>c.par);
  const pad=n=>String(n).padStart(2,'0');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const storageName='twin-tides.progress.1';
  const ui={
    maps:['海图','Charts'],steps:['航步','Moves'],par:['最短','Par'],undo:['撤回','Undo'],reset:['重航','Reset'],hint:['提示','Hint'],
    keys:['Z 撤回　R 重航　H 提示　M 海图','Z Undo   R Reset   H Hint   M Charts'],
    U:['向上','Up'],D:['向下','Down'],L:['向左','Left'],R:['向右','Right'],
    brand:['双汐航标','Twin Tides'],subbrand:['TWIN TIDES','双汐航标'],chart:['海图','Chart'],
    phase0:['顺潮','Flow tide'],phase1:['镜潮','Mirror tide'],
    tide0:['双帆同向','Boats move alike'],tide1:['橙帆反向','Amber reverses'],
    intro0:['向右出发，让双帆同时抵达同色灯塔。','Start right. Match both boats to their lights.'],
    intro1:['镜潮让橙帆反向。向上操舵，让双帆分开。','Amber reverses. Sail up to split the pair.'],
    intro2:['又是顺潮。向右，让双帆一同入港。','Flow again. Sail right to reach both lights.'],
    diverted:['每航行一步就会转潮。需要引航时可用提示。','Tide changes after a move. Use Hint for guidance.'],
    clash:['两船将挤进同一格。这一步不计。','Same destination. The move is cancelled.'],
    swap:['两船不能迎面换位。这一步不计。','Head-on swap. The move is cancelled.'],
    blocked:['两条航路都受阻，潮向和步数不变。','Both routes blocked. No move or tide change.'],
    won:['双帆到港，航标已点亮。','Both lights reached. Passage complete.'],
    advance:['下一海图','Next chart'],replay:['再航一次','Sail again'],logbook:['查看航海录','View log'],
    guide:['航海手册','Field guide'],nav:['游戏菜单','Game menu'],helm:['操舵','Helm'],tide:['潮向','Current tide'],
    close:['关闭','Close'],return:['返回航行','Back to sea'],
    restored:['已退回上一步，潮向也已恢复。','Previous positions and tide restored.'],
    reboot:['回到起点，最佳航步仍保留。','Back to the start. Your best is kept.'],
    stay0:['驶入定潮浮标，下一步仍是顺潮。','Anchor entered. Flow holds for one more move.'],
    stay1:['驶入定潮浮标，下一步仍是镜潮。','Anchor entered. Mirror holds for one more move.'],
    dockA:['青帆已入港，下一步仍可能驶离。','Teal is home but may move again.'],
    dockB:['橙帆已入港，下一步仍可能驶离。','Amber is home but may move again.'],
    noRoute:['当前航路不通。可撤回或重新起航。','No route from here. Undo or reset.'],
    session:['进度仅在本页保留','Progress lasts for this tab only'],
    instructions:['滑动海图或用方向键操舵','Swipe the chart or steer with arrows'],
    archive:['航海录','Voyage log'],complete:['群岛通航','All lights reached'],arrival:['双帆到港','Lights reached'],
    locked:['尚未解锁','Locked'],atSea:['航行中','At sea'],newChart:['可起航','Ready']
  };
  let raw='', language=0, canSave=true;
  try {
    raw=localStorage.getItem(storageName)||'';
    if(raw){
      try {
        const stored = JSON.parse(raw);
        if(stored?.v === 1 && stored.language === 1)language=1;
      } catch (_) { raw=''; } // A damaged record does not mean storage is disabled.
    }
  } catch(_){raw='';canSave=false;}
  const best=E.progress(raw,pars);
  const tr=id=>ui[id][language];
  const say=(zh,en)=>language?en:zh;
  const lastOpen=()=>{const n=best.indexOf(null);return n<0?best.length-1:n;};
  const stars=()=>best.reduce((s,n,j)=>s+E.rating(pars[j],n),0);
  const total=()=>best.filter(v=>v!==null).length;
  const stamp=n=>'✦'.repeat(n);
  function remember(){
    try {localStorage.setItem(storageName,JSON.stringify({v:1,best,language}));canSave=true;}
    catch(_){canSave=false;}
    $('save').textContent=canSave?'':tr('session');
  }
  let index=0, run, chart, hover=null, requested=null, drag=null, pressed=null;
  let notice=null, eventTimer=0, medalTimer=0, modalType=null, returnFocus=null;
  let move=null, impact=null, winAt=null, canvasSize=0, raf=0, last=0, activeUntil=0;
  const intro=[chartState(0,''),chartState(0,'R'),chartState(0,'RU')];
  function chartState(at,seq){
    let s=course[at].starts;
    for(const ch of seq)s=E.sail(course[at],s,ch).next;
    return s;
  }
  function teach(){
    const n=run.steps();
    return index===0&&best[0]===null&&n<3&&E.same(run.current(),intro[n])?n:-1;
  }
  function suggested(){
    if(run.won())return null;
    if(requested)return requested[0];
    const t=teach();
    return t>=0?'RUR'[t]:null;
  }
  function preview(){
    const d=run.won()?null:hover||suggested();
    return d?run.forecast(d):null;
  }
  function position(cell){
    return String.fromCharCode(65+cell%chart.n)+(1+Math.floor(cell/chart.n));
  }
  function chartDescription(){
    const s=run.current();
    const terrain={'#':[], '+':[], '=':[], '~':[]};
    for (let i=0;i<chart.cells.length;i++) if(terrain[chart.cells[i]])terrain[chart.cells[i]].push(position(i));
    const parts=[
      say('青帆 ','Teal ')+position(s.a)+' → '+position(chart.goalA),
      say('橙帆 ','Amber ')+position(s.b)+' → '+position(chart.goalB),
      tr('phase'+s.t),say(run.steps()+' 航步',run.steps()+(run.steps()===1?' move':' moves'))
    ];
    for(const [code,names] of Object.entries({'#':['礁石','Reefs'],'+':['顺潮门','Flow gates'],'=':['镜潮门','Mirror gates'],'~':['浮标','Anchors']})){
      if(terrain[code].length)parts.push(names[language]+' '+terrain[code].join(' '));
    }
    return parts.join(' · ');
  }
  function setLabels(){
    document.documentElement.lang=language?'en':'zh-Hans';
    document.title=tr('brand')+' · '+tr('subbrand');
    for(const b of all('[data-t]'))b.textContent=tr(b.dataset.t);
    for(const txt of ['brand','subbrand','instructions'])$(txt).textContent=tr(txt);
    for(const k of ['guide','nav','helm','close','tide','maps'])$(k).setAttribute('aria-label',tr(k));
    const languageSwitch=$('lang');languageSwitch.title=language?'简体中文':'English';
    languageSwitch.textContent=language?'中':'EN';
    languageSwitch.lang=language?'zh-Hans':'en';
    languageSwitch.setAttribute('aria-label',languageSwitch.title);
    for (const [name,key] of [['guide','?'],['maps','M'],['reset','R'],['undo','Z'],['hint','H']]){
      $(name).title=tr(name)+'  ['+key+']';
    }
    for(const b of all('[data-d]')){
      b.setAttribute('aria-label',tr(b.dataset.d));
      b.title=tr(b.dataset.d);
    }
    $('save').textContent=canSave?'':tr('session');
  }
  function updateStatus(){
    const t=teach();
    let text,kind='';
    if(run.won()){
      kind='win';text=tr('won');
    }else if(notice){
      kind=notice.kind;text=tr(notice.id);
    }else if(requested) {
      kind='hint';const d=tr(requested[0]);
      text=say('建议'+d+'。从这里最少还需 '+requested.length+' 步。','Try '+d.toLowerCase()+'. '+requested.length+(requested.length===1?' move left.':' moves left.'));
    }else if(t>=0){
      text=tr('intro'+t);
    }else if(index===0&&run.steps()>0)text=tr('diverted');
    else text=charts[index].tip[language];
    $('status').dataset.kind=kind;
    if($('tip').textContent!==text)$('tip').textContent=text;
  }
  function flash(id,kind='alert',ttl=1900) {
    clearTimeout(eventTimer);notice={id,kind};updateStatus();
    eventTimer=setTimeout(()=>{notice=null;updateStatus();},ttl);
  }
  function removeNotice(){clearTimeout(eventTimer);notice=null;}
  function arrows(){
    const candidate=preview();
    const s=run.current();
    const dir=candidate?candidate.da:'R';
    $('headA').dataset.way=dir;
    $('headB').dataset.way=s.t?E.OPP[dir]:dir;
    for(const b of all('[data-d]')){
      b.classList.toggle('suggest',b.dataset.d===suggested()&&!hover);
      b.classList.toggle('pressed',b.dataset.d===pressed);
    }
  }
  function update(){
    const s=run.current(), spec=charts[index];
    const info=tr('chart')+' '+pad(index+1)+' / '+pad(charts.length);
    $('chartno').textContent=info.toUpperCase();
    $('chartname').textContent=spec.title[language];
    $('water').setAttribute('aria-label',info);
    board.setAttribute('aria-label',spec.title[language]+', '+chart.n+' × '+chart.n);
    $('spoken').textContent=chartDescription();
    // The text strip and the board share the same coordinates and colour/shape keys.
    for(const [tag,at,goal] of [['a',s.a,chart.goalA],['b',s.b,chart.goalB]]){
      $('name-'+tag).textContent=tag==='a'?say('青帆','Teal'):say('橙帆','Amber');
      $('reading-'+tag).textContent=position(at)+(at===goal?' ✓':' → '+position(goal));
    }
    $('bestdot').textContent=stamp(E.rating(spec.par,best[index]));
    $('steps').textContent=pad(run.steps());
    document.querySelector('[data-t="steps"]').textContent=language&&run.steps()===1?'Move':tr('steps');
    $('par').textContent=pad(spec.par);
    $('tide').classList.toggle('mirror',s.t===1);
    $('phase').textContent=tr('phase'+s.t);
    $('tide-message').textContent=tr('tide'+s.t);
    $('undo').disabled=run.steps()===0;
    $('reset').disabled=run.steps()===0;
    $('hint').disabled=run.won();
    $('pad').hidden=run.won();
    $('arrived').hidden=!run.won();
    $('resume').textContent=tr(index===charts.length-1?'logbook':'advance');
    arrows();updateStatus();animate();
  }
  function draw(now){
    if(!canvasSize)return;
    if(move){
      const f=E.bound((now-move.at)/210,0,1);
      move.progress=f*f*(3-2*f);
      if(f===1)move=null;
    }
    if(impact){
      impact.progress=E.bound((now-impact.at)/360,0,1);
      if(impact.progress>=1)impact=null;
    }
    const finishPulse=winAt===null?null:Math.max(0,(now-winAt)/680);
    pen.setTransform(1,0,0,1,0,0);pen.drawImage(diagram,0,0);
    pen.save();
    const z=canvasSize/Sea.span(chart);
    pen.scale(z,z);
    const f=preview();
    Sea.live(pen,chart,canvasSize,{s:run.current(),sec:motion.matches?0:now*.001,move,impact,preview:f,hint:!hover&&!!suggested(),finishPulse});
    pen.restore();
  }
  function refresh(now){
    raf=0;
    if(document.hidden||motion.matches||modal.open)return;
    if(move||impact||now-last>48||winAt!==null&&now-winAt<750){last=now;draw(now);}
    if(now<activeUntil)raf=requestAnimationFrame(refresh);
  }
  function animate(){
    if(document.hidden)return;
    const now=performance.now();activeUntil=now+10500;
    if(motion.matches)move=impact=winAt=null;
    draw(now);
    if(!motion.matches&&!modal.open&&!raf)raf=requestAnimationFrame(refresh);
  }
  function resize(force=false){
    const width=board.getBoundingClientRect().width;
    const dim=Math.round(width*Math.min(window.devicePixelRatio||1,2.5));
    if(!dim||(!force&&canvasSize===dim))return;
    canvasSize=dim;board.width=board.height=diagram.width=diagram.height=dim;
    const g=diagram.getContext('2d',{alpha:false}), k=dim/Sea.span(chart);
    g.save();g.scale(k,k);Sea.background(g,chart,index+1,width>=414);g.restore();
    animate();
  }
  function cancelTransients(){
    clearTimeout(medalTimer);removeNotice();
    hover=requested=drag=pressed=move=impact=winAt=null;
  }
  function loadChart(i){
    if(!Number.isInteger(i)||i<0||i>=charts.length||i>lastOpen())return;
    cancelTransients();index=i;chart=course[i];run=E.voyage(chart);
    resize(true);update();
  }
  function sail(dir) {
    if(!dir||modal.open||run.won())return;
    const prev=run.current(), r=run.move(dir);
    removeNotice();
    hover=drag=pressed=null;impact=null;
    if(r.reason){
      impact={at:performance.now()};flash(r.reason,'warn');
    }else{
      requested=null;
      move={prev,at:performance.now(),progress:0};
      if(run.won()){
        const previous=best[index];
        best[index]=previous===null?run.steps():Math.min(previous,run.steps());
        remember();
        winAt=performance.now();
        clearTimeout(medalTimer);
        medalTimer=setTimeout(()=>{if(run.won()&&!modal.open)show('win');},motion.matches?40:570);
      }else if(r.hold)flash('stay'+r.next.t);
      else if(r.next.a===chart.goalA&&prev.a!==chart.goalA)flash('dockA');
      else if(r.next.b===chart.goalB&&prev.b!==chart.goalB)flash('dockB');
    }
    update();
  }
  function undo(){
    if(run.undo()){
      cancelTransients();update();if(teach()<0)flash('restored','',1200);
    }
  }
  function reset(){
    cancelTransients();run.reset();update();
    if(teach()<0)flash('reboot','',1200);
  }
  function hint(){
    if(run.won())return;
    removeNotice();hover=pressed=null;
    requested=run.route();
    if(!requested)flash('noRoute','warn');
    update();
  }
  function advance(){
    if(index+1>=charts.length)show('maps');
    else loadChart(index+1);
  }
  function el(tag,cls,str){
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(str!==undefined)item.textContent=str;
    return item;
  }
  function icon(id){
    const ns='http://www.w3.org/2000/svg';
    const v=document.createElementNS(ns,'svg'), u=document.createElementNS(ns,'use');
    v.setAttribute('class','ico');v.setAttribute('aria-hidden','true');
    u.setAttribute('href','#'+id+'-icon');v.append(u);return v;
  }
  function action(text,doIt,bg='secondary'){
    const btn=el('button',bg,text);
    btn.addEventListener('click',()=>{dismiss();if(doIt)doIt();});return btn;
  }
  function mapMenu(){
    $('modal-eyebrow').textContent=say('已通航 '+total()+' / '+charts.length,'CLEARED '+total()+' / '+charts.length)+'   ·   ✦ '+stars()+'/'+charts.length*3;
    $('modal-title').textContent=tr('archive');
    const list=el('div','route-index');
    charts.forEach((spec,i)=>{
      const locked=i>lastOpen(), active=i===index, rating=E.rating(spec.par,best[i]);
      const b=action('',active?null:()=>loadChart(i),'');
      if(active)b.setAttribute('aria-current','true');
      b.disabled=locked;
      const label=el('span','num',pad(i+1));
      label.append(locked?icon('lock'):el('span','marks',stamp(rating)));
      const summary=locked?tr('locked'):best[i]!==null?say('最佳 '+best[i]+' 步','Best '+best[i]):active?tr('atSea'):tr('newChart');
      b.append(label,el('span','zone',spec.title[language]),el('small','',summary));
      list.append(b);
    });
    body.append(list);
    body.append(el('p','smallprint',say('先通航，再挑战最短航步。达到最短得三星，多一至两步得两星，其他通航得一星。','Clear a chart to open the next. Match par for 3 stars, finish within 2 more moves for 2, or complete for 1.')));
    if(!canSave)body.append(el('p','smallprint',tr('session')));
  }
  function guide(){
    $('modal-eyebrow').textContent=say('掌舵须知','HOW TO SAIL');
    $('modal-title').textContent=tr('guide');
    const book=el('ul','rulebook');
    const rules=[
      ['ship','gold','青帆配圆标，橙帆配菱标。两船同时停在各自的灯塔才算过关。单船到港后仍会移动。','Teal sails to the circle and amber to the diamond. Both must be home at once. A docked boat can still move.'],
      ['↑','mint','在海图上滑动，轻点青帆相邻的格子，或用方向盘、方向键和 WASD 发令。按住方向盘查看预演，移出按钮再松手可取消。','Swipe, tap a cell beside teal, press a helm arrow, or use WASD or the arrow keys. Hold a helm arrow to preview. Slide off before release to cancel.'],
      ['⇉','mint','青帆总按舵令走一格。顺潮时两船同向；每个有效航步通常都会转潮。','Teal follows your order by one cell. Flow sends both boats the same way. Each valid move usually flips the tide.'],
      ['⇄','lilac','镜潮时橙帆反向。出界、遇礁或遇关闭的门，只让受阻的船停下，另一艘仍可走。','In Mirror tide amber goes the opposite way. Edges, reefs and closed gates only stop the affected boat.'],
      ['×','gold','同挤一格、迎面换位、两船都未动，这三种舵令都作废，不计步也不转潮。允许跟进另一船刚离开的格子。','Sharing a cell, swapping places, or both staying still cancels the move and preserves the tide. Following into a vacated cell is allowed.'],
      ['⇋','lilac','第 5 张起出现潮门。双同向箭头是顺潮门，反向箭头是镜潮门。只有匹配的潮向能进。船已在门上时可停留或驶离。','Gates begin on chart 5. Parallel arrows admit in Flow, opposing arrows in Mirror. You may stay on or leave a gate after it closes.'],
      ['anchor','gold','第 7 张起出现定潮浮标。任一船驶入就保留本次潮向；原地停在浮标上不会再次触发。','Anchors begin on chart 7. If either boat enters one, keep this tide for the next move. Staying on one does not trigger it again.'],
      ['bulb','gold','提示从当前位置寻找最短航路，不扣星。Z 撤回，R 重航，H 提示，M 海图，Esc 关闭手册。','Hints find a shortest route from here and cost no stars. Z undoes, R resets, H hints, M opens charts and Esc closes panels.']
    ];
    for(const [symbol,color,zh,en] of rules){
      const li=el('li'),badge=el('span','symbol '+color);
      if(symbol.length>1)badge.append(icon(symbol));else badge.textContent=symbol;
      badge.setAttribute('aria-hidden','true');
      li.append(badge,el('span','',say(zh,en)));book.append(li);
    }
    const ok=el('div','dialog-actions');ok.append(action(tr('return'),null,'primary'));
    body.append(book,ok);
  }
  function win(){
    const n=run.steps(),par=pars[index],grade=E.rating(par,n);
    $('modal-eyebrow').textContent=pad(index+1)+'   ·   '+charts[index].title[language];
    const isLast=index===charts.length-1;
    $('modal-title').textContent=tr(isLast?'complete':'arrival');
    const starsBar=el('div','stars');
    starsBar.setAttribute('role','img');
    starsBar.setAttribute('aria-label',say(grade+' 星',grade+(grade===1?' star':' stars')));
    for(let j=0;j<3;j++){
      const symbol=icon('star');if(j>=grade)symbol.classList.add('dimmed');starsBar.append(symbol);
    }
    const report=el('div','report');
    report.append(starsBar,el('div','detail',say(n+' 航步 · 最短 '+par+' 步',n+(n===1?' move':' moves')+' · Par '+par)));
    body.append(report);
    body.append(el('p','',isLast?say('十二座海湾的灯塔已全部点亮。共收集 '+stars()+' / 36 颗星。','All twelve bays are lit. You collected '+stars()+' / 36 stars.'):say('下一站，'+charts[index+1].title[0]+'。','Next stop, '+charts[index+1].title[1]+'.')));
    body.append(el('p','smallprint',say('本图最佳 '+best[index]+' 步。','Chart best: '+best[index]+(best[index]===1?' move.':' moves.'))));
    if(!canSave)body.append(el('p','smallprint',tr('session')));
    const pair=el('div','dialog-actions');
    pair.append(action(tr('replay'),reset),action(tr(isLast?'logbook':'advance'),advance,'primary'));
    body.append(pair);
  }
  function show(type){
    if(modal.open)return;
    clearTimeout(medalTimer);
    modalType=type;returnFocus=document.activeElement;
    hover=pressed=drag=null;arrows();
    move=impact=null;
    draw(performance.now());
    body.replaceChildren();
    if(type==='guide')guide();
    else if(type==='maps')mapMenu();
    else win();
    modal.showModal();modal.scrollTop=0;
    if(type==='win')body.querySelector('.primary').focus({preventScroll:true});
    else if(type==='maps')body.querySelector('[aria-current]')?.focus({preventScroll:true});
    else $('close').focus({preventScroll:true});
  }
  function dismiss(){
    if(!modal.open)return;
    modalType=null;
    modal.close();
    if(returnFocus?.isConnected&&returnFocus!==document.body&&!returnFocus.disabled) returnFocus.focus({preventScroll:true});
    animate();
  }
  modal.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  modal.addEventListener('click',e=>{if(e.target===modal)dismiss();});
  $('maps').addEventListener('click',()=>show('maps'));
  $('guide').addEventListener('click',()=>show('guide'));
  $('close').addEventListener('click',dismiss);
  $('lang').addEventListener('click',()=>{
    language=1-language;setLabels();remember();update();
  });
  $('undo').addEventListener('click',undo);
  $('reset').addEventListener('click',reset);
  $('hint').addEventListener('click',hint);
  $('resume').addEventListener('click',advance);
  function clearHover(){
    if(!drag&&!hover&&!pressed)return;
    hover=drag=pressed=null;arrows();animate();
  }
  for(const b of all('[data-d]')){
    const d=b.dataset.d;
    b.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse'||drag||modal.open||run.won())return;
      hover=d;arrows();animate();
    });
    b.addEventListener('pointerleave',e=>{
      if(!e.buttons&&hover===d&&!pressed&&!drag)clearHover();
    });
    b.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag||modal.open||run.won())return;
      b.setPointerCapture(e.pointerId);
      drag={kind:'key',id:e.pointerId};hover=pressed=d;
      arrows();animate();
    });
    const inside=e=>{
      const r=b.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    };
    b.addEventListener('pointermove',e=>{
      if(drag?.kind!=='key'||drag.id!==e.pointerId)return;
      const next=inside(e)?d:null;
      if(next!==hover){hover=pressed=next;arrows();animate();}
    });
    b.addEventListener('pointerup',e=>{
      if(drag?.kind!=='key'||drag.id!==e.pointerId)return;
      const accept=inside(e);clearHover();
      if(accept)sail(d);
    });
    b.addEventListener('pointercancel',clearHover);
    b.addEventListener('lostpointercapture',e=>{if(drag?.kind==='key'&&drag.id===e.pointerId)clearHover();});
    b.addEventListener('click',e=>{if(e.detail===0)sail(d);});
  }
  function point(e){
    const r=board.getBoundingClientRect();
    return Sea.world(chart,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  }
  function fromDrag(pos){
    const dx=pos[0]-drag.start[0],dy=pos[1]-drag.start[1];
    const d=E.gesture(dx,dy);
    if(d)return d;
    if(Math.max(Math.abs(dx),Math.abs(dy))<.19&&E.nearCell(chart,run.current(),...pos)===drag.tap)return drag.tap;
    return null;
  }
  board.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag||modal.open||run.won())return;
    const start=point(e);
    board.setPointerCapture(e.pointerId);
    const tap=E.nearCell(chart,run.current(),...start);
    drag={kind:'map',id:e.pointerId,start,tap};
    hover=tap;arrows();animate();
  });
  board.addEventListener('pointermove',e=>{
    if(drag?.kind!=='map'||drag.id!==e.pointerId)return;
    const dir=fromDrag(point(e));
    if(dir!==hover){hover=dir;arrows();animate();}
  });
  board.addEventListener('pointerup',e=>{
    if(drag?.kind!=='map'||drag.id!==e.pointerId)return;
    const d=fromDrag(point(e));clearHover();if(d)sail(d);
  });
  board.addEventListener('pointercancel',clearHover);
  board.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)clearHover();});
  window.addEventListener('blur',clearHover);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    const k=e.key.toLowerCase();
    if(modal.open){
      if(modalType==='win'&&!e.repeat&&(k==='z'||k==='r')){
        e.preventDefault();dismiss();if(k==='z')undo();else reset();
      }
      return;
    }
    const dir=E.keyDirection(k);
    if(dir){
      e.preventDefault();if(!e.repeat)sail(dir);
      return;
    }
    if(e.repeat)return;
    if(k==='z')undo();
    else if(k==='r')reset();
    else if(k==='h')hint();
    else if(k==='m')show('maps');
    else if(k==='?'||k==='？'||(k==='/'&&e.shiftKey))show('guide');
    else if(k==='enter'&&run.won()&&e.target.tagName!=='BUTTON')advance();
    else return;
    e.preventDefault();
  });
  window.addEventListener('resize',()=>resize());
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clearHover();else animate();
  });
  if(motion.addEventListener)motion.addEventListener('change',animate);
  setLabels();loadChart(lastOpen());
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>resize()).observe(board);
}());
