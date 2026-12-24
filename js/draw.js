// Desenele: luna și roțile dharmei pentru cele trei teme.
export const TAU=Math.PI*2;
export const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
/* ---------- luna ---------- */
export function moon(f,r,lit,dim){const w=f<.5,g=w?f:1-f,rx=Math.abs(Math.cos(TAU*g))*r;
  return `<circle r="${r}" fill="${dim}"/><path transform="scale(${w?1:-1},1)" fill="${lit}" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${g<.25?0:1} 0 ${-r}Z"/>`}

/* ---------- roți ---------- */
export const pol=(a,r)=>[(Math.sin(a)*r).toFixed(1),(-Math.cos(a)*r).toFixed(1)];
export const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i*TAU/n,i)).join('');
export const sunWheel=()=>`<circle r="118" fill="#f6bd8b" opacity=".10"/><circle r="104" fill="#f6bd8b" opacity=".13"/>
 <g fill="none" stroke="#ffd9ae" stroke-width="2.5"><circle r="86"/><circle r="74"/><circle r="24"/>
 ${ring(8,a=>{const d=a*360/TAU;return `<g transform="rotate(${d})"><path d="M-3-24-2-48Q-9-56 0-64 9-56 2-48L3-24M0-64V-74"/><path d="M-6-86Q-8-95 0-103 8-95 6-86" fill="#ffd9ae"/></g>`})}</g>
 ${ring(32,a=>{const [x,y]=pol(a,80);return `<circle cx="${x}" cy="${y}" r="1.7" fill="#ffd9ae"/>`})}
 ${ring(8,a=>`<ellipse transform="rotate(${a*360/TAU+22.5})" cy="-12" rx="4.5" ry="9" fill="#ffd9ae"/>`)}<circle r="5" fill="#0f3142"/>`;
export function boldWheel(n,c,h){return `<circle r="112" fill="none" stroke="${c}" stroke-width="22"/>${ring(n,(a,i)=>{const k=n>12?.6:1;return `<g transform="rotate(${a*360/TAU})"><path d="M0-30V-102" stroke="${c}" stroke-width="${10*k}" ${h?'opacity=".32"':''}/>${h?`<path class="lit" d="M0-30V-102" stroke="${h}" stroke-width="${10*k}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1"/>`:''}<path fill="${c}" transform="translate(0,-120) scale(${k})" d="M-9 0C-18-10-6-16 0-30 6-16 18-10 9 0Z"/></g>`})}
 <circle r="34" fill="${c}"/><circle r="20" fill="none" stroke="var(--hub)" stroke-width="4"/>${ring(3,a=>`<path transform="rotate(${a*360/TAU})" d="M0 0C-9-5-7-15 3-16-1-10 5-6 0 0Z" fill="var(--hub)"/>`)}`}
export function brushRing(r,w,c){const o=[],p=[],N=150;for(let i=0;i<=N;i++){const u=i/N,a=.25+u*(TAU-.17),t=w*(.55+.6*Math.sin(u*2.6+.35))*Math.min(1,u*14+.3)*(1-.45*u*u)*Math.min(1,(1-u)*9+.12),e=Math.sin(i*.61)*.5+Math.sin(i*.23)*.9,q=r+Math.sin(u*TAU)*2;o.push(pol(a,q+t/2+e*.6));p.unshift(pol(a,q-t/2+Math.sin(i*.37)*.8+Math.sin(i*.83)*.3))}
 let s=`<path fill="${c}" d="M${o.concat(p).join('L')}Z"/>`;return s}
export const streaks=(r,c)=>[-4,-1.5,1,3.4].map((d,i)=>{const a=pol(4.1+i*.23,r+d),b=pol(6.4,r+d);return `<path d="M${a}A${r+d} ${r+d} 0 0 1 ${b}" fill="none" stroke="${c}" stroke-width="${.8+i%2*.5}"/>`}).join('');
export const inkWheel=()=>brushRing(94,19,'#141414')+streaks(94,'#fdfdfb')+ring(8,(a,i)=>{const w=4+rnd(i)*3,b=rnd(i+9)*6-3;return `<path transform="rotate(${a*360/TAU+rnd(i+3)*4-2})" fill="#141414" d="M${-w*.35}-27Q${b-w*.5}-52 ${-w*.75}-88L${w*.7}-${86+rnd(i+4)*4}Q${b+w*.45}-50 ${w*.45}-24Z"/>`})+`<path fill="#c8321f" d="M-17-15Q-3-20 15-17 20-2 17 15 1 19-16 17-20 1-17-15Z"/><path d="M-8 0H8M0-8V8M-6-6 6 6M6-6-6 6" stroke="#fdfdfb" stroke-width="1.8"/>`;
