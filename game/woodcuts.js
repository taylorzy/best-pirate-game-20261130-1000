{
// The plates share carved contours and broken highlights, as if pulled from the same block.
const ink='#142d35', deep='#203e43', ivory='#ffe5af', ochre='#e3aa5c', red='#ac5336';
const path=(d,fill,stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
const line=(d,color=ink,w=1)=>path(d,'none',color,w);
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const group=(transform,body,style='')=>'<g transform="'+transform+'" '+style+'>'+body+'</g>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function noise(i,k=1) {const x=Math.sin(i*42.917+k*76.13)*43758.545;return x-Math.floor(x);}
function plate(label,body,view='0 0 900 480',fit='slice') {
  return '<svg class="plate" viewBox="'+view+'" role="img" aria-label="'+globalThis.WickCompany.escapeText(label)+'" preserveAspectRatio="xMidYMid '+fit+'">'+body+'</svg>';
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
      repeat(13,i=>line('M'+(-w*.91+i*w*.13)+' '+(h*(.9+.04*Math.cos(i*.5)))+' l'+(w*.085)+' -2','#a17e53',.75))+
      path('M'+(-w*.74)+' '+(h*.16)+' Q'+(-w*.22)+' '+(h*.22)+' '+(w*.91)+' '+(h*.05)+' Q'+(w*.22)+' '+(h*.31)+' '+(-w*.67)+' '+(h*.24)+'Z',hostColor(color))+
      line('M'+(-w*.61)+' '+(h*.58)+' Q0 '+(h*.53)+' '+(w*.76)+' '+(h*.45),'#ba996c',.7)+
      repeat(6,i=>line('M'+(-w*.54+i*w*.21)+' '+(h*.56-i*.5)+' l1.5 3.5','#977956',.75))+
      (n===1 && mark!==ink?group('translate(0 '+(h*.47)+') scale('+w/49+')',path('M-15 -9 Q-6 -8 0 -1 Q8 -15 19 -13 Q9 -8 2 9 Q-7 -2 -15 -9',mark)):'')); 
  }
  return out;
}
function hostColor(color) {return color===ivory?'#ebc68e':'#b6664c';}
function deckHand(x,y,tone) {
  return group('translate('+x+' '+y+')',circle(0,-4.1,1.65,'#c69a6c')+path('M-1.3 -3h2.3l1.8 4-1.7 .5-.2 3h-2.4l.4-3-2.1-1z',tone)+line('M-2 -5 h4',ink,1.2));
}
function vessel(type='Cutter',hostile=false,flagship=false,wear=0) {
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
  if(frigate) out+=path('M-86 -18 l3 -13 29 3 6 20 -21 -1z','#825a41',ink,1.5)+
    repeat(5,i=>path('M'+(-80+i*5)+' -25 l3 .5 v7 l-3 -.5z','#d9aa69',ink,.65))+
    line('M-86 -31 l33 4 m-31 2 30 4 m-23 43 Q-2 33 70 13',ochre,1.5)+
    repeat(11,i=>path('M'+(-66+i*12)+' '+(14+6*Math.sin(i*.37))+' h4v3h-4z',ink));
  if(brig && !frigate) out+=path('M42 -3 l8 -9 25 -3 3 7z','#876546',ink,1)+line('M46 -8l30 -5',ochre,1.5);
  out+=line('M-81 16 Q-7 34 66 16 M-69 20 Q-3 33 52 22','#bb8353',1);
  out+=repeat(frigate?12:brig?9:6,i=>path('M'+(-65+i*(frigate?12:brig?16:22))+' '+(2+3*Math.sin(i*.4))+' l6 1 -1 4 -6 -1 z',ink));
  out+=path('M-97 -23 l21 3 3 9 -22 -4z',deep,ink,1)+repeat(4,i=>path('M'+(-93+i*4.7)+' -20 l2.8 .5 v4 l-2.8 -.5z',ivory));
  out+=line('M62 -6 L125 -24 M81 -4 L120 -21',ink,2);
  out+=line('M79 -4 Q94 -2 121 -22 M88 -5 Q98 -6 114 -18','#b59268',.9);
  out+=path('M-90 -12 l21 3 -2 3 -20 -2z',ochre)+path('M-96 -23 l-3 -4 24 3 3 4z',ink);
  out+=repeat(13,i=>line('M'+(-80+i*12)+' '+(11+Math.sin(i*.35)*7)+' l8 -1','#ac764d',.8));
  out+=repeat(6,i=>line('M'+(-72+i*24)+' '+(5+Math.sin(i*.5)*5)+' l-2 9',ink,.9));
  out+=path('M-93 0 q-7 -5 -6 -17 l3 1 4 12z','#a87b51',ink,1)+line('M-96 -26 l1 -12',ink,1.8);
  out+=line('M56 -4 q-1 13 4 18 m-9 -6 q1 8 9 7 q7 -2 5 -9 m-14 2 1 4 3 -3 m9 -3 -2 3 4 1',ink,1.6);
  out+=repeat(brig?6:4,i=>deckHand(-52+i*(brig?16:22),-4+2*Math.sin(i),i%2?'#ab573a':'#38585a'));
  if(wear>.22) {
    out+=group('translate('+(brig?-5:-20)+' -48) rotate(-6)',path('M-12 0 l11 -1 2 9 -12 1z','#bb9265',ink,.55)+
      repeat(4,i=>line('M'+(-10+i*2.6)+' -2 l1 3 M'+(-9+i*2.6)+' 8 l1 3','#6e674e',.6)));
    out+=path('M-56 16 l14 3 -8 1 11 3 -15 -3z','#dab781');
  }
  if(wear>.56) out+=path('M15 -45 l3 5 -1 5 -5 -7 1 -4z M-28 -74 l4 4 -3 4 -3 -5z','#71978a')+
    line('M-66 5 l6 11 -3 3 7 8',ink,2);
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
    repeat(70,i=>{const x=noise(i,5)*915,y=18+noise(i,4)*191;return line('M'+x+' '+y+' q'+(4+noise(i)*11)+' -1 '+(11+noise(i,9)*28)+' -1',storm?'#aebaa3':'#ebbf87',.8);})+
    repeat(11,i=>bird(230+noise(i,2)*430,36+noise(i,3)*100,.28+noise(i,9)*.48));
}
function bluffs() {
  return path('M0 201 l38 -15 44 2 25 -12 44 -7 19 -9 29 4 33 16 39 2 18 9 29 2 45 16 47 -2 48 8 41 -7 63 8 40 -17 45 -3 28 -12 50 3 42 -15 51 -6 52 -20 51 5 v84 H0Z','#96a49a')+
    path('M101 185 l67 -24 19 4 -9 3 7 1 -27 4 -28 10z M191 164 l42 17 28 2 33 13 -30 -4 -9 3 -43 -17z M695 193 l64 -19 48 -7 -34 9 -11 7 -30 3z','#81998e')+
    repeat(27,i=>line('M'+(117+i*5)+' '+(179+Math.abs(13-i)*1.1)+' l-14 5','#a8b0a0',.9))+
    path('M0 210 l62 -11 47 3 52 -10 55 2 24 8 71 1 78 14 70 1 52 9 76 -12 64 -1 52 -9 21 -9 54 -5 59 -18 88 -7 v74 H0Z','#748d86')+
    path('M0 222 q85 -14 138 -4 t102 0 q98 -3 184 8 t137 -3 q93 -1 151 -9 l58 -6 130 -13 v51 H0Z','#587d78');
}
function water() {
  let out=path('M0 230 Q192 225 428 231 T900 227 V480 H0Z','url(#seawash)');
  for(let i=0;i<365;i++) {
    const d=noise(i,12)**1.6,y=231+251*d,x=noise(i,8)*970-45,w=(4+noise(i,6)*30)*(.5+d*2.4);
    out+=path('M'+x+' '+y+' q'+w*.29+' '+(-1-d*4)+' '+w*.53+' -1 t'+w*.62+' -1 q'+(-w*.31)+' '+(2+d*3)+' '+(-w*.6)+' 2z',i%6===0?'#e0cf9a':i%3===0?'#87b7a3':i%3===1?'#53948c':'#336f72');
  }
  for(let i=0;i<76;i++) {
    const d=noise(i,18),x=noise(i,21)*965-40,y=245+d*d*232,w=(.3+d)*(.6+noise(i,22));
    out+=group('translate('+x+' '+y+') scale('+w+')',path('M-18 1 Q-9 2 -4 -1 Q2 -6 8 -5 l-3 2 Q15 -1 22 -4 Q16 1 8 0 l-7 2 4 -3 Q-5 4 -18 1Z',i%3?'#84b09e':'#c8c8a3')+
      line('M-11 5 q10 -1 17 -4 m6 1 9 -3','#356f70',1.1));
  }
  out+=repeat(18,i=>{const y=235+i*2.2,x=443+noise(i)*63;return line('M'+x+' '+y+' q16 -2 31 0 m7 0 12 -1','#c0bf98',.9);});
  return out;
}
function pines(x,y,n,scale) {
  return repeat(n,i=>{const h=10+noise(i,3)*27;return group('translate('+(x+i*scale*6)+' '+(y+noise(i)*9)+') scale('+scale+')',path('M0 1 v-'+h+' l-3 9 2 -1 -5 8 3 -1 -6 8 5 -1 -6 6 h18 l-6 -6 3 1 -5 -8 3 1 -5 -8 2 1z',deep));});
}
function house(x,y,k,color='#c89864') {
  return group('translate('+x+' '+y+') scale('+k+')',path('M0 -32 L39 -30 56 -40 56 0 34 8 0 2Z',color,ink,1.3)+
    path('M0 -32 l16 -20 24 20 -4 7z',ochre,ink,1.4)+path('M16 -52 l32 -3 18 20 -26 5z','#794c3b',ink,1.2)+
    path('M39 -30 l17 -10 v40 l-22 8z','#84674c')+repeat(7,i=>line('M1 '+(-23+i*4)+' l32 4','#93754f',.7))+
    path('M6 -14 l9 1 v10 l-9 -1z M24 -16 l6 1 v19 l-6 -1z',ink)+line('M10 -13 v9 m-4 -5 8 1',ivory,.7)+
    path('M49 -16 l6 -3 v8 l-6 3z',ink)+repeat(6,i=>line('M'+(23+i*4.6)+' '+(-49-i*.38)+' l12 14','#bd8860',.9))+
    line('M2 -29 l32 2 m-29 3 v23 m27 -22 v24',ink,1.2)+path('M26 -49 l-1 -9 5 -1 2 12z','#8a6751',ink,.8));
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
  out+=line('M683 213 Q720 231 756 210 M797 200 Q821 212 841 189','#555747',1)+
    repeat(7,i=>path('M'+(704+i*6)+' '+(218+Math.sin(i*.9)*3)+' l4 0 -1 5 -3 -1z',i%3===0?'#b77352':'#dbbf87'));
  if(tier>=2) {
    out+=house(610,241,.71)+pines(841,145,9,.8)+group('translate(827 161)',path('M-6 9 l1 -44 h8 l2 45z','#a07358',ink,1.2)+
      repeat(8,i=>circle(i*3,-37-i*2.6,2.8+i*.55,'#bdad88')));
    out+=group('translate(647 235) rotate(-5)',path('M-33 0 q35 15 73 -2 l-11 12 -40 4 -19 -6z','#ae8053',ink,1.2)+
      repeat(10,i=>line('M'+(-27+i*6.7)+' 7 q-4 -8 -3 -'+(8+Math.sin(i*.3)*9),deep,2.8))+line('M-37 12l84 -3 m-78 9 83 -7','#d0aa71',2));
  }
  if(tier>=3) out+=beacon(631,222,.48)+house(714,220,.56)+group('translate(857 146)',path('M-27 7v-18h4v-5h5v5h4v-5h5v5h5v-5h5v5h5v-5h5v23z','#7b826c',ink,1.3)+
    line('M-25 -2h5 m4 -3h7 m4 6h5 m3 -4h4','#c1b188',1.4));
  out+=path('M620 263 L900 244 900 260 622 277z','#876747',ink,2)+repeat(15,i=>line('M'+(624+i*20)+' '+(267-i*1.35)+' v'+(10+i%3*3),ink,3))+
    repeat(10,i=>line('M'+(633+i*25)+' '+(275-i*1.6)+' l20 -10 m-20 1 16 5',deep,1.3));
  out+=line('M823 246 l1 -96 7 2 -2 95 M828 155 l-86 30 3 4 83 -20 M826 168 l-50 11 44 29',ink,3)+line('M746 186 v32 q0 8 5 2',ink,1.5);
  return out;
}
function barrel(x,y,k) {
  return group('translate('+x+' '+y+') rotate(-5) scale('+k+')',path('M-10 -20 q12 -5 21 0 q6 13 0 30 q-10 5 -21 0 q-6 -16 0 -30z','#a77c4c',ink,1.6)+
    path('M-10 -20 q9 -5 21 0 q-9 6 -21 0z','#caa16c',ink,1)+
    repeat(4,i=>line('M'+(-8+i*5)+' -16 q-2 12 0 24','#6c573e',.85))+line('M-12 -12 q12 5 25 -1 m-1 16 q-12 5 -24 -1',deep,3));
}
function mooringRope(x,y,k) {
  return group('translate('+x+' '+y+') rotate(-12) scale('+k+')',repeat(6,i=>'<ellipse cx="'+(i*.7)+'" cy="'+(-i*.5)+'" rx="'+(27-i*3.5)+'" ry="'+(9-i*.9)+'" fill="none" stroke="'+(i%2?ink:'#d1aa70')+'" stroke-width="2"/>')+line('M18 -3 q37 5 24 15 t22 13',ink,2));
}
function wreckRibs(x,y,k) {
  return group('translate('+x+' '+y+') scale('+k+')',path('M-30 -4 q25 16 66 -3 l-10 10 -36 4 -22 -5z','#665a44',ink,1.6)+repeat(7,i=>line('M'+(-25+i*9)+' 1 q-5 -6 -3 -'+(8+noise(i)*8),deep,2.6)));
}
function bollard(x,y,k) {
  return group('translate('+x+' '+y+') scale('+k+')',path('M-5 -21 q5 -5 11 0 l-1 29 -9 0z',deep,ink,1.4)+line('M-4 -17 q4 3 9 0 m-9 3 q4 3 9 0',ochre,1.2));
}
function dockyardPlate(s) {
  const b=s.ships[0];let out=sky()+bluffs()+water()+quay(s.yard);
  out+=group('translate(141 234) scale(.34)',vessel('Brig',true));
  out+=wreckRibs(593,259,.55)+barrel(719,254,.45)+barrel(733,253,.44)+deckHand(693,254,red);
  out+=group('translate(365 238) scale(.18)',vessel('Cutter'))+line('M351 245 q16 2 34 -1','#a7b49c',1);
  if(s.ships.length>1) out+=group('translate(570 272) scale(.64)',vessel(s.ships[1].type));
  if(b) {
    out+=path('M170 383 q100 20 238 2 l-95 15 -106 -4 -55 -8z','#2b6264');
    out+=group('translate(322 341) rotate(-3) scale(1.5)',vessel(b.type,false,true,1-b.hp/b.max));
    out+=repeat(24,i=>line('M'+(160+noise(i,1)*295)+' '+(377+noise(i,2)*18)+' q14 3 31 -1',i%3?'#85ad97':'#dec792',1.6));
  }
  out+=path('M558 480 L900 331 900 480Z','#966a45',ink,4);
  out+=repeat(19,i=>line('M'+(565+i*21)+' 486 L'+(840+i*8)+' '+(355+i*2),i%3?ink:ochre,1.5));
  out+=path('M536 479 l364 -160 v11 l-350 150z','#ce9b60',ink,2.5);
  out+=bollard(656,425,1.15)+bollard(807,360,.94)+line('M655 405 Q730 420 806 343',ink,3);
  out+=mooringRope(717,448,.95)+barrel(795,425,1.06)+barrel(825,419,.89);
  out+=group('translate(851 408) rotate(-10)',path('M-28 -24 l35 -6 33 14 -37 8z','#c7985e',ink,2)+path('M-28 -24 l31 16 v46 l-31 -15z','#9d744c',ink,2)+path('M3 -8 l37 -8 v42 l-37 12z','#72563e',ink,2)+line('M7 -3 l27 23 M34 -10 l-27 39 M-23 -18 l22 43',ink,3));
  out+=group('translate(885 467) rotate(-9)',repeat(9,i=>line('M'+(-i*4)+' -2 q15 -9 22 -39','#bba478',1.5))+repeat(6,i=>line('M'+(-i*4)+' '+(-i*4)+' l30 -7','#c4ad80',1.3)));
  return plate('Lantern dockyard at sunset'+(b?' with '+s.ships.slice(0,2).map(ship=>ship.name).join(' and ')+' at anchor':''),out);
}
function signalCoast(battle) {
  let out='';
  if(battle.name==='Gull Narrows' || battle.defense) {
    out+=path('M0 186 l35 -24 28 10 22 26 30 -1 13 17 29 3 14 12 H0z','#617c70')+
      path('M0 213 l34 -30 22 -4 -8 13 23 9 -8 5 19 8 45 6 27 7 H0z','#476b65')+
      path('M695 228 l12 -7 11 0 8 -9 6 5 25 -2 11 9 31 3z','#526c61')+beacon(734,218,.4);
  }
  if(battle.name==='Cinder Sound') {
    out+=path('M438 220 l22 -8 26 -4 22 -18 17 -4 35 -34 10 -5 10 5 35 33 16 4 33 21 30 8z','#748578')+
      path('M536 188 l28 -33 8 -5 -1 9 10 9 -8 -3 9 16 -13 -11 -11 17 0 -10z','#aeb49a')+
      repeat(12,i=>circle(568+i*3.7,145-i*1.9,i*.45+3,'#a9ad96'));
  }
  if(battle.name==='The Iron Gate') {
    out+=group('translate(690 220) scale(.8)',path('M-70 8 l20 -11 20 2 30 -11 30 3 25 9 27 5z','#51685d')+
      path('M-43 0 v-29 h5 v5 h4 v-6 h5 v6 h4 v-6 h5 v15 h34 v-16 h5 v6 h4 v-6 h5 v6 h4 v-5 h5 v30z','#49625c')+
      line('M-36 -16 h3 m7 0 h3 m45 -1 h4 m-16 5 h4','#d3bf91',2)+line('M28 -26 v-17','#465652',1.7)+path('M28 -43 l-16 2 6 3 10 -1z',red));
  }
  return out;
}
function engagementVessel(type,hostile,flagship,wear) {
  const canvas=hostile?'#c87956':ivory, flag=hostile?'#643834':red;
  const shade=hostile?'#994f40':'#c49b69';
  const cutter=type==='Cutter', frigate=type==='Frigate';
  const bow=cutter?77:frigate?112:94, stern=cutter?-72:frigate?-115:-91;
  const depth=cutter?18:frigate?34:26;
  let rig='';
  if(cutter) {
    // Raked gaff, long boom and two flying jibs leave daylight between the sails.
    rig+=line('M-64 -6 L-14 -120 L91 -20 M-7 -7 L-14 -120',ink,2);
    rig+=path('M-15 -82 L-57 -109 Q-50 -63 -67 -24 L-10 -13 Z',canvas,ink,1.8);
    rig+=path('M-57 -109 Q-42 -62 -55 -27 L-67 -24 Q-50 -65 -57 -109Z',shade);
    rig+=line('M-59 -111 L-14 -83 M-72 -23 L-9 -12',ink,2.7);
    rig+=path('M-11 -111 L40 -27 Q16 -34 -5 -22 Z M7 -100 L85 -23 Q65 -29 51 -24 Z',canvas,ink,1.4);
    rig+=line('M-46 -96 Q-40 -57 -49 -31 M-32 -86 Q-28 -52 -33 -25',shade,1.3);
    rig+=path('M-14 -120 q-15 -8 -32 -1 l10 2 -5 5 27 -3z',flag);
  } else {
    const spars=frigate?[[-77,94,22],[-20,145,34],[48,121,28]]:[[-37,130,32],[32,106,27]];
    for(const [x,height,width] of spars) {
      rig+=line(`M${x-34} -3 L${x} ${-height} L${x+46} -5`,ink,1.25);
      rig+=mast(x,-4,height,width,canvas,flag,hostile);
      // The shrouds fan out to the channels; each successive rung widens.
      rig+=group(`translate(${x-2} -4)`,line('M-22 0 L0 -49 L-4 0 M-14 0 L0 -49',ink,1.35)+
        repeat(6,i=>line(`M${-3.15*(i+1)} ${-49+7*(i+1)} l${2.55*(i+1)} 0`,ink,1)));
    }
    const fore=frigate?48:32;
    rig+=line(`M${fore} ${frigate?-131:-116} L${bow+24} -25`,ink,1.6);
    rig+=path(`M${fore+4} ${frigate?-117:-101} L${bow+14} -28 Q${bow-8} -32 ${fore+12} -13 Z`,canvas,ink,1.3);
  }
  const hull=path(`M${stern} -18 Q-18 2 ${bow} -12 Q${bow-9} 10 ${bow-27} ${depth-5} Q4 ${depth+10} ${stern+22} ${depth-2} Q${stern+7} 13 ${stern} -18Z`,deep,ink,2.2);
  let fittings=line(`M${stern+2} -14 Q0 5 ${bow-2} -10`,ochre,2.6)+
    line(`M${bow-20} -6 l45 -21`,ink,3);
  if(frigate) {
    fittings+=path('M-114 -17 l-2 -17 35 5 7 20z','#75503b',ink,2)+
      repeat(5,i=>path(`M${-111+i*6} ${-29+i*.8} l4 .5 1 6 -4 -.5z`,ivory));
  }
  const ports=cutter?3:frigate?13:8;
  for(let i=0;i<ports;i++) {
    const t=i/(ports-1),x=stern+16+t*(bow-stern-39),y=-6+8*Math.sin(t*Math.PI);
    fittings+=group(`translate(${x} ${y})`,path('M-4 0h8v6h-8z',ink,ochre,1)+line('M-1 3h5',ivory,1.3));
  }
  fittings+=line(`M${stern+19} ${depth-6} Q0 ${depth+6} ${bow-25} ${depth-11}`,'#ac8056',1.7);
  const colors=hostile
    ?path('M0 -41q-12 -5 -31 0l7 7 -8 8q17 -5 32 0z','#9c422e',ink,1)+path('M-20 -37l5 3 -5 5 -5 -3z',ivory)
    :path('M0 -41q-14 4 -30 -1v17q15 4 30 0z','#245956',ink,1)+path('M-20 -28l2 -8 3 -3 3 3 1 8z',ivory);
  fittings+=group(`translate(${stern+6} ${frigate?-32:-16}) scale(${flagship?1:.8})`,line('M0 0v-43',ink,2.3)+colors);
  if(wear>.22) fittings+=line('M-38 9 l8 3 -4 1 7 3','#c29870',1.8);
  return rig+hull+fittings;
}
function battlePlate(battle,event) {
  let out=sky(true)+bluffs()+signalCoast(battle)+water();
  if(battle.wind===2) {
    out+=path('M0 12q44 12 86 4 29 1 53 12 36 10 76 6 26 1 46 8 -42 6 -85 3 -29 3 -61 -5 -31 -7 -53 -1 -33 5 -62 -1z','#839c94')+
      path('M505 52q45 0 77 -13 33 -15 67 -12 43 7 62 -7 24 -10 52 -9l-16 7q-18 2 -34 14 -19 11 -47 7 -30 -6 -59 4 -44 16 -102 9z','#93a69a')+
      repeat(22,i=>line('M'+(i*13)+' '+(34+Math.sin(i*.47)*5)+' l18 1','#c5c6aa',.8));
    out+=repeat(69,i=>line('M'+noise(i,15)*900+' '+noise(i,11)*430+' l-3 6','#9fae9d',.9));
  }
  const poses=new Map(),frame=event?.units||battle.initial;
  const allies=battle.initial.filter(b=>b.id>0),foes=battle.initial.filter(b=>b.id<0);
  function drawGroup(side,enemy) {
    for(let i=side.length-1;i>=0;i--) {
      const b=side[i],unit=frame.find(x=>x.id===b.id);
      const sinking=!unit.hp,leaving=unit.away;
      const recent=event?.to===b.id && ['hit','sink'].includes(event.kind);
      const flee=event?.from===b.id && event.kind==='retreat';
      const close=event && ['board','duel'].includes(event.kind) && (event.from===b.id || event.to===b.id);
      const x=close?(enemy?544:353):enemy?673-i*81:236+i*86;
      const layer=i===0?0:1-Math.pow(.54,i);
      const y=close?(enemy?308:352):enemy?322-79*layer:372-123*layer;
      const scale=(enemy?1.48:1.7)/(1+i*.69);
      poses.set(b.id,{x,y,scale});
      if((sinking && !recent) || (leaving && !flee && !(event?.kind==='surrender' && event.to===b.id))) {out+=line('M'+(x-25)+' '+(y+10)+' q20 -7 52 0','#d3c8a5',2);continue;}
      out+=path('M'+(x-102*scale)+' '+(y+23*scale)+' q68 18 '+(176*scale)+' -1 q-64 20 '+(-176*scale)+' 1z','#346c6b');
      const hurt=unit.hp/b.max;
      const damage=hurt<.76?group('translate(-46 -4)',path('M-11 1 l8 -9 -2 6 7 -3 3 8z','#774234')+
        (hurt<.48?repeat(8,j=>circle(-5-j*3,-j*4,4+j*.7,j%2?'#6b7367':'#8c8c76')):'')):'';
      const sprite=group('scale('+(enemy?-scale:scale)+' '+scale+')',engagementVessel(b.type,enemy,i===0,1-hurt)+damage);
      const motion=event?.kind==='sink' && recent?'sink':flee?'retreat':close?'board':event?.from===b.id && ['hit','miss'].includes(event.kind)?'fire':event?.to===b.id && event.kind==='hit'?'struck':'sail';
      let ship='<g class="moving-hull" data-x="'+x+'" data-y="'+y+'" data-facing="'+(enemy?-1:1)+'" data-motion="'+motion+'" transform="translate('+x+' '+y+')">'+sprite+'</g>';
      if(motion==='sink') {
        const clip='surface'+(enemy?'e':'a')+i;
        ship='<defs><clipPath id="'+clip+'"><rect x="0" y="0" width="900" height="'+(y+24*scale)+'"/></clipPath></defs><g clip-path="url(#'+clip+')">'+ship+'</g>';
      }
      out+=ship;
    }
  }
  drawGroup(foes,true);drawGroup(allies,false);
  if(event && ['duel','board'].includes(event.kind)) {
    const left=poses.get(Math.max(event.from,event.to)),right=poses.get(Math.min(event.from,event.to));
    const ax=left.x+36*left.scale,bx=right.x-36*right.scale,mid=(ax+bx)/2;
    out+='<g class="grapples">'+repeat(3,i=>line(`M${ax+i*7} ${left.y} Q${mid+i*9} ${left.y+8} ${bx+i*7} ${right.y}`,ink,2))+
      group(`translate(${mid} ${right.y-38})`,circle(0,0,15,deep)+path('M-10 -9l4 1 13 14 -2 3z M11 -10l-1 5 -16 14 -2 -3z',ivory)+line('M-10 4l7 6 m6 0 7 -7',ochre,2))+'</g>';
  }
  if(event?.kind==='surrender') {
    const pos=poses.get(event.to);
    if(pos) out+=group('translate('+pos.x+' '+(pos.y-98)+')',line('M0 6v-30',ink,2)+path('M0 -23q10 -5 23 1l-5 5 5 5q-10 -4 -23 -1z','#f8e9c8',ink,1));
  }
  if(event && ['hit','miss'].includes(event.kind) && poses.has(event.from) && poses.has(event.to)) {
    const a=poses.get(event.from),b=poses.get(event.to),dir=Math.sign(b.x-a.x),miss=event.kind==='miss';
    const x=a.x+dir*51*a.scale,y=a.y+5*a.scale,tx=b.x-dir*(miss?77:25)*b.scale,ty=b.y+(miss?43:5)*b.scale;
    const cx=(x+tx)/2,cy=Math.min(y,ty)-Math.min(68,Math.abs(tx-x)*.20);
    const arc='M'+x+' '+y+' Q'+cx+' '+cy+' '+tx+' '+ty;
    out+='<g class="shot-trail" stroke-dasharray="1 1"><path d="'+arc+'" fill="none" stroke="#343c3d" stroke-width="4.5" pathLength="1"/><path d="'+arc+'" fill="none" stroke="#ffd28b" stroke-width="2.4" pathLength="1"/></g>';
    out+='<g class="cannonball" data-trajectory="'+[x,y,cx,cy,tx,ty].join(',')+'">'+circle(0,0,5.2,'#ecd29a')+circle(0,0,3.8,ink)+'</g>';
    const plume=(hot)=>repeat(16,i=>circle((noise(i,3)-.5)*32+i*.8,(noise(i,8)-.5)*15-i,2+noise(i,2)*7,hot?['#e9c28c','#f5ddac','#b4a991'][i%3]:['#e5d7b5','#9eaa99','#c3c7af'][i%3]));
    out+=group(`translate(${x} ${y}) scale(${dir} 1)`,'<g class="gun-smoke">'+plume(true)+'</g>'+
      '<g class="muzzle-flash">'+path('M-3 1l13 -8 -1 5 23 -6 -12 9 22 1 -24 4 6 6 -17 -6z','#efa544',ink,1.2)+
      path('M0 1l21 -5 -10 5 15 1 -18 2z','#fff3c6')+'</g>');
    const impactArt=miss
      ?line('M-31 4q12 -6 23 -2m15 1q12 -4 24 0 M-20 8q20 5 38 -1','#dbe4cd',2.4)+
        path('M-16 1q2 -8 -9 -17 12 2 18 11 -1 -23 -8 -34 16 12 17 31 6 -13 16 -22 -5 14 -8 24 9 -6 16 -5 -11 7 -14 13z','#d5e6d5','#507e79',1.4)+
        repeat(6,i=>circle(noise(i,4)*40-20,-14-noise(i,5)*26,1.5+noise(i),ivory))
      :plume(false)+path('M-4 7 l-18 -17 16 6 -5 -25 13 19 9 -19 -2 23 17 -9 -11 17z','#efaa55',ink,1.3)+
        repeat(8,i=>line('M'+(noise(i)*33-15)+' '+(-6-noise(i,2)*18)+' l'+(noise(i,4)*18-9)+' -9','#3d4943',1.8));
    out+=group('translate('+tx+' '+ty+')','<g class="shot-impact">'+impactArt+'</g>');
    if(event.kind==='hit') out+=group('translate('+(tx+36)+' '+(ty-37)+')','<g class="damage-mark">'+path('M-26 -13h53v19h-53z','#6f382c',ivory,1)+
      '<text x="0" y="0" fill="#fff0c8" text-anchor="middle" font-family="Georgia" font-size="13" font-weight="bold">−'+event.damage+'</text></g>');
  }
  const range='<g transform="translate(744 383)"><rect x="0" y="0" width="132" height="64" rx="2" fill="#e9dcaf" stroke="#253f41" stroke-width="1.5"/>'+
    path('M2 22 q16 -3 18 -13 l9 -5 -27 0z M111 60 l6 -9 13 -3 v12z','#a8ae8b')+
    line('M6 29h119 m-119 15h119 M34 18v40 m28 -40v40 m28 -40v40','#c2b588',.7)+
    '<text x="8" y="13" font-family="Georgia" font-size="9.5" fill="#284847" letter-spacing="1">FLEET POSITIONS</text>'+
    [...poses].map(([id,p])=>{const unit=frame.find(u=>u.id===id),mx=8+p.x*.127,my=19+(p.y-120)*.14;
      return !unit.hp || unit.away?line('M'+(mx-2)+' '+(my-2)+' l4 4 m-4 0 4 -4','#8d7056',1.2):
        group('translate('+mx+' '+my+') rotate('+(id>0?72:-75)+')',path('M0 -5 l3 5 -1 4h-4l-1 -4z',id>0?deep:red));}).join('')+'</g>';
  return plate(battle.name+' · '+allies.map(b=>b.name).join(', ')+' engaging '+foes.map(b=>b.name).join(', '),out+range,'0 29 900 427','meet');
}
function animateEngagement(svg,t) {
  if(!svg) return;
  for(const hull of svg.querySelectorAll('.moving-hull')) {
    const {motion,facing}=hull.dataset,dir=Number(facing);
    let x=Number(hull.dataset.x)+dir*Math.sin(t*Math.PI)*2.6,y=Number(hull.dataset.y)+Math.sin(t*6.28)*1.4;
    let angle=dir*Math.sin(t*6.28)*.8;
    if(motion==='fire') x-=dir*8*Math.sin(Math.min(1,t*3)*Math.PI);
    if(motion==='struck') angle+=dir*4*Math.sin(Math.min(1,Math.max(0,t-.53)*3)*Math.PI);
    if(motion==='retreat') {x-=dir*t*160;y-=t*15;angle+=dir*t*4;}
    if(motion==='sink') {y+=t*t*230;angle+=dir*t*37;}
    if(motion==='board') {x-=dir*80*Math.max(0,1-t*2.5);angle+=dir*Math.sin(t*9)*1.5;}
    hull.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
  }
  const hooks=svg.querySelector('.grapples');if(hooks) hooks.setAttribute('opacity',String(Math.min(1,t*2)));
  const ball=svg.querySelector('.cannonball');if(!ball) return;
  const [x,y,cx,cy,tx,ty]=ball.dataset.trajectory.split(',').map(Number);
  const p=Math.min(1,t/.71),q=1-p;
  ball.setAttribute('transform','translate('+(q*q*x+2*q*p*cx+p*p*tx)+' '+(q*q*y+2*q*p*cy+p*p*ty)+')');
  svg.querySelector('.shot-trail').setAttribute('stroke-dashoffset',String(1-p));
  const smoke=svg.querySelector('.gun-smoke'),impact=svg.querySelector('.shot-impact');
  svg.querySelector('.muzzle-flash').setAttribute('opacity',String(Math.max(0,1-t*3.6)));
  smoke.setAttribute('transform','translate('+(t*22)+' '+(-t*20)+') scale('+(.45+Math.min(1,t*3))+')');
  smoke.setAttribute('opacity',String(1-t*.45));
  const hit=Math.max(0,(t-.67)/.33);
  impact.setAttribute('transform','scale('+Math.min(1,hit*4)+')');
  impact.setAttribute('opacity',String(1-hit*.19));
  const mark=svg.querySelector('.damage-mark');
  if(mark) mark.setAttribute('opacity',String(Math.min(1,hit*6)));
}

