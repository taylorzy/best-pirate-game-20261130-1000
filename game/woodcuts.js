{
// The plates share carved contours and broken highlights, as if pulled from the same block.
const ink='#142d35', deep='#203e43', ivory='#ffe5af', ochre='#e3aa5c', red='#ac5336';
const path=(d,fill,stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
const line=(d,color=ink,w=1)=>path(d,'none',color,w);
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const group=(transform,body,style='')=>'<g transform="'+transform+'" '+style+'>'+body+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function noise(i,k=1) {const x=Math.sin(i*42.917+k*76.13)*43758.545;return x-Math.floor(x);}
function plate(label,body,view='0 0 900 480') {
  return '<svg class="plate" viewBox="'+view+'" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid slice">'+body+'</svg>';
}
const bird=(x,y,k)=>group('translate('+x+' '+y+') scale('+k+')',path('M-14 0 Q-6 -5 0 2 Q5 -8 15 -7 Q5 -3 1 6 Q-6 1 -14 0',ink));
function mast(x,base,height,wide,color,mark,reef=false) {
  const top=base-height;
  let out=line('M'+(x-3)+' '+base+' L'+x+' '+(top-11),ink,3.4);
  out+=path('M'+x+' '+(top-11)+' q-11 -5 -28 1 l7 4 -13 3 q18 1 34 -3z',mark);
  for(let n=0;n<2;n++) {
    const w=wide*(n===0?.7:1),y=top+10+n*height*.33,h=height*(n===0?.29:.38);
    out+=group('translate('+x+' '+y+')',
      line('M'+(-w-5)+' 3 L'+(w+8)+' -4',ink,3)+
      path('M'+(-w)+' 3 Q-6 1 '+w+' -3 Q'+(w*.8)+' '+(h*.46)+' '+(w*.74)+' '+(h*.91)+' Q2 '+(h*.8)+' '+(-w*.95)+' '+(h+3)+' Q'+(-w*.7)+' '+(h*.54)+' '+(-w)+' 3',color,ink,1.15)+
      path('M'+(-w)+' 3 Q'+(-w*.5)+' '+(h*.48)+' '+(-w*.6)+' '+h+' l'+(-w*.35)+' 3 Q'+(-w*.68)+' '+(h*.48)+' '+(-w)+' 3',reef?'#8e503b':'#bc915e')+
      repeat(5,i=>{const sx=-w+(i+1)*w/3;return line('M'+sx+' 4 q'+(-5+i)+' '+(h*.4)+' -3 '+(h*.79),'#8c704f',.7);})+
      repeat(9,i=>line('M'+(-w*.9+i*w*.16)+' '+(h*.91)+' l'+(w*.1)+' -2','#a17e53',.7))+
      (n===1 && mark!==ink?group('translate(0 '+(h*.47)+') scale('+w/49+')',path('M-15 -9 Q-6 -8 0 -1 Q8 -15 19 -13 Q9 -8 2 9 Q-7 -2 -15 -9',mark)):'')); 
  }
  return out;
}
function vessel(type='Cutter',hostile=false,flagship=false) {
  const canvas=hostile?'#c87956':ivory,flag=hostile?'#4f3130':red;
  const brig=type!=='Cutter',frigate=type==='Frigate';
  let out=line('M-97 4 L-42 -93 L116 -7 M-39 -91 L-1 1 M8 -109 L119 -9',ink,1.15);
  if(brig) out+=mast(-52,0,92,25,canvas,flag,hostile);
  else out+=path('M-20 -86 Q-45 -49 -85 -17 Q-50 -21 -27 -10 Z',hostile?'#a0503d':'#cc9362',ink,1.3)+line('M-23 -80 Q-48 -43 -76 -23','#8f674c');
  out+=mast(brig?-1:-15,-1,brig?123:107,brig?32:34,canvas,flag,hostile);
  if(frigate) out+=mast(44,-4,89,19,canvas,flag,hostile);
  const fore=frigate?42:brig?1:-14;
  out+=path('M'+(fore+5)+' -98 Q48 -56 98 -15 Q54 -21 27 -11 Q30 -50 '+(fore+5)+' -98',hostile?'#dcad79':'#f3d09a',ink,1.1);
  out+=path('M'+(fore+9)+' -80 Q57 -44 85 -20 L65 -22 Z',hostile?'#b9805f':'#dfb283');
  out+=line('M-82 7 L'+(fore-2)+' -107 L76 -1 M-67 11 L-14 -84 L45 3 M-1 -89 L24 -1 M-80 -8 L-62 -65',ink,1);
  out+=repeat(13,i=>line('M'+(-23-i*1.45)+' '+(-80+i*6.1)+' l'+(6+i*.84)+' 1',ink,.9));
  out+=path('M-96 -14 L-72 -12 -65 -4 Q-12 6 47 -2 L83 -12 122 -18 93 -1 78 17 Q45 35 -40 31 Q-77 28 -87 15 Z',ink);
  out+=path('M-91 -7 Q-18 15 83 -6 L73 2 Q-6 22 -87 3 Z',ochre);
  out+=path('M-82 12 Q-16 30 76 10 Q46 31 -38 28 Z','#825640');
  out+=line('M-81 16 Q-7 34 66 16 M-69 20 Q-3 33 52 22','#bb8353',1);
  out+=repeat(frigate?12:brig?9:6,i=>path('M'+(-65+i*(frigate?12:brig?16:22))+' '+(2+3*Math.sin(i*.4))+' l6 1 -1 4 -6 -1 z',ink));
  out+=path('M-97 -23 l21 3 3 9 -22 -4z',deep,ink,1)+repeat(4,i=>path('M'+(-93+i*4.7)+' -20 l2.8 .5 v4 l-2.8 -.5z',ivory));
  out+=line('M62 -6 L125 -24 M81 -4 L120 -21',ink,2);
  out+=repeat(7,i=>line('M'+(-57+i*17)+' -2 v-5',ink,1.3))+line('M-65 -8 Q-4 4 58 -8',ink);
  if(flagship) out+=path('M-92 -20 v-23 q-11 -3 -19 1 l5 3 -7 4 21 -2z',red);
  return out;
}
function cloud(x,y,k) {
  return group('translate('+x+' '+y+') scale('+k+')',path('M0 0 q9 -4 18 -4 7 -10 21 -8 8 -12 23 -8 10 0 19 8 12 -3 25 6 19 0 32 4 l-28 3 -60 -1 -31 2z','#ffdd9c')+
    line('M14 5 h64 m7 0 h18 M45 9 h32','#dfad77',1));
}
function sky(storm=false) {
  const top=storm?'#85aba3':'#e6ae75',bottom=storm?'#f2d09a':'#ffdfa1';
  return '<defs><linearGradient id="skywash" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient><linearGradient id="seawash" x2=".15" y2="1"><stop stop-color="#75aa9a"/><stop offset=".43" stop-color="#438680"/><stop offset="1" stop-color="#214e58"/></linearGradient></defs>'+
    path('M0 0 H900 V264 H0Z','url(#skywash)')+circle(515,102,46,'#ffdf9a')+circle(515,102,36,'#ffe7ac')+
    repeat(4,i=>cloud(15+i*228,50+noise(i)*65,.58+noise(i,7)*.52))+
    repeat(11,i=>bird(230+noise(i,2)*430,36+noise(i,3)*100,.28+noise(i,9)*.48));
}
function bluffs() {
  return path('M0 201 l38 -15 44 2 25 -12 44 -7 19 -9 29 4 33 16 39 2 18 9 29 2 45 16 47 -2 48 8 41 -7 63 8 40 -17 45 -3 28 -12 50 3 42 -15 51 -6 52 -20 51 5 v84 H0Z','#96a49a')+
    path('M0 210 l62 -11 47 3 52 -10 55 2 24 8 71 1 78 14 70 1 52 9 76 -12 64 -1 52 -9 21 -9 54 -5 59 -18 88 -7 v74 H0Z','#748d86')+
    path('M0 222 q85 -14 138 -4 t102 0 q98 -3 184 8 t137 -3 q93 -1 151 -9 l58 -6 130 -13 v51 H0Z','#587d78');
}
function water() {
  let out=path('M0 230 Q192 225 428 231 T900 227 V480 H0Z','url(#seawash)');
  for(let i=0;i<365;i++) {
    const d=noise(i,12)**1.6,y=231+251*d,x=noise(i,8)*970-45,w=(4+noise(i,6)*30)*(.5+d*2.4);
    out+=path('M'+x+' '+y+' q'+w*.29+' '+(-1-d*4)+' '+w*.53+' -1 t'+w*.62+' -1 q'+(-w*.31)+' '+(2+d*3)+' '+(-w*.6)+' 2z',i%6===0?'#e0cf9a':i%3===0?'#87b7a3':i%3===1?'#53948c':'#336f72');
  }
  return out;
}
function pines(x,y,n,scale) {
  return repeat(n,i=>{const h=10+noise(i,3)*27;return group('translate('+(x+i*scale*6)+' '+(y+noise(i)*9)+') scale('+scale+')',path('M0 1 v-'+h+' l-3 9 2 -1 -5 8 3 -1 -6 8 5 -1 -6 6 h18 l-6 -6 3 1 -5 -8 3 1 -5 -8 2 1z',deep));});
}
function house(x,y,k,color='#c89864') {
  return group('translate('+x+' '+y+') scale('+k+')',path('M0 -32 L39 -30 56 -40 56 0 34 8 0 2Z',color,ink,1.3)+
    path('M0 -32 l16 -20 24 20 -4 7z',ochre,ink,1.4)+path('M16 -52 l32 -3 18 20 -26 5z','#794c3b',ink,1.2)+
    path('M39 -30 l17 -10 v40 l-22 8z','#84674c')+repeat(7,i=>line('M1 '+(-23+i*4)+' l32 4','#93754f',.7))+
    path('M6 -14 l9 1 v10 l-9 -1z M24 -16 l6 1 v19 l-6 -1z',ink)+line('M10 -13 v9 m-4 -5 8 1',ivory,.7));
}
function beacon(x,y,k) {
  return group('translate('+x+' '+y+') scale('+k+')',path('M-17 0 l9 -67 16 0 11 67Z',ivory,ink,2)+path('M2 -67 l6 0 11 67 -14 0z','#ae8f69')+
    path('M-12 -36 l24 -7 3 14 -29 8Z',red)+path('M-13 -65 h27 v-5 h-27z M-10 -71 v-13 h20 v13Z',ink)+
    path('M-7 -73 v-8 h5 v8z M1 -73 v-8 h6 v8z','#f7ca71')+path('M-14 -83 l13 -11 15 11z',red,ink,1.3)+line('M-1 -94 v-10',ink,1.3)+
    path('M-3 -9 q0 -7 6 -6 v15 h-6z',ink));
}
function quay(tier) {
  let out=path('M580 240 l42 -13 37 -2 19 -19 33 -8 25 -14 35 -4 26 -18 42 -7 25 -10 36 -5 v161 l-44 1 -53 -15 -27 -12 -50 -6 -30 -13 -55 -3z','#414e46',ink,1.2);
  out+=path('M580 238 l68 -17 33 -21 32 -6 23 -14 31 -5 27 -16 46 -9 60 -21 v20 l-52 15 -43 4 -37 19 -28 4 -29 15 -29 5 -22 15z','#b5a76b');
  out+=repeat(60,i=>{const x=639+noise(i)*267,y=239-(x-639)*.18+noise(i,4)*30;return line('M'+x+' '+y+' l'+(5+noise(i)*10)+' -5 l-3 5','#788271',1);});
  out+=pines(803,155,20,1.05)+beacon(773,183,.8)+house(701,204,.65)+house(663,220,.58);
  out+=house(828,213,1.2)+house(757,233,.92,'#d8b27d');
  if(tier>=2) out+=house(610,241,.71)+pines(841,145,9,.8);
  if(tier>=3) out+=beacon(631,222,.48)+house(714,220,.56);
  out+=path('M620 263 L900 244 900 260 622 277z','#876747',ink,2)+repeat(15,i=>line('M'+(624+i*20)+' '+(267-i*1.35)+' v'+(10+i%3*3),ink,3));
  out+=line('M823 246 l1 -96 7 2 -2 95 M828 155 l-86 30 3 4 83 -20 M826 168 l-50 11 44 29',ink,3)+line('M746 186 v32 q0 8 5 2',ink,1.5);
  return out;
}
function bollard(x,y,k) {
  return group('translate('+x+' '+y+') scale('+k+')',path('M-5 -21 q5 -5 11 0 l-1 29 -9 0z',deep,ink,1.4)+line('M-4 -17 q4 3 9 0 m-9 3 q4 3 9 0',ochre,1.2));
}
function dockyardPlate(s) {
  const b=s.ships[0];let out=sky()+bluffs()+water()+quay(s.yard);
  out+=group('translate(141 234) scale(.34)',vessel('Brig',true));
  if(s.ships.length>1) out+=group('translate(570 272) scale(.64)',vessel(s.ships[1].type));
  if(b) {
    out+=path('M170 383 q100 20 238 2 l-95 15 -106 -4 -55 -8z','#2b6264');
    out+=group('translate(322 341) rotate(-3) scale(1.5)',vessel(b.type,false,true));
    out+=repeat(24,i=>line('M'+(160+noise(i,1)*295)+' '+(377+noise(i,2)*18)+' q14 3 31 -1',i%3?'#85ad97':'#dec792',1.6));
  }
  out+=path('M558 480 L900 331 900 480Z','#966a45',ink,4);
  out+=repeat(19,i=>line('M'+(565+i*21)+' 486 L'+(840+i*8)+' '+(355+i*2),i%3?ink:ochre,1.5));
  out+=path('M536 479 l364 -160 v11 l-350 150z','#ce9b60',ink,2.5);
  out+=bollard(656,425,1.15)+bollard(807,360,.94)+line('M655 405 Q730 420 806 343',ink,3);
  out+=group('translate(851 408) rotate(-10)',path('M-28 -24 l35 -6 33 14 -37 8z','#c7985e',ink,2)+path('M-28 -24 l31 16 v46 l-31 -15z','#9d744c',ink,2)+path('M3 -8 l37 -8 v42 l-37 12z','#72563e',ink,2)+line('M7 -3 l27 23 M34 -10 l-27 39 M-23 -18 l22 43',ink,3));
  return plate('Woodcut of the Wick Finch and the lantern dockyard at sunset',out);
}
function battlePlate(battle,event,progress=1) {
  let out=sky(true)+bluffs()+water();
  const poses=new Map(),frame=event?.units||battle.initial;
  const allies=battle.initial.filter(b=>b.id>0),foes=battle.initial.filter(b=>b.id<0);
  function drawGroup(side,enemy) {
    for(let i=side.length-1;i>=0;i--) {
      const b=side[i],unit=frame.find(x=>x.id===b.id);
      const sinking=!unit.hp,leaving=unit.away;
      const f=event?.kind==='sink' && event.to===b.id?progress:1;
      let x=(enemy?681:239)+(enemy?-1:1)*i*64+(leaving?(enemy?60:-60):0);
      const y=(enemy?256:339)-i*27,scale=(enemy?.98:1.32)/(1+i*.42);
      poses.set(b.id,{x,y});
      if(sinking && f>=.98) {out+=line('M'+(x-25)+' '+(y+10)+' q20 -7 52 0','#d3c8a5',2);continue;}
      out+=path('M'+(x-102*scale)+' '+(y+23*scale)+' q68 18 '+(176*scale)+' -1 q-64 20 '+(-176*scale)+' 1z','#346c6b');
      out+=group('translate('+x+' '+(y+(sinking?54*f:0))+') rotate('+(sinking?24*f:Math.sin(progress*3+i)*1.5)+') scale('+(enemy?-scale:scale)+' '+scale+')',vessel(b.type,enemy,i===0));
    }
  }
  drawGroup(foes,true);drawGroup(allies,false);
  if(event && ['hit','miss'].includes(event.kind) && poses.has(event.from) && poses.has(event.to)) {
    const a=poses.get(event.from),b=poses.get(event.to),x=a.x+(a.x<b.x?37:-37),y=a.y+9,tx=b.x,ty=b.y+(event.kind==='miss'?48:0);
    const cx=(x+tx)/2,cy=Math.min(y,ty)-96;
    out+=line('M'+x+' '+y+' Q'+cx+' '+cy+' '+tx+' '+ty,'#303d40',3.8)+line('M'+x+' '+(y-1)+' Q'+cx+' '+(cy-1)+' '+tx+' '+(ty-1),'#efb968',2.1);
    const t=Math.min(1,progress*1.35),px=(1-t)**2*x+2*(1-t)*t*cx+t*t*tx,py=(1-t)**2*y+2*(1-t)*t*cy+t*t*ty;
    out+=circle(px,py,4.2,ink)+repeat(8,i=>circle(x+noise(i)*20-10,y-3-noise(i,2)*15,3+noise(i,4)*6,'#eed6aa'));
    if(progress>.5) out+=group('translate('+tx+' '+ty+')',path('M-4 7 l-18 -17 16 6 -5 -25 13 19 9 -19 -2 23 17 -9 -11 17z',event.kind==='hit'?'#efaa55':'#bde1cf',ink,1.3));
  }
  return plate('Engagement in Wickwater, illustrated from the battle log',out);
}

const waypoints=[[171,213],[412,118],[684,315],[682,100]];
function chartPlate(s) {
  const paper='#ead8ae',seaInk='#456865',coast='#b2ad82';
  let out=path('M0 0h900v480H0z',paper);
  out+=repeat(18,i=>line('M'+(i*55)+' 0v480','#d5c69e',.8))+repeat(10,i=>line('M0 '+(i*55)+'h900','#d5c69e',.8));
  out+=repeat(22,i=>{const angle=i*Math.PI/11;return line('M767 392 l'+Math.cos(angle)*940+' '+Math.sin(angle)*940,'#ceb991',.82);});
  out+=repeat(175,i=>{const x=noise(i,4)*900,y=noise(i,2)*480;return i%4===0?group('translate('+x+' '+y+')','<text font-size="8" fill="#ab9c7e" font-family="Georgia">'+(3+i%29)+'</text>'):line('M'+x+' '+y+' q4 2 8 0 t8 0','#baaf89',.9);});
  function island(x,y,k,d,n) {
    let a=path(d,'none','#c3bc93',13)+path(d,'none',paper,10)+path(d,'none','#acb499',6)+path(d,coast,seaInk,1.8);
    a+=repeat(n,i=>{const xx=(noise(i,n)-.5)*40,yy=(noise(i,8)-.5)*19;return path('M'+(xx-8)+' '+(yy+4)+' l8 -11 7 10 -7 -6z','#76846d');});
    return group('translate('+x+' '+y+') scale('+k+')',a);
  }
  out+=island(18,58,2.2,'M-100 -70 l174 -4 -12 37 14 9 -14 18 -16 1 -14 11 -13 -2 -10 16 -8 -2 -17 18 1 12 -18 5 -9 19 -28 4z',17);
  out+=island(290,385,1.4,'M-77 90 l2 -33 24 -15 16 -3 5 -18 19 -8 6 -10 18 -3 3 -12 14 2 16 -10 19 7 13 -9 15 4 -1 15 -18 10 -13 -1 -9 21 -18 8 6 16 -15 14 11 28z',25);
  out+=island(424,78,1,'M-60 -1 l13 -10 20 2 19 -14 12 3 6 -7 24 4 11 11 24 -4 8 8 -19 6 -13 -3 -21 9 -14 -3 -21 5 -11 -6 -21 6z',13);
  out+=island(699,270,1.4,'M-42 -18 l28 4 11 -13 8 6 16 -5 8 10 22 -3 14 9 -16 7 -9 13 -19 -6 -19 8 -10 -10 -18 0 -18 -7z',14);
  out+=island(855,47,1.9,'M-23 -63 h84 v96 l-21 -10 -7 -18 -19 6 -21 -14 -8 -14 -30 -4 9 -15z',13);
  out+=island(151,186,.8,'M-27 -8 l19 -4 7 -8 18 10 14 1 -9 9 -15 2 -12 9 -13 -6 -14 -1z',6);
  const [tx,ty]=waypoints[s.target];
  out+='<path d="M329 337 Q'+(tx-28)+' 282 '+tx+' '+ty+'" fill="none" stroke="#a34f37" stroke-width="3.5" stroke-dasharray="3 8" stroke-linecap="round"/>';
  out+=group('translate('+(329*.8+tx*.2)+' '+(337*.8+ty*.2-10)+') scale(.43)',vessel(s.ships[0]?.type||'Cutter',false,true));
  const label=(x,y,str,size=16,color=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" style="font:bold '+size+'px Georgia;fill:'+color+';paint-order:stroke;stroke:'+paper+';stroke-width:4px;stroke-linejoin:round">'+str+'</text>';
  out+=beacon(315,357,.35)+label(315,389,'Wickwater Yard',18);
  for(const [i,[x,y]] of waypoints.entries()) {
    const active=s.target===i;
    const m=circle(x,y,active?12:8,active?'#ad5136':seaInk)+circle(x,y,3,paper)+label(x,y+32,['Tallow Reach','Gull Narrows','Cinder Sound','The Iron Gate'][i],active?20:17)+
      '<circle cx="'+x+'" cy="'+y+'" r="27" fill="transparent"/>';
    out+='<g data-water="'+i+'" class="map-point">'+m+'</g>';
  }
  out+=group('translate(773 391)',repeat(8,i=>group('rotate('+i*45+')',path('M0 -37 l6 34 -6 -5 -6 5Z',i%2?coast:seaInk,seaInk,1)+path('M0 -37 v29 l-6 5z',paper)))+circle(0,0,4,ink)+label(0,-43,'N',13));
  out+=label(548,441,'T H E   L A N T E R N   S E A',15,seaInk);
  return plate('Pilot chart of the four waters and the selected expedition route',out);
}
function portrait(face=0) {
  const n=face%12,kind=n%6,skin=['#c59269','#ab795c','#cf9668','#a97554','#cf986c','#9f7158'][kind];
  let out=path('M0 0h100v108H0z',['#a9b8a5','#d0a27b','#c4ac79','#91aaa4'][n%4]);
  out+=repeat(30,i=>line('M'+(-96+i*8)+' 106 l74 -105','#e5ce9e',.65));
  out+=path('M4 110 q1 -23 19 -32 l17 -9 h18 l27 12 11 29z',n%3===0?'#425852':n%3===1?'#795648':'#374b52',ink,2.1);
  out+=path('M37 73 l2 -17 20 -3 3 18 -10 13z',skin,ink,1.6);
  out+=path('M38 71 l12 9 -7 13 -13 -15z M60 69 l-10 11 9 8 8 -14z',ivory,ink,1.3);
  out+=path('M43 83 l9 -3 5 6 -4 5 5 16 -12 -1 1 -15z',red,ink,1.2);
  out+=repeat(12,i=>line('M'+(9+i*2)+' '+(98+i%4)+' l8 -12 M'+(72+i)+' '+(93+i%4)+' l8 11','#b39e7c',.75));
  if(kind===1 || kind===4) out+=path('M26 44 q-2 -24 20 -24 27 -6 29 24 6 4 3 10 11 3 4 13 8 10 -3 16 -3 9 -12 6 2 -9 -5 -13 l-2 -19z',ink);
  out+=path(kind===2?'M28 36 q1 -20 28 -17 21 4 17 24 l-4 15 -8 15 -18 2 -15 -17 -2 -11q-9 -5 -4 -11z':'M29 37 Q29 18 51 19 Q71 20 71 37 L69 48 73 53 66 57 Q64 69 53 73 Q40 72 32 60 L29 52 Q21 53 22 43 Q23 37 29 39z',skin,ink,2);
  out+=path('M51 27 q11 6 13 16 l-7 4 5 4 -4 7 7 1 -7 10 7 -4 5 -10 4 -3 -4 -8 1 -14z','#957056');
  out+=line('M23 43 q4 -4 6 5 M36 41 q5 -3 11 -1 M55 40 q6 -4 12 -1',ink,2.3);
  out+=line('M37 46 q4 -3 9 -1 M56 44 q5 -2 9 0 M52 44 l-3 10 6 1 M44 61 q8 -3 15 -2',ink,1.4);
  out+=circle(42,45,1.5,ink)+circle(60,44,1.4,ink);
  if(kind===2 || kind===5) out+=path('M29 49 q9 11 17 9 8 -5 13 -2 l7 -4 -1 11 -5 12 -11 5 -10 -5 -8 -11z',ink)+line('M42 62 q9 -3 15 -3 m-15 9 5 3 m2 -3 1 5 m6 -9 -2 6','#ab9774',1);
  else out+=repeat(7,i=>line('M'+(34+i*1.6)+' '+(55+i%3*1.7)+' l2 -2','#87694e',.7));
  if(kind===0 || kind===3) {
    out+=path('M12 28 q14 -1 17 -18 l16 7 15 -10 10 11 16 -7 -5 21 q-21 -4 -43 4 l-17 3z',ink,ink,2)+line('M15 29 q14 4 23 1 t28 -4 l16 -9',ochre,2.5)+path('M42 24 l5 -4 4 2 5 -6 -3 10-6 1z',ivory);
  } else if(kind===1 || kind===4) {
    out+=path('M23 41 q-4 -20 12 -27 16 -9 34 2 l5 15 q-20 -2 -46 14 l-7 2z',red,ink,2)+line('M26 36 q15 -12 42 -10 M28 32 q15 -13 37 -11',ochre,1.3)+path('M23 39 l-9 -4 0 22 7 -7 4 14 4 -25z',red,ink,1.4);
    out+=circle(28,54,3,ochre);
  } else out+=path('M24 34 q-2 -18 15 -24 20 -5 31 8 l4 13 -4 5 -15 -3 -28 9 -8 -2z','#50615b',ink,2)+line('M22 35 q19 -11 48 -9 m-36 -8 -2 7 m8 -11 -4 10 m12 -12 -4 11 m13 -11 -4 9',ochre,1.2);
  if(n>=6) out+=line('M62 39 l-7 12','#e6bf90',1.4);
  return plate('Engraved officer portrait',out,'0 0 100 108');
}
globalThis.WickWoodcuts=Object.freeze({vessel,dockyardPlate,battlePlate,chartPlate,portrait});
}
