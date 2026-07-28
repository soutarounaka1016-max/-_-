(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const startButton = document.getElementById('startButton');
  const hud = { score: document.getElementById('score'), coins: document.getElementById('coins'), lives: document.getElementById('lives'), time: document.getElementById('time') };
  const W = canvas.width, H = canvas.height, GROUND_Y = 446, GRAVITY = 2200;
  const input = { left: false, right: false, jump: false, jumpPressed: false };
  let state = 'title', last = 0, elapsedTimer = 0, cameraX = 0;
  let score = 0, coins = 0, lives = 3, timeLeft = 180;
  const platforms = [[0,GROUND_Y,620,94],[730,GROUND_Y,520,94],[1360,GROUND_Y,840,94],[2310,GROUND_Y,540,94],[2950,GROUND_Y,990,94]];
  const blocks = [[290,338,52,52],[342,338,52,52],[394,338,52,52],[875,328,52,52],[927,276,52,52],[979,328,52,52],[1480,350,52,52],[1532,298,52,52],[1584,246,52,52],[1970,330,52,52],[2022,330,52,52],[2074,330,52,52],[2460,348,52,52],[2512,296,52,52],[2564,244,52,52],[3150,342,52,52],[3202,342,52,52],[3254,342,52,52]];
  const coinSeeds = [[315,285],[367,285],[419,285],[900,270],[953,220],[1005,270],[1510,250],[1560,200],[1610,150],[1995,270],[2047,270],[2099,270],[2485,290],[2537,238],[2589,186],[3175,285],[3227,285],[3279,285],[3520,380],[3590,340],[3660,300]];
  const enemySeeds = [{x:510,type:'walker',dir:-1},{x:1030,type:'hopper',dir:-1},{x:1720,type:'walker',dir:1},{x:2140,type:'walker',dir:-1},{x:2690,type:'hopper',dir:1},{x:3390,type:'walker',dir:-1}];
  let worldCoins = [], enemies = [], player;
  const rectsOverlap = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  const solids = () => [...platforms,...blocks].map(([x,y,w,h])=>({x,y,w,h}));
  function resetRun(full=true){
    if(full){score=0;coins=0;lives=3;timeLeft=180;}
    player={x:84,y:350,w:42,h:58,vx:0,vy:0,onGround:false,inv:0,facing:1};
    worldCoins=coinSeeds.map(([x,y])=>({x,y,r:15,taken:false,phase:Math.random()*Math.PI*2}));
    enemies=enemySeeds.map(e=>({...e,y:GROUND_Y-38,w:42,h:38,vx:e.dir*(e.type==='hopper'?80:95),vy:0,alive:true,hopTimer:.7+Math.random()}));
    cameraX=0;elapsedTimer=0;updateHud();
  }
  function startGame(){resetRun(true);state='playing';overlay.classList.remove('visible');last=performance.now();requestAnimationFrame(loop);}
  function updateHud(){hud.score.textContent=String(score).padStart(6,'0');hud.coins.textContent=String(coins).padStart(2,'0');hud.lives.textContent=String(lives);hud.time.textContent=String(Math.max(0,Math.ceil(timeLeft)));}
  function moveBody(body,dt){
    body.x+=body.vx*dt;
    for(const s of solids()) if(rectsOverlap(body,s)){if(body.vx>0) body.x=s.x-body.w; else if(body.vx<0) body.x=s.x+s.w; body.vx=0;}
    body.y+=body.vy*dt; body.onGround=false;
    for(const s of solids()) if(rectsOverlap(body,s)){if(body.vy>0){body.y=s.y-body.h;body.vy=0;body.onGround=true;}else if(body.vy<0){body.y=s.y+s.h;body.vy=0;}}
  }
  function hitPlayer(){if(player.inv>0||state!=='playing')return;lives--;updateHud();if(lives<=0)return endGame(false,'GAME OVER');player.x=Math.max(84,cameraX+80);player.y=250;player.vx=-120;player.vy=-420;player.inv=2;}
  function update(dt){
    const accel=player.onGround?1800:950;
    if(input.left){player.vx-=accel*dt;player.facing=-1;} if(input.right){player.vx+=accel*dt;player.facing=1;}
    if(!input.left&&!input.right)player.vx*=Math.pow(player.onGround?.0007:.08,dt);
    player.vx=Math.max(-340,Math.min(340,player.vx));
    if(input.jumpPressed&&player.onGround){player.vy=-760;player.onGround=false;} input.jumpPressed=false;
    if(!input.jump&&player.vy<-250)player.vy+=1200*dt;
    player.vy+=GRAVITY*dt;moveBody(player,dt);player.x=Math.max(0,player.x);player.inv=Math.max(0,player.inv-dt);
    if(player.y>H+160){lives--;updateHud();if(lives<=0)return endGame(false,'GAME OVER');player.x=Math.max(84,cameraX+60);player.y=200;player.vx=0;player.vy=0;player.inv=1.5;}
    for(const c of worldCoins) if(!c.taken&&Math.hypot((player.x+player.w/2)-c.x,(player.y+player.h/2)-c.y)<42){c.taken=true;coins++;score+=100;updateHud();}
    for(const e of enemies) if(e.alive){
      e.vy+=GRAVITY*dt;e.hopTimer-=dt;if(e.type==='hopper'&&e.hopTimer<=0&&e.onGround){e.vy=-640;e.hopTimer=1.7;}
      const oldVx=e.vx;moveBody(e,dt);if(e.vx===0){e.dir*=-1;e.vx=-oldVx||e.dir*90;}
      if(rectsOverlap(player,e)){const stomp=player.vy>120&&player.y+player.h-e.y<30;if(stomp){e.alive=false;player.vy=-470;score+=e.type==='hopper'?350:250;updateHud();}else hitPlayer();}
    }
    cameraX+=((player.x-260)-cameraX)*Math.min(1,dt*5);cameraX=Math.max(0,Math.min(3000,cameraX));
    elapsedTimer+=dt;if(elapsedTimer>=1){timeLeft-=elapsedTimer;elapsedTimer=0;updateHud();if(timeLeft<=0)endGame(false,'TIME UP');}
    if(player.x>3800)endGame(true,'STAGE CLEAR!');
  }
  function endGame(win,title){state=win?'clear':'gameover';if(win)score+=Math.max(0,Math.ceil(timeLeft))*10;updateHud();overlay.innerHTML=`<h1>${title}</h1><p>${win?`スコア ${score}。星の門へ到達しました。`:'もう一度挑戦できます。'}</p><button id="startButton" type="button">もう一度</button><p class="help">左右移動とジャンプだけ。単純なのに人類は何十年も夢中です。</p>`;overlay.classList.add('visible');overlay.querySelector('button').addEventListener('click',startGame,{once:true});}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#17295d');sky.addColorStop(1,'#5969c7');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<70;i++){const x=(i*173-cameraX*.14)%(W+80);const y=30+(i*67)%270;const r=i%9===0?2.5:1.2;ctx.beginPath();ctx.arc(x<0?x+W+80:x,y,r,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#2e3d82';for(let i=0;i<8;i++){const x=i*240-(cameraX*.3%240);ctx.beginPath();ctx.moveTo(x-120,GROUND_Y);ctx.lineTo(x+60,260+(i%2)*45);ctx.lineTo(x+230,GROUND_Y);ctx.fill();}
    ctx.fillStyle='#1b285d';for(let i=0;i<11;i++){const x=i*175-(cameraX*.5%175);ctx.beginPath();ctx.moveTo(x-80,GROUND_Y);ctx.lineTo(x+25,330+(i%3)*25);ctx.lineTo(x+120,GROUND_Y);ctx.fill();}
  }
  function drawWorld(){
    ctx.save();ctx.translate(-cameraX,0);
    for(const [x,y,w,h] of platforms){ctx.fillStyle='#29365e';ctx.fillRect(x,y,w,h);ctx.fillStyle='#66d18f';ctx.fillRect(x,y,w,13);ctx.fillStyle='#3e4b72';for(let px=x+12;px<x+w;px+=42){ctx.fillRect(px,y+28,26,12);ctx.fillRect(px+12,y+58,22,10);}}
    for(const [x,y,w,h] of blocks){ctx.fillStyle='#d06b32';ctx.fillRect(x,y,w,h);ctx.fillStyle='#f4a94c';ctx.fillRect(x+5,y+5,w-10,8);ctx.strokeStyle='#7a351f';ctx.lineWidth=3;ctx.strokeRect(x+1.5,y+1.5,w-3,h-3);ctx.beginPath();ctx.moveTo(x+26,y);ctx.lineTo(x+26,y+h);ctx.moveTo(x,y+26);ctx.lineTo(x+w,y+26);ctx.stroke();}
    for(const c of worldCoins) if(!c.taken){const wobble=Math.sin(performance.now()/160+c.phase)*5;ctx.fillStyle='#ffe66a';ctx.beginPath();ctx.ellipse(c.x,c.y+wobble,10,16,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff9b22';ctx.lineWidth=4;ctx.stroke();}
    for(const e of enemies) if(e.alive){if(e.type==='walker'){ctx.fillStyle='#fa6479';ctx.fillRect(e.x,e.y,e.w,e.h);ctx.fillStyle='#7c2441';ctx.fillRect(e.x+5,e.y+27,12,11);ctx.fillRect(e.x+25,e.y+27,12,11);ctx.fillStyle='#fff';ctx.fillRect(e.x+9,e.y+8,8,8);ctx.fillRect(e.x+26,e.y+8,8,8);}else{ctx.fillStyle='#7bf0d0';ctx.beginPath();ctx.arc(e.x+21,e.y+18,21,0,Math.PI*2);ctx.fill();ctx.fillStyle='#183a4a';ctx.fillRect(e.x+7,e.y+28,10,10);ctx.fillRect(e.x+26,e.y+28,10,10);ctx.fillStyle='#fff';ctx.fillRect(e.x+10,e.y+10,7,7);ctx.fillRect(e.x+26,e.y+10,7,7);}}
    const gx=3850;ctx.fillStyle='#ddd';ctx.fillRect(gx,170,9,276);ctx.fillStyle='#ffe95c';ctx.beginPath();ctx.moveTo(gx+8,172);ctx.lineTo(gx+95,205);ctx.lineTo(gx+8,238);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 22px sans-serif';ctx.fillText('★',gx+35,215);
    if(!(player.inv>0&&Math.floor(player.inv*12)%2===0)){ctx.save();ctx.translate(player.x+player.w/2,player.y+player.h/2);ctx.scale(player.facing,1);ctx.fillStyle='#72a7ff';ctx.fillRect(-18,-20,36,42);ctx.fillStyle='#eaf3ff';ctx.fillRect(1,-11,12,12);ctx.fillStyle='#233b6f';ctx.fillRect(-18,22,13,8);ctx.fillRect(5,22,13,8);ctx.fillStyle='#ffcf70';ctx.fillRect(-14,-30,28,13);ctx.restore();}
    ctx.restore();
  }
  function render(){drawBackground();drawWorld();}
  function loop(now){if(state!=='playing')return;const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);render();if(state==='playing')requestAnimationFrame(loop);}
  const setKey=(key,down)=>{if(['ArrowLeft','a','A'].includes(key))input.left=down;if(['ArrowRight','d','D'].includes(key))input.right=down;if(['ArrowUp','w','W',' '].includes(key)){if(down&&!input.jump)input.jumpPressed=true;input.jump=down;}};
  addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();setKey(e.key,true);},{passive:false});addEventListener('keyup',e=>setKey(e.key,false));
  document.querySelectorAll('[data-control]').forEach(btn=>{const c=btn.dataset.control;const press=e=>{e.preventDefault();btn.classList.add('pressed');if(c==='jump'){if(!input.jump)input.jumpPressed=true;input.jump=true;}else input[c]=true;};const release=e=>{e.preventDefault();btn.classList.remove('pressed');if(c==='jump')input.jump=false;else input[c]=false;};btn.addEventListener('pointerdown',press);btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('pointerleave',release);});
  startButton.addEventListener('click',startGame,{once:true});resetRun(true);render();
})();