function deckSection(ship,stations) {
  const timber='#9d6949',beam='#604b38',brass='#e1b36a';
  const label=(x,y,word)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#ead6a7" font-family="Georgia" font-size="13">'+word+'</text>';
  const ribs=repeat(13,i=>line('M'+(124+i*30)+' 81 q1 20 10 '+(34+6*Math.sin(i*Math.PI/12)),beam,2));
  const wheel=group('translate(95 53)',line('M0 1v18',ink,3)+circle(0,0,11,ink)+circle(0,0,8,brass)+
    repeat(8,i=>group('rotate('+i*45+')',line('M0 0v-14',ink,2)))+circle(0,0,3,brass));
  const gun=group('translate(311 56)',path('M-21 5l6 -10 14 -1 20 3 5 6 -3 3z',timber,ink,2)+
    path('M-12 -7q-6 -2 -2 -7l35 -1 7 -2 2 7 -7 1z',deep,ink,1.8)+circle(-12,8,5,ink)+circle(17,8,5,ink));
  const powder=repeat(ship.ammo,i=>group('translate('+(381+(i%7)*14)+' '+(106-16*Math.floor(i/7))+')',
    path('M-5 -8q5 -2 10 0 3 8 0 14 -5 2 -10 0 -3 -7 0 -14z',timber,ink,1.2)+line('M-5 -5h10m-11 8h12',ink,1.4)));
  const stationX={Skipper:141,Helm:74,Guns:278,Marines:387,Lookout:223};
  const crew=stations.map(({role},i)=>group('translate('+((stationX[role]||180)+i*4)+' '+(role==='Lookout'?23:63)+') scale(1.8)',deckHand(0,0,ink))).join('');
  const section=path('M0 0h600v150H0z','#244548')+
    repeat(5,i=>line('M18 '+(91+i*8)+'q34 -4 71 0m430 0q36 -4 62 -1','#61827c',1))+
    path('M40 50l40 8 15 10q153 15 369 0l80 -12 34 -16 -22 42q-24 38 -78 44 -159 18 -345 1 -63 -6 -79 -33z',timber,ink,3)+
    path('M67 75q220 16 479 -7 -21 43 -74 50 -167 16 -336 1 -44 -5 -69 -44z','#d3aa72',beam,2)+ribs+
    line('M127 81l9 35 M258 83v39 M361 81l-3 41 M500 76l-9 36',beam,5)+
    line('M49 58q98 42 498 5l36 -19',brass,3)+
    path('M211 2h6l4 68h-10z',timber,ink,2)+line('M147 69l66 -62 54 65 M208 25h26',brass,1.6)+
    path('M203 25h32l-5 7h-22z',timber,ink,1.4)+wheel+gun+powder+crew+
    label(96,23,'Helm')+label(308,24,'Gun deck')+label(427,51,'Magazine')+
    line('M96 27v8 M308 28v8 M427 54v25',brass,1);
  return plate(ship.type+' deck section · '+ship.crew+' hands · '+ship.ammo+' powder',section,'0 0 600 150');
}
const waypoints=[[171,213],[412,118],[684,315],[682,100]];
function chartPlate(s,watch=[]) {
  const paper='#ead8ae',seaInk='#456865',coast='#b2ad82';
  let out=path('M0 0h900v480H0z',paper);
  out+=repeat(18,i=>line('M'+(i*55)+' 0v480','#d5c69e',.8))+repeat(10,i=>line('M0 '+(i*55)+'h900','#d5c69e',.8));
  out+=repeat(44,i=>line('M'+(i*21)+' 0v'+(i%5?4:9)+' M'+(i*21)+' 480v-'+(i%5?4:9),'#9e906e',1));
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
  out+=island(75,368,.51,'M-24 -1l12 -9 14 -2 4 5 15 2 3 7 -18 -2 -12 7z',3)+
    island(108,346,.32,'M-19 6l9 -13 11 2 14 6 -12 7z',2)+
    island(542,195,.46,'M-27 5l9 -16 13 3 6 -4 19 9 -7 6 -24 -2z',5);
  // The engraved soundings and whale mark the deep-water side of the channel.
  out+=group('translate(528 343) rotate(-7) scale(.65)',path('M-51 9 q14 -18 38 -17 25 0 42 13 17 7 25 -8 -1 15 -8 18 12 -3 14 -7 -4 16 -21 11 -8 -3 -16 -4 -28 8 -53 4 -17 -3 -21 -10z','#8f9e88',seaInk,1.3)+
    circle(-36,4,1.4,seaInk)+line('M-49 9 q13 6 28 1 M-18 2 q16 -7 31 1 M-20 7 q13 -7 28 -2 M-27 -9 q0 -14 -7 -13 m8 9 q3 -12 9 -9',seaInk,1.3));
  const [tx,ty]=waypoints[s.target];
  out+='<path d="M329 337 Q'+(tx-28)+' 282 '+tx+' '+ty+'" fill="none" stroke="#a34f37" stroke-width="3.5" stroke-dasharray="3 8" stroke-linecap="round"/>';
  const fleet=watch.map(u=>u.ship);
  for(let i=Math.min(2,fleet.length-1);i>=0;i--) {
    const t=.25+i*.15,cx=tx-28,cy=282;
    const x=(1-t)**2*329+2*(1-t)*t*cx+t*t*tx,y=(1-t)**2*337+2*(1-t)*t*cy+t*t*ty;
    out+=group('translate('+(x+i*16)+' '+(y-7)+') scale('+(i?.31:.49)+')',vessel(fleet[i].type,false,i===0));
  }
  if(s.rivals[s.target].intel) out+=group('translate('+(tx+37)+' '+(ty-17)+') scale(.24)',vessel(['Cutter','Brig','Brig','Frigate'][s.target],true));
  const label=(x,y,str,size=16,color=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" style="font:bold '+size+'px Georgia;fill:'+color+';paint-order:stroke;stroke:'+paper+';stroke-width:4px;stroke-linejoin:round">'+str+'</text>';
  out+=beacon(315,357,.35)+label(315,389,'Wickwater Yard',18);
  for(const [i,[x,y]] of waypoints.entries()) {
    const active=s.target===i;
    const color=active?'#963f30':seaInk;
    const flag=group('translate('+x+' '+y+')',line('M0 -2v-33',ink,2.2)+
      path('M1 -33q12 -4 24 1l-6 5 5 5q-12 -4 -23 0z',color,ink,1)+
      (s.rivals[i].seized?line('M5 -27l3 2 5 -5',ivory,1.8):''));
    const name=['Tallow Reach','Gull Narrows','Cinder Sound','The Iron Gate'][i];
    const m=(active?circle(x,y,19,paper)+circle(x,y,16,color):'')+
      circle(x,y,active?12:8,active?paper:color)+circle(x,y,3,active?color:paper)+flag+
      (active?group('translate('+x+' '+(y+30)+')',path('M-78 -13h156l-4 14 4 9h-156l4 -10z',deep)+
        '<text y="4" text-anchor="middle" fill="'+ivory+'" font-family="Georgia" font-size="18" font-weight="bold">'+name+'</text>'):label(x,y+31,name,18))+
      '<circle cx="'+x+'" cy="'+y+'" r="27" fill="transparent"/>';
    out+='<g data-water="'+i+'" class="map-point">'+m+'</g>';
  }
  out+=group('translate(773 391)',repeat(8,i=>group('rotate('+i*45+')',path('M0 -37 l6 34 -6 -5 -6 5Z',i%2?coast:seaInk,seaInk,1)+path('M0 -37 v29 l-6 5z',paper)))+circle(0,0,4,ink)+label(0,-43,'N',13));
  out+=label(548,441,'T H E   L A N T E R N   S E A',15,seaInk)+group('translate(43 422)',line('M0 0h80 M0 -4v8 m20 -7v6 m20 -7v8 m20 -7v6 m20 -7v8',seaInk,1.4)+
    '<text y="17" fill="'+seaInk+'" font-family="Georgia" font-size="10">0 &nbsp; · &nbsp; 20 leagues</text>');
  return plate('Pilot chart of the four waters'+(fleet.length?' · '+fleet.slice(0,3).map(b=>b.name).join(', ')+' on the selected passage':''),out);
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
  if(kind===0 || kind===3) out+=path('M25 40 q-5 3 -1 10 l-4 7 5 4 -3 6 8 -2 1 -12 -4 -2z',ink)+
    path('M26 80 l12 8 -4 6 9 10 -5 2 -15 -20z','#6a7968',ink,1)+circle(32,88,1.7,ochre)+circle(39,99,1.6,ochre);
  if(kind===1 || kind===4) out+=path('M57 81 l12 -9 9 8 -16 23 -6 -4z','#967454',ink,1)+
    line('M61 93 l12 -14 m-10 17 12 -14','#d2ab77',1.2)+circle(29,55,2.6,'none')+line('M24 49 q-3 9 3 9 q4 0 4 -5',ochre,1.5);
  if(kind===2 || kind===5) out+=path('M28 76 l13 6 -5 7 9 17 -22 -22z M64 75 l-7 7 4 7 -3 16 18 -23z','#607068',ink,1)+
    line('M26 79 l10 7 m31 -8 -6 7 M34 45 l-5 4 m34 -3 -4 2','#d2b78d',1);
  if(n===3 || n===6) out+=path('M22 32 q10 -14 32 -22 l17 4 -19 20z','#984d38',ink,1.7)+
    path('M26 30 q23 -12 45 -13l-3 8q-23 3 -41 14z','#dcc18c',ink,1.4)+
    line('M40 45l8 3 M57 52l-2 4','#805c48',1.2)+circle(27,55,3,ochre);
  if(n===7 || n===8) out+=path('M23 48q0 11 7 15l-1 8 5 -2q7 11 0 22l-8 -4 3 -10 -6 -4 3 -7 -7 -8z','#5c473b',ink,1.3)+
    line('M25 66l5 6m-4 2 6 5m-3 3 4 3',ochre,1.2);
  if(n===9 || n===11) out+=path('M17 32l17 -15 12 -12 8 4 11 12 16 3 -2 6q-28 -4 -59 9z',deep,ink,1.7)+
    line('M21 31l24 -22 6 1 16 14 10 2',ochre,2)+path('M23 79l13 1 1 7 -13 -1z M62 76l12 -1 4 6 -13 3z',ochre,ink,1);
  if(n>=6) out+=line('M62 39 l-7 12','#e6bf90',1.4);
  return plate('Engraved officer portrait',out,'0 0 100 108');
}
function keepsake(index) {
  const art=[
    line('M30 16 q-11 -18 -16 -2 q-2 8 6 8',ink,2.5)+path('M28 13q-2 11 -9 19 -6 12 3 15 11 3 15 -8 2 -10 -9 -26z','#cd914d',ink,1.8)+path('M27 23 l-6 14 3 5 4 -3z','#f3cd7b'),
    circle(28,28,15,'#bb935a')+circle(28,28,12,ivory)+path('M33 17l-3 13-9 8 4 -14z',red,ink,1)+line('M29 12v-3 q0 -5 -4 -2 q-3 3 1 5 M18 28h3m14 0h3',ink,1.6),
    path('M10 17l29 -7 5 29 -29 9z','#855a43',ink,1.6)+path('M14 17l22 -5 4 25 -22 6z','#e6c587',ink,1.2)+line('M19 24l15 -4m-14 9 13 -3m-12 8 8 -2',ink,1.2),
    path('M12 38 q14 -9 32 -30 -6 21 -26 34z','#bac4ab',ink,1.5)+path('M12 35q11 0 9 8l-3 2q1 -6 -8 -7z',ochre,ink,1.5)+line('M14 40l-6 7',ink,3),
    line('M17 45V9',ink,2.5)+path('M18 12q8 -5 17 0l11 -2-7 9 6 6q-8 4 -15 -1t-12 1z',red,ink,1.3)+path('M23 16l6 2 6 -4 -5 8z',ochre),
    circle(28,28,15,'#bd9059')+circle(28,28,11,ivory)+circle(25,24,4,'#f9ecd1')+repeat(8,i=>circle(28+14*Math.cos(i*.785),28+14*Math.sin(i*.785),2.3,ink)),
  ];
  return plate('Engraved keepsake',path('M0 0h56v56H0z','#e7d7ae')+art[index],'0 0 56 56');
}
globalThis.WickWoodcuts=Object.freeze({vessel,deckSection,dockyardPlate,battlePlate,animateEngagement,chartPlate,portrait,keepsake});
}
