/* Hand-built canvas illustrations. World units: each square is 100 by 100. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports=factory(require('./core'));
  else root.Sea=factory(root.Tide);
}(typeof globalThis === 'object'?globalThis:this, function(E) {
  'use strict';
  const TAU=Math.PI*2, cos=Math.cos, sin=Math.sin;
  const CREAM='#fff5d8', INK='#082733', BRASS='#e0bd76', SKY='#54eddf', FIRE='#ff9d52', LILAC='#ceb8ff';
  const swatches=[
    {bright:SKY, pale:'#b2fff0', mid:'#18cbb9', deep:'#076773', dark:'#063b47'},
    {bright:FIRE,pale:'#ffe6b0',mid:'#ff853c',deep:'#ba411f',dark:'#642a21'}
  ];
  const span=c=>100*c.n+40;
  const center=(c,i)=>[20+100*(i%c.n)+50,20+100*Math.floor(i/c.n)+50];
  const world=(c,x,y)=>[(x*span(c)-20)/100,(y*span(c)-20)/100];
  function seeded(seed){
    let n=seed|0;
    return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296;};
  }
  // Primitive paths are deliberately independent of images, fonts and DOM APIs.
  function finish(g,fill,stroke,w) {
    if(fill){g.fillStyle=fill;g.fill();}
    if(stroke){g.lineWidth=w||1;g.strokeStyle=stroke;g.stroke();}
  }
  function line(g,p,col,w=1) {
    g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    finish(g,null,col,w);
  }
  function poly(g,p,col,edge,w) {
    g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();finish(g,col,edge,w);
  }
  function oval(g,x,y,rx,ry,col,edge,w) {
    g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);finish(g,col,edge,w);
  }
  function ring(g,x,y,r,a,b,col,w=1) {
    g.beginPath();g.arc(x,y,r,a,b);finish(g,null,col,w);
  }
  function glow(g,x,y,r,col) {
    const v=g.createRadialGradient(x,y,0,x,y,r);
    v.addColorStop(0,col);v.addColorStop(1,col.slice(0,7)+'00');
    g.fillStyle=v;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function fade(g,x,y,dx,dy,stops){
    const v=g.createLinearGradient(x,y,dx,dy);
    stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));return v;
  }
  function star(g,x,y,r,col){
    poly(g,[x,y-r,x+.18*r,y-.16*r,x+.78*r,y,x+.18*r,y+.16*r,x,y+r,x-.18*r,y+.16*r,x-.78*r,y,x-.18*r,y-.16*r],col);
  }
  function chartRose(g,x,y,r){
    g.save();g.translate(x,y);g.scale(r/100,r/100);
    const c='#b7d4b326';
    for(let i=0;i<4;i++){
      ring(g,0,0,[20,57,66,96][i],0,TAU,c,0.72);
    }
    for(let i=0;i<48;i++){
      const a=TAU*i/48;const b=i%6?61:54;
      line(g,[b*cos(a),b*sin(a),65*cos(a),65*sin(a)],c,i%6?.7:1.15);
    }
    for(let i=0;i<8;i++){
      const d=i%2?50:98;
      poly(g,[0,-d,-7,-7,0,0,7,-7],null,c,.7);
      poly(g,[0,-d,0,0,7,-7],'#d5e1c813');
      g.rotate(TAU/8);
    }
    g.restore();
  }
  function foam(g,x,y,w,col,weight=1.05){
    g.beginPath();g.moveTo(x-w*.5,y);
    g.quadraticCurveTo(x-w*.25,y+2.6,x,y-1);
    g.quadraticCurveTo(x+w*.25,y+2.6,x+w*.5,y);
    finish(g,null,col,weight);
  }
  function background(g,c,id,letters){
    const len=span(c),edge=len-20, rand=seeded((id+9)*2731);
    g.lineCap='round';g.lineJoin='round';
    g.fillStyle=fade(g,0,0,len*.55,len,['#093148','#11536a','#0a354c','#092b42']);
    g.fillRect(0,0,len,len);
    glow(g,len*.17,len*.65,len*.68,'#189f9c62');
    glow(g,len*.70,len*.16,len*.42,'#327b914f');
    // Sounding contours and compass engraving sit below the play grid.
    for(let i=0;i<30;i++){
      g.beginPath();
      for(let k=0;k<=80;k++){
        const x=k*len/80;const y=(i-3)*len/23+sin(k*.125+i*.1)*22+cos(k*.39-i*.21)*5;
        if(k===0)g.moveTo(x,y);else g.lineTo(x,y);
      }
      finish(g,null,'#86d5cb0d',.8);
    }
    chartRose(g,len*.53,len*.54,len*.435);
    for(let i=0;i<c.n*c.n*7;i++){
      const x=rand()*len,y=rand()*len,w=2+rand()*12;
      line(g,[x,y,x+w,y+rand()*.8],i%2?'#84e6d622':'#06334735',rand()*1.2+.35);
    }
    for(let i=0;i<c.n*c.n*1.4;i++){
      const x=rand()*len, y=rand()*len;
      foam(g,x,y,13+rand()*14,'#a5f1d727',1.2);
      if(rand()>.65)foam(g,x+3,y+4,11,'#a5f1d720',1.05);
    }
    g.save();
    // The playable square is inset from a brass instrument scale.
    g.beginPath();g.rect(20,20,len-40,len-40);g.clip();
    for(let i=0;i<c.cells.length;i++){
      const [x,y]=center(c,i);
      if(c.cells[i]==='#')glow(g,x,y,86,'#5cd8ad77');
      else if(i===c.goalA||i===c.goalB)glow(g,x,y,76,i===c.goalA?'#19f7d331':'#ffb45132');
      else if((Math.floor(i/c.n)+i%c.n)%2===0){
        g.fillStyle='#d9f9dc06';g.fillRect(x-50,y-50,100,100);
      }
    }
    for(let i=1;i<c.n;i++) {
      const x=20+i*100;
      line(g,[x,20,x,edge],'#a5e0dc61',1.12);line(g,[20,x,edge,x],'#a5e0dc61',1.12);
      for(let j=1;j<c.n;j++){
        const y=20+j*100;
        oval(g,x,y,2.0,2.0,'#9ad9cbac');
      }
    }
    for(let i=0;i<c.cells.length;i++){
      const [x,y]=center(c,i);
      if(c.cells[i]==='#')island(g,x,y,rand,i);
      else if(c.cells[i]==='.')oval(g,x,y,1.55,1.55,'#c0f0de67');
    }
    g.restore();
    const border='#cbb986';
    g.fillStyle='#052332bc';
    for(const p of [[0,0,len,20],[0,edge,len,20],[0,0,20,len],[edge,0,20,len]])g.fillRect(...p);
    g.strokeStyle='#96b8aa75';g.lineWidth=1.2;g.strokeRect(3,3,len-6,len-6);
    g.strokeStyle='#beb48ac5';g.lineWidth=1.2;g.strokeRect(20,20,len-40,len-40);
    // Tick marks and registration crosses.
    for(let j=0;j<4;j++){
      line(g,[4,34,4,4,34,4],border,1.7);
      line(g,[12,7,12,17],'#d9c693',1.1);line(g,[7,12,17,12],'#d9c693',1.1);
      oval(g,12,12,2,2,CREAM);
      for(let i=1;i<c.n*10;i++){
        const x=20+i*10;if(i%10===5)continue;
        line(g,[x,19,x,i%10===0?10:16],i%10===0?'#ebd9abaf':'#abcebe74',1.15);
      }
      if(letters) {
        g.fillStyle='#e9dbb6';g.font='11px ui-monospace, monospace';g.textAlign='center';g.textBaseline='middle';
        for(let i=0;i<c.n;i++){
          const k=j>1?c.n-1-i:i;
          g.save();g.translate(70+i*100,12);g.rotate(-j*Math.PI*.5);
          g.fillText(j%2===0?String.fromCharCode(65+k):String(k+1),0,0);
          g.restore();
        }
      }
      g.translate(len,0);g.rotate(Math.PI*.5);
    }
  }
  function island(g,x,y,rand,i){
    g.save();g.translate(x,y);
    const key=(i+Math.floor(rand()*5))%5,rx=36+rand()*4,ry=27+rand()*5;
    const shape=Array.from({length:12},(_,k)=>{
      const a=k*TAU/12+rand()*.09;
      const d=.79+.21*rand();
      return [cos(a)*rx*d,sin(a)*ry*d];
    });
    const outline=(s,dx,dy)=>shape.flatMap(([px,py])=>[px*s+dx,py*s+dy]);
    poly(g,outline(1.27,2,6),'#41b4a66e','#89e3c770',1.4);
    poly(g,outline(1.13,0,6),'#9be7cba6','#dbf7d9cf',1.7);
    poly(g,outline(1,1,8),'#102f39','#0a3440',2.8);
    for(let k=0;k<shape.length/2;k++){
      const [x1,y1]=shape[k], [x2,y2]=shape[k+1];
      poly(g,[x1,y1-2,x2,y2-2,x2,y2+7,x1,y1+8],['#294d51','#47675d','#315059','#375b57','#547467','#537661'][k]);
      line(g,[x1,y1,x1,y1+5],'#153746',1.5);
    }
    poly(g,outline(1,0,-2),'#738576','#c2c697',1.5);
    poly(g,outline(.92,-1,-4),fade(g,-12,-20,2,24,['#c0bb80','#7f926a','#4c7464']));
    poly(g,outline(.73,-3,-5),'#497463');
    for(let k=0;k<7;k++) {
      const px=rand()*37-18,py=rand()*29-17,r=5+rand()*12;
      oval(g,px,py,r,r*.65,k%2?'#456e56':'#729266');
    }
    // Slate clusters with sunlit facets.
    const stone=(px,py,r)=>{
      const h=r*.87;
      poly(g,[px-r,py,px-.6*r,py-h,px+.2*r,py-1.65*h,px+r,py-.15*h,px+.45*r,py+.3*h,px-r*.5,py+.38*h],'#22424b','#233f46',1.1);
      poly(g,[px-r,py,px-.6*r,py-h,px+.2*r,py-1.65*h,px-r*.4,py+.1*h],'#b0b69a');
      poly(g,[px-r*.4,py+.1*h,px+.2*r,py-1.65*h,px+.55*r,py-.07*h],'#6c8379');
    };
    const scrub=(px,py,r)=>{
      for(let step=0;step<3;step++) {
        const d=(step-1)*r*.56;
        oval(g,px+d,py+1,r*.57,r*.4,'#244a45');
        oval(g,px+d,py-2-step%2*3,r*.53,r*.55,step===1?'#d3a85b':'#8a9954');
        oval(g,px+d-1,py-4-step%2*3,r*.29,r*.27,step===1?'#ecd48b':'#b1bd77');
      }
    };
    const pine=(px,py,h)=>{
      g.save();g.translate(px,py);g.scale(h/30,h/30);
      oval(g,3,0,7,2.4,'#153f42ac');
      line(g,[0,-15,0,0],'#453d2c',2.3);
      for(let layer=0;layer<3;layer++) {
        const top=layer*6,b=7+top,w=9-layer*1.8;
        poly(g,[-w,-b,0,-b-14,w,-b,0,-b+2],'#113f42','#123e40',1.4);
        poly(g,[-w,-b,0,-b-14,-1,-b+1],layer===2?'#a9c774':'#5f9e66');
      }
      g.restore();
    };
    switch(key) {
      case 0:
        stone(8,1,13+rand()*6);stone(20,6,8);stone(-14,11,7);
        pine(-15,3,27+rand()*10);pine(-6,12,22+rand()*13);pine(6,15,19);
        break;
      case 1:
        pine(13,2,33+rand()*5);pine(2,-4,24);
        stone(-11,7,18);stone(3,12,9);scrub(16,13,8);
        break;
      case 2:
        stone(-7,-3,20);stone(8,8,19);stone(20,12,6);
        scrub(-15,12,8);pine(0,16,22);
        break;
      case 3:
        pine(-14,4,22);pine(0,-1,34+rand()*5);pine(10,5,26);
        stone(21,8,6);stone(-12,14,8);scrub(5,14,9);
        break;
      default:
        stone(14,-3,15);pine(-10,-1,30+rand()*6);
        pine(-20,10,19);scrub(-3,12,10);stone(16,14,11);
    }
    for(let k=0;k<3;k++) {
      const px=rand()*37-20,py=rand()*6+15;
      oval(g,px,py,2.8,1.7,'#e1c982');
    }
    foam(g,-11,33,19,'#e2f4d9cd',1.6);foam(g,20,27,12,'#d6ffe7cc',1.25);
    g.restore();
  }
  function signal(g,x,y,p,amber,r) {
    if(amber)poly(g,[x,y-r,x+r,y,x,y+r,x-r,y],p.dark,CREAM,.8);
    else oval(g,x,y,r*.91,r*.91,p.dark,CREAM,.8);
  }
  function tower(g,x,y,amber,sec,occupied,correct) {
    const p=swatches[+amber], throb=sin(sec*2+(amber?2.8:0));
    g.save();g.translate(x,y);
    glow(g,0,0,47,p.bright+'47');
    for(let k=0;k<4;k++)ring(g,0,0,43,k*TAU/4+.2,k*TAU/4+1.37,correct?CREAM:p.bright,correct?3:1.85);
    if(occupied){g.translate(-16,-16);g.scale(.65,.65);}
    if(!occupied) {
      const angle=amber?.58:-.58, lean=.13*sin(sec*.65+(amber?0:1.3));
      g.save();g.translate(0,-21);g.rotate(angle+lean);
      poly(g,[0,-3,68,-19,68,18,0,3],fade(g,0,0,68,0,[p.pale+'80',p.bright+'16',p.bright+'00']));
      g.restore();
    }
    oval(g,1,26,35,11,'#082c399a','#b4e8c66e',1);
    oval(g,0,22,29,8,p.dark,'#071f30',2);
    oval(g,0,18,29,8,'#6b7f77','#a9b897',1.4);
    for(let i=-2;i<=2;i++){
      const h=(i+2)%2?8:6;
      line(g,[i*10,25-Math.abs(i),i*10,25-Math.abs(i)-h],'#28464a',1.1);
    }
    poly(g,[-15,20,-8,-16,8,-16,15,20],fade(g,-15,0,14,0,['#faf2d2','#fff8dc','#b9c3a7']),INK,2.25);
    poly(g,[-13,7,-11,-2,11,-2,13,7],fade(g,-13,0,13,0,[p.bright,p.mid,p.deep]));
    line(g,[8,-13,12.5,17],'#25434d72',3.4);
    g.beginPath();g.moveTo(-3,20);g.lineTo(-3,14);g.quadraticCurveTo(0,9,3,14);g.lineTo(3,20);finish(g,INK);
    signal(g,0,2,p,amber,3.6);
    poly(g,[-14,-13,14,-13,11,-9,-11,-9],p.deep,INK,1.8);
    line(g,[-14,-14,14,-14],CREAM,2.1);
    line(g,[0,-35,0,-39],INK,1.4);
    oval(g,0,-39,1.65,1.65,BRASS);
    poly(g,[-11,-27,0,-36,11,-27],p.bright,INK,2);
    poly(g,[0,-35,3,-27,10,-27],p.deep);
    g.fillStyle=p.pale;g.fillRect(-8,-27,16,11.6);
    for(const u of [-8,8])line(g,[u,-27,u,-15],INK,1.9);
    glow(g,0,-21,19+3*throb,p.bright+'f0');
    star(g,0,-21,7+throb,'#fff9e5');oval(g,0,-21,2.5,2.5,'#fffded');
    foam(g,0,33,17,p.pale+'c0',1.7);
    if(!occupied) {
      for(let k=0;k<3;k++)line(g,[18+k*3,21+k*.35,18+k*3,17+k*.35],'#f1dfaf',1.65);
    }
    g.restore();
  }
  function boat(g,x,y,amber,sec,small,correct,moving,dx,dy) {
    const p=swatches[+amber];
    g.save();g.translate(x,y);
    const phase=sec*2.1+(amber?2.4:0);
    g.translate(small?6:0,(small?11:0)+cos(phase)*1.5);
    if(small)g.scale(.77,.77);
    if(moving){
      g.save();g.rotate(Math.atan2(dy,dx));
      for(const side of [-1,1]){
        poly(g,[-7,side*7,-42,side*16,-60,side*12,-18,side*4],fade(g,-63,0,-7,0,[p.pale+'00',p.pale+'b0']));
        line(g,[-20,side*10,-34,side*14],CREAM,1.65);
      }
      g.restore();
    }
    glow(g,0,0,49,p.bright+'4d');
    oval(g,0,26,38,8,'#05283e80');
    for(const d of [-1,1]) {
      foam(g,d*22+sin(phase)*1.4,25,20,'#cdf5e1c0',2.2);
      foam(g,d*12,31,15,p.pale+'b5',1.45);
    }
    g.rotate(sin(phase)*.042);
    // Sailboat silhouette, lapstrake hull and two billowing sails.
    poly(g,[-35,9,-17,11,19,11,37,5,25,24,-21,24],INK,'#052333',3.4);
    poly(g,[-31,11,-15,14,18,14,34,8,29,15,20,20,-20,20],p.mid,CREAM,1.25);
    line(g,[-23,21,20,21],p.deep,3);
    line(g,[-31,10,18,12,35,6],CREAM,2);
    for(let i=-1;i<=1;i++)oval(g,i*9,17,1.55,1.55,INK);
    line(g,[-2,-40,-2,10],INK,4.5);
    line(g,[-2,-40,-2,10],'#fad198',2);
    poly(g,[-1,-40,14,-36,0,-31],p.bright,INK,1.3);
    g.beginPath();g.moveTo(-6,-33);g.quadraticCurveTo(-13,-16,-31,3);
    g.quadraticCurveTo(-18,0,-6,7);g.closePath();
    finish(g,fade(g,-25,-20,-5,8,['#eee8bc','#fff9e4','#abbba6']),INK,2.2);
    g.beginPath();g.moveTo(1,-33);g.quadraticCurveTo(21,-22,30,3);
    g.quadraticCurveTo(13,1,1,7);g.quadraticCurveTo(7,-10,1,-33);g.closePath();
    finish(g,fade(g,1,-22,28,-3,[p.pale,p.bright,p.mid]),INK,2.4);
    g.beginPath();g.moveTo(1,-33);g.quadraticCurveTo(18,-13,20,2);
    g.lineTo(29,3);g.quadraticCurveTo(20,-21,1,-33);finish(g,p.deep+'93');
    signal(g,12,-8,p,amber,4.6);
    g.restore();
    if(correct){
      g.save();g.translate(x+28,y-27);
      oval(g,0,0,11,11,p.dark,CREAM,1.6);
      line(g,[-5,0,-1,4,6,-5],CREAM,2.7);
      g.restore();
    }
  }
  function anchor(g,x,y,sec) {
    g.save();g.translate(x,y+sin(sec*1.9+x)*.8);
    for(let i=0;i<4;i++)ring(g,0,0,35,TAU*i/4+sec*.15,TAU*i/4+sec*.15+.92,'#dcb67499',1.25);
    oval(g,0,4,28,28,'#062938');
    oval(g,0,0,27,27,'#163948','#edd18c',2.2);
    ring(g,0,0,23,0,TAU,'#907953',1.1);
    oval(g,0,-12,4,4,null,CREAM,3.1);
    line(g,[0,-8,0,15],CREAM,3.2);line(g,[-8,-4,8,-4],CREAM,3.1);
    g.beginPath();g.moveTo(-14,4);g.quadraticCurveTo(-9,13,0,15);g.quadraticCurveTo(9,13,14,4);finish(g,null,CREAM,3.3);
    for(const d of [-1,1])poly(g,[d*15,1,d*16,9,d*8,5],CREAM);
    g.restore();
  }
  function gate(g,x,y,type,t,sec) {
    const open=E.gateOpen(type,t), mirror=type==='=', color=mirror?LILAC:'#9debd0';
    g.save();g.translate(x,y);
    if(open)glow(g,0,0,47,color+'52');
    for(const d of [-1,1]){
      g.fillStyle='#062938be';g.fillRect(d*30-4,-24,10,55);
      line(g,[d*26,-26,d*36,-26,d*36,26,d*26,26],color,open?2:3);
      for(const t of [-1,1])oval(g,31*d,26*t,3.5,3.5,open?color:INK,color,1.6);
    }
    g.fillStyle=open?'#06374c91':'#172e40ef';g.fillRect(-29,-20,58,40);
    if(!open){
      for(let i=-1;i<=1;i++){
        line(g,[-23+i*16,-19,-8+i*16,19],color+'30',3.2);
      }
      for(const u of [-1,1])line(g,[-31,u*19,31,u*19],color,4);
    }
    if(!open){
      // A solid lock distinguishes a shut gate even without color.
      ring(g,0,21,5.5,Math.PI,TAU,INK,5);
      ring(g,0,21,5.5,Math.PI,TAU,'#ffe4ad',2.5);
      poly(g,[-8,21,8,21,8,32,-8,32],'#f2cc88',INK,1.7);
      oval(g,0,26,1.8,2.25,INK);
    }
    for(const j of [-1,1]) {
      const d=mirror&&j===1?-1:1;
      const y0=j*7;
      const p=open?sin(sec*2)*2:0;
      line(g,[(-14+p)*d,y0,(14+p)*d,y0],color,3.2);
      line(g,[(8+p)*d,y0-4.8,(14+p)*d,y0,(8+p)*d,y0+4.8],color,3.2);
    }
    g.restore();
  }
  function vector(g,x,y,dx,dy,col,stop,hint) {
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    const length=stop?41:79, head=stop?7:10;
    if(!stop){
      line(g,[29,0,length,0],'#031f33',7.5);
      line(g,[29,0,length,0],col,3.9);
      poly(g,[length-head,-head,length+6,0,length-head,head],col,'#052738',1.8);
      if(hint)ring(g,length+21,0,28,0,TAU,col+'c5',1.6);
    }else{
      oval(g,length,0,head+2,head+2,INK,col,1.35);
      line(g,[length,-5,length,5],col,3.2);
    }
    g.restore();
  }
  function live(g,c,size,frame){
    const {s,sec,move,preview,hint,impact,finishPulse}=frame;
    const n=span(c);
    g.lineCap='round';g.lineJoin='round';
    // A sparse field of sun glints recurs under the instruments.
    g.save();g.beginPath();g.rect(20,20,n-40,n-40);g.clip();
    for(let i=0;i<16;i++){
      const x=28+(i*137.701+size*.017)%(n-56)+3*sin(sec*.45+i);
      const y=28+(i*73.117+17)%(n-56);
      const a=Math.max(0,sin(sec*1.3+2.48*i));
      if(a>.5)star(g,x,y,4.2*a,'#e1ffdf79');
    }
    for(let i=0;i<c.cells.length;i++){
      if(c.cells[i]==='~')anchor(g,...center(c,i),sec);
      else if(c.cells[i]==='+'||c.cells[i]==='=')gate(g,...center(c,i),c.cells[i],s.t,sec);
    }
    const occupied=i=>s.a===i||s.b===i;
    for(let k=0;k<2;k++) {
      const home=k?c.goalB:c.goalA;
      tower(g,...center(c,home),!!k,sec,occupied(home),(k?s.b:s.a)===home);
    }
    for(let k=0;k<2;k++){
      const at=k?s.b:s.a, home=k?c.goalB:c.goalA;
      const [x,y]=center(c,at);
      let dx=0,dy=0,p=1;
      if(move){
        const from=k?move.prev.b:move.prev.a;
        const [x0,y0]=center(c,from);
        dx=x-x0;dy=y-y0;p=move.progress;
      }
      const onTower=at===c.goalA||at===c.goalB;
      const px=x-(1-p)*dx,py=y-(1-p)*dy;
      if(impact && impact.progress<1) {
        const a=impact.progress;
        ring(g,x,y,36+a*9,0,TAU,'rgba(255,157,131,'+(1-a)+')',3.2);
      }
      boat(g,px,py,!!k,sec,onTower&&p>.68,at===home&&p>.97,(dx!==0||dy!==0)&&p<1,dx,dy);
      if(!onTower && c.cells[at]!=='.'){
        const t=c.cells[at];
        g.save();g.translate(x+31,y+28);g.scale(.41,.41);
        if(t==='~')anchor(g,0,0,sec);else gate(g,0,0,t,s.t,sec);
        g.restore();
      }
    }
    if(preview&&!move){
      for(let k=0;k<2;k++){
        const from=k?s.b:s.a, dest=k?preview.b:preview.a;
        const [x,y]=center(c,from), [dx,dy]=E.V[k?preview.db:preview.da];
        const col=preview.reason?'#ff9f82':swatches[k].pale;
        vector(g,x,y,dx,dy,col,dest===from,hint);
      }
      if(preview.reason==='clash'||preview.reason==='swap'){
        const [ax,ay]=center(c,preview.a), [bx,by]=center(c,preview.b);
        const x=(ax+bx)/2,y=(ay+by)/2;
        oval(g,x,y,13,13,'#762d29',CREAM,1.4);
        for(const u of [-1,1])line(g,[x-5,y+5*u,x+5,y-5*u],CREAM,3.1);
      }
    }
    if(finishPulse!=null&&finishPulse<1){
      for(let k=0;k<2;k++){
        const [x,y]=center(c,k?s.b:s.a);
        for(let j=0;j<16;j++){
          const a=j*TAU/16+finishPulse*.2;
          const r=(32+finishPulse*(42+(j%4)*9));
          star(g,x+r*cos(a),y+r*sin(a),6*(1-finishPulse),j%2?CREAM:swatches[k].bright);
        }
      }
    }
    g.restore();
  }
  return Object.freeze({span,center,world,background,live});
}));
