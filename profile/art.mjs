import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
import { summarize } from './data.mjs';

const fontPath = fileURLToPath(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', import.meta.url));
const xml = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' })[c]);
const unxml = v => v.replace(/&(amp|lt|gt|quot|apos);/g, (_, k) => ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[k]);
const rect = (x,y,w,h,fill,rx=3,attrs='') => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" '+attrs+'/>';
const text = (x,y,value,size,fill,attrs='') => '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" '+attrs+'>'+xml(value)+'</text>';
const delay = n => 'style="--d:'+n.toFixed(3)+'s"';
const pop = (x,y,w,h,color,rx,n) => rect(x,y,w,h,color,rx,'class="pop" '+delay(n));
const group = (body, attrs='') => '<g '+attrs+'>'+body+'</g>';
const clamp = (n,a,b) => Math.max(a, Math.min(b,n));
const hash = s => createHash('sha256').update(s).digest('hex').slice(0,7);
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
function mix(a,b,t) {
  const aa=rgb(a), bb=rgb(b);
  return '#'+aa.map((v,i)=>Math.round(v+(bb[i]-v)*t).toString(16).padStart(2,'0')).join('');
}
function heading(p, name, command) {
  return rect(30,25,13,13,p.squares[3],2)+text(54,39,name,22,p.text)+text(54+name.length*14+20,38,command,16,p.secondary);
}
function shell(p, width, height, title, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+
    '<title>'+xml(title)+'</title><metadata>JetBrains Mono, Copyright 2020 The JetBrains Mono Project Authors. SIL Open Font License 1.1: https://scripts.sil.org/OFL</metadata><style>__FONT__'+
    'text{font-family:JetBrainsMono,monospace;font-weight:400}'+
    '.pop,.flip,.drop{transform-box:fill-box;transform-origin:center;animation:pop 12s linear infinite both;animation-delay:var(--d,0s)}'+
    '.flip{animation-name:flip}.drop{animation-name:drop}.pop.shine{animation:pop 12s linear infinite both,shine 12s linear infinite both;animation-delay:var(--d,0s),var(--d,0s)}'+
    '.reveal{animation:reveal 12s linear infinite both;animation-delay:var(--d,0s)}.branch{transform-box:fill-box;transform-origin:top;animation:branch 12s linear infinite both}'+
    '.best{animation:best 12s linear infinite both;animation-delay:var(--d,0s)}'+
    '@keyframes pop{0%{opacity:0;transform:scale(.55)} 2%,88%{opacity:1;transform:scale(1)} 94%,100%{opacity:0;transform:scale(.7)}}'+
    '@keyframes flip{0%{opacity:0;transform:scaleX(.1)} 3%,88%{opacity:1;transform:scaleX(1)} 94%,100%{opacity:0;transform:scaleX(.1)}}'+
    '@keyframes drop{0%{opacity:0;transform:translateY(-18px)} 3%,88%{opacity:1;transform:translateY(0)} 94%,100%{opacity:0;transform:translateY(9px)}}'+
    '@keyframes shine{0%,10%{filter:brightness(1)} 14%{filter:brightness(1.6)} 20%,100%{filter:brightness(1)}}'+
    '@keyframes reveal{0%{opacity:0} 2%,88%{opacity:1} 94%,100%{opacity:0}}'+
    '@keyframes branch{0%{transform:scaleY(0)} 8%,88%{transform:scaleY(1)} 94%,100%{transform:scaleY(0)}}'+
    '@keyframes best{0%{fill:var(--base)} 3%,88%{fill:var(--hi)} 94%,100%{fill:var(--base)}}'+
    '@media (prefers-reduced-motion:reduce){.pop,.flip,.drop,.shine,.best,.reveal,.branch{animation:none!important;opacity:1;transform:none;filter:none}.best{fill:var(--hi)}}'+
    '</style>'+rect(.5,.5,width-1,height-1,p.card,18,'stroke="'+p.border+'"')+body+'</svg>';
}
async function embedFont(svg) {
  const chars = [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map(m=>unxml(m[1])).join('');
  const font = await subsetFont(await fs.readFile(fontPath), chars || ' ', {targetFormat:'woff2', noHinting:true});
  return svg.replace('__FONT__','@font-face{font-family:JetBrainsMono;src:url(data:font/woff2;base64,'+font.toString('base64')+') format("woff2");font-weight:400;font-style:normal;}');
}

const glyphs = {
 A:'01110 10001 10001 11111 10001 10001 10001', B:'11110 10001 10001 11110 10001 10001 11110',
 C:'01111 10000 10000 10000 10000 10000 01111', D:'11110 10001 10001 10001 10001 10001 11110',
 E:'11111 10000 10000 11110 10000 10000 11111', F:'11111 10000 10000 11110 10000 10000 10000',
 G:'01111 10000 10000 10111 10001 10001 01111', H:'10001 10001 10001 11111 10001 10001 10001',
 I:'11111 00100 00100 00100 00100 00100 11111', J:'00111 00010 00010 00010 10010 10010 01100',
 K:'10001 10010 10100 11000 10100 10010 10001', L:'10000 10000 10000 10000 10000 10000 11111',
 M:'10001 11011 10101 10101 10001 10001 10001', N:'10001 11001 11001 10101 10011 10011 10001',
 O:'01110 10001 10001 10001 10001 10001 01110', P:'11110 10001 10001 11110 10000 10000 10000',
 Q:'01110 10001 10001 10001 10101 10010 01101', R:'11110 10001 10001 11110 10100 10010 10001',
 S:'01111 10000 10000 01110 00001 00001 11110', T:'11111 00100 00100 00100 00100 00100 00100',
 U:'10001 10001 10001 10001 10001 10001 01110', V:'10001 10001 10001 10001 10001 01010 00100',
 W:'10001 10001 10001 10101 10101 11011 10001', X:'10001 10001 01010 00100 01010 10001 10001',
 Y:'10001 10001 01010 00100 00100 00100 00100', Z:'11111 00001 00010 00100 01000 10000 11111',
 ' ':'00000 00000 00000 00000 00000 00000 00000'
};

async function portraitPixels(cfg, p, theme) {
  const source = fileURLToPath(new URL('./'+cfg.portrait, import.meta.url));
  const input = sharp(source);
  const meta = await input.metadata();
  const c=cfg.portraitCrop;
  const side=Math.min(Math.floor(Math.min(meta.width,meta.height)*c.size),meta.width,meta.height);
  const left=clamp(Math.floor(meta.width*c.left),0,meta.width-side);
  const top=clamp(Math.floor(meta.height*c.top),0,meta.height-side);
  const pixels=await input.extract({left,top,width:side,height:side}).resize(40,40).removeAlpha().raw().toBuffer();
  let out='';
  for(let y=0;y<40;y++) for(let x=0;x<40;x++) {
    const i=(y*40+x)*3, [r,g,b]=pixels.subarray(i,i+3);
    const neutral=Math.max(r,g,b)-Math.min(r,g,b);
    const background=(b>r*1.18 && b>75) || (neutral<38 && Math.min(r,g,b)>118);
    const px=32+x*9.25, py=25+y*9.25;
      if(background) {
        // Tint the original backdrop with a soft, square-grid halo.
        const distance=Math.hypot((x-19.5)/32,(y-17)/32);
        const t=clamp(distance,0,1), halo=1-t*t*(3-2*t);
        const photoShade=clamp((245-(r+g+b)/3)/140,0,1);
        const strength=clamp(cfg.portraitBackground?.strength ?? 0.7,0,1);
        const tone=Math.round(clamp(halo*strength+photoShade*.12,0,1)*8)/8;
        out+=rect(px.toFixed(2),py.toFixed(2),8.1,8.1,mix(p.squares[0],p.squares[1],tone),1.5);
      }
    else {
      const luminance=clamp((r*.2126+g*.7152+b*.0722-15)/190,0,1);
      const index=Math.round(luminance*6)/6;
      const shade=theme==='light' ? mix(p.squares[4],p.squares[1],index) : mix(p.squares[1],p.squares[4],index);
      out+=pop(px.toFixed(2),py.toFixed(2),8.1,8.1,shade,1.5,(x+y)*.014);
    }
  }
  return out;
}

async function header(cfg,p,theme,data) {
  let body=await portraitPixels(cfg,p,theme);
  const name=cfg.shortName.toUpperCase().slice(0,8);
  const glyphRows=[...name].map(c=>(glyphs[c]||glyphs[' ']).split(' '));
  const cols=name.length*6+1, cell=Math.min(22,780/cols), rows=10;
  const x0=460+(780-cols*cell)/2, y0=39;
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const hashValue=(x*31+y*17+x*y*7)%17;
    const base=hashValue<3 ? mix(p.squares[0],p.squares[1],.5) : p.squares[0];
    const px=(x0+x*cell).toFixed(2), py=(y0+y*cell).toFixed(2), size=(cell-2.6).toFixed(2);
    body+=rect(px,py,size,size,base,2);
    const letter=Math.floor((x-1)/6), col=(x-1)%6;
    if(y>=1 && y<=7 && letter>=0 && letter<glyphRows.length && col>=0 && col<5 && glyphRows[letter][y-1][col]==='1') {
      body+=rect(px,py,size,size,p.squares[3],2,'class="pop shine" '+delay(x*.025));
    }
  }
  const location=cfg.location+(Number.isFinite(data.followers)?' · '+data.followers+' followers':'');
  body+=text(462,326,cfg.role,24,p.text)+rect(462,349,11,11,p.squares[3],2)+text(485,361,location,18,p.secondary);
  return shell(p,1280,420,cfg.name+' contribution squares',body);
}

function about(cfg,p) {
  let body=heading(p,'about','git log --graph');
  const step=48, start=91;
  if(cfg.about.length>1) body+=rect(45,start,2,(cfg.about.length-1)*step,p.squares[3],1,'class="branch"');
  cfg.about.forEach((a,i)=>{
    const y=start+i*step;
    const line=pop(39,y-5,14,14,p.squares[3],3,0)+
      text(72,y+7,hash(a.message),17,p.secondary)+
      (i===0?text(154,y+7,'(HEAD -> main)',17,p.squares[3]):'')+
      text(i===0?306:154,y+7,a.message,17,p.text)+
      text(1245,y+7,a.date,16,p.secondary,'text-anchor="end"');
    body+=group(line,'class="reveal" '+delay(i*.18));
  });
  return shell(p,1280,start+cfg.about.length*step+15,'About, in commit messages',body);
}

const iconKeys={'Python':'siPython','C':'siC','JavaScript':'siJavascript','React':'siReact','Node.js':'siNodedotjs',
  'FastAPI':'siFastapi','Flask':'siFlask','PyTorch':'siPytorch','Scikit-learn':'siScikitlearn',
  'Git':'siGit','Jupyter':'siJupyter','Instagram':'siInstagram','GitHub':'siGithub'};
function icon(name,x,y,size,p) {
  const mark=icons[iconKeys[name]];
  if(mark) {
    let fill='#'+mark.hex;
    const [r,g,b]=rgb(fill), lum=(r*.2126+g*.7152+b*.0722)/255;
    if(lum<.22 || lum>.83) fill=p.text;
    return '<g transform="translate('+x+' '+y+') scale('+(size/24)+')"><path fill="'+fill+'" d="'+mark.path+'"/></g>';
  }
  const paths={
    LinkedIn:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 10v7m0-10v.2M11 17v-7m0 3c0-4 6-4 6 0v4"/>',
    Email:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
    SQL:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>'
  };
  return '<g transform="translate('+x+' '+y+') scale('+(size/24)+')" fill="none" stroke="'+p.text+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12h8"/>')+'</g>';
}
function stack(cfg,p) {
  let body=heading(p,'stack','ls ~/stack  |  wc -l  '+cfg.stack.length);
  cfg.stack.slice(0,16).forEach((name,i)=>{
    const x=30+(i%8)*154, y=66+Math.floor(i/8)*141;
    const tile=rect(x,y,142,128,mix(p.card,p.squares[1],.17),10,'stroke="'+p.border+'"')+
      icon(name,x+50,y+21,42,p)+text(x+71,y+101,name,16,p.text,'text-anchor="middle"');
    body+=group(tile,'class="flip" '+delay(i*.075));
  });
  return shell(p,1280,82+Math.ceil(Math.min(cfg.stack.length,16)/8)*141,'Technology stack',body);
}
function statsCard(data,p) {
  let body=heading(p,'stats','git --numstat');
  const items=[['Commits',data.commits],['PRs',data.pullRequests],['Issues',data.issues],['Stars',data.stars],['Repos',data.repos]];
  const max=Math.max(1,...items.map(a=>a[1]||0));
  items.forEach(([name,value],i)=>{
    const x=31+i*116, n=value>0?Math.max(1,Math.round(11*Math.log1p(value)/Math.log1p(max))):0;
    body+=text(x+51,322,name,15,p.secondary,'text-anchor="middle"');
    for(let j=0;j<n;j++) {
      const y=294-j*18;
      for(let k=0;k<4;k++) {
        body+=rect(x+17+k*16,y,13,13,p.squares[0],2)+
          rect(x+17+k*16,y,13,13,p.squares[1+Math.min(3,Math.floor(j/3))],2,'class="drop" '+delay(i*.09+j*.055+k*.012));
      }
    }
    body+=text(x+51,Math.max(77,282-(n-1)*18),value??'—',18,p.text,'text-anchor="middle"');
  });
  if(data.sampleFields.some(f=>['commits','pullRequests','issues','stars','repos'].includes(f)))
    body+=text(30,390,'Sample data · '+data.sampleFields.filter(f=>['commits','pullRequests','issues','stars','repos'].includes(f)).map(f=>f==='pullRequests'?'PRs':f).join(', '),13,p.secondary);
  else body+=text(30,390,'Past year · public repositories',13,p.secondary);
  return shell(p,630,420,'GitHub statistics',body);
}
function percentages(languages) {
  const sorted=[...languages].sort((a,b)=>b.size-a.size);
  const top=sorted.slice(0,5), rest=sorted.slice(5).reduce((n,v)=>n+v.size,0);
  if(rest) top.push({name:'Other',size:rest});
  const total=top.reduce((n,v)=>n+v.size,0);
  if(!total) return [];
  const vals=top.map(v=>({...v,exact:v.size*100/total,percent:Math.floor(v.size*100/total)}));
  let remaining=100-vals.reduce((n,v)=>n+v.percent,0);
  const order=[...vals].sort((a,b)=>(b.exact-b.percent)-(a.exact-a.percent));
  for(let i=0;i<remaining;i++) order[i%order.length].percent++;
  return vals;
}
function languagesCard(data,p) {
  const langs=percentages(data.languages);
  const shades=[p.squares[3],p.squares[2],p.squares[4],mix(p.squares[1],p.squares[2],.5),mix(p.squares[2],p.squares[3],.5),p.squares[1]];
  let body=heading(p,'languages','bytes by language'), index=0;
  const cells=langs.flatMap((v,i)=>Array(v.percent).fill(shades[i]));
  for(let y=0;y<10;y++) for(let x=0;x<10;x++,index++){
    const xx=30+x*22, yy=76+y*22;
    body+=rect(xx,yy,18,18,p.squares[0],3);
    if(cells[index]) body+=pop(xx,yy,18,18,cells[index],3,index*.012);
  }
  langs.forEach((v,i)=>{
    const y=95+i*43;
    body+=rect(277,y-13,13,13,shades[i],2)+text(300,y,v.name,16,p.text)+
      text(600,y,v.percent+'%',16,p.secondary,'text-anchor="end"');
  });
  if(!langs.length) body+=text(278,96,'No language data',15,p.secondary);
  body+=text(30,390,data.sampleFields.includes('languages')?'Sample data':'Each square = 1% of language bytes',13,p.secondary);
  return shell(p,630,420,'Language sizes',body);
}
const dayMs=86400000;
function sunday(date) {
  const d=new Date(date+'T00:00:00Z');
  return d.getTime()-d.getUTCDay()*dayMs;
}
function streakCard(data,p) {
  const cal=data.calendar, summary=summarize(cal);
  const start=sunday(cal[0].date);
  const weeks=Math.round((sunday(cal.at(-1).date)-start)/(7*dayMs))+1;
  const step=Math.min(15.7,850/weeks), size=step-2.5;
  let body=heading(p,'streak','contribution calendar');
  let lastMonth='', lastLabelX=-100;
  cal.forEach((d,i)=>{
    const col=Math.round((sunday(d.date)-start)/(7*dayMs)), dow=new Date(d.date+'T00:00:00Z').getUTCDay();
    const x=55+col*step, y=101+dow*18;
    const month=d.date.slice(0,7);
    if(month!==lastMonth && x-lastLabelX>45) {
      body+=text(x,86,new Date(d.date+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'}),13,p.secondary);
      lastMonth=month; lastLabelX=x;
    }
    const color=p.squares[clamp(d.level,0,4)];
    const xx=x.toFixed(2), ss=size.toFixed(2);
    if(i>=summary.bestStart && i<=summary.bestEnd && summary.longest) {
      const highlight=rect(xx,y,ss,15,color,2,'class="best" style="--base:'+color+';--hi:'+p.squares[4]+';--d:'+(0.9+(i-summary.bestStart)*Math.min(.045,1/Math.max(1,summary.longest-1))).toFixed(3)+'s;fill:'+p.squares[4]+'"');
      body+=group(highlight,'class="pop" '+delay(col*.018+dow*.008));
    } else body+=pop(xx,y,ss,15,color,2,col*.018+dow*.008);
  });
  body+=rect(929,67,1,210,p.border,0);
  const metrics=[['Contributions',data.contributions],['Current streak',summary.current],['Longest streak',summary.longest]];
  metrics.forEach(([label,value],i)=>{
    const y=91+i*66;
    body+=text(951,y,label,16,p.secondary)+text(951,y+29,value+(i?' days':''),23,p.text);
  });
  const range=(a,b)=>a>=0 && b>=0 ? cal[a].date+' – '+cal[b].date : 'none';
  body+=text(55,268,'Longest: '+range(summary.bestStart,summary.bestEnd),15,p.secondary)+
    text(55,296,'Current: '+range(summary.currentStart,summary.currentEnd),15,p.secondary);
  if(data.source==='legacy') body+=text(55,324,'Saved calendar · '+data.collectedAt.slice(0,10),13,p.secondary);
  if(data.sampleFields.includes('calendar')) body+=text(55,324,'Sample data',13,p.secondary);
  return shell(p,1280,350,'Contribution calendar and streaks',body);
}
function projectsHeading(p) {
  return shell(p,1280,70,'Selected projects',group(heading(p,'projects','git remote -v'),'class="reveal"'));
}
function projectCard(project,p) {
  let body=rect(25,25,11,11,p.squares[3],2)+text(47,37,project.name,22,p.text);
  const words=project.description.split(/\s+/), lines=[];
  for(const word of words) {
    if(!lines.length || (lines.at(-1)+' '+word).length>42) lines.push(word);
    else lines[lines.length-1]+=' '+word;
  }
  lines.slice(0,2).forEach((line,i)=>{body+=text(26,70+i*22,line,16,p.secondary);});
  body+=rect(27,126,12,12,p.squares[3],6)+text(48,138,project.language,15,p.text);
  let x=26;
  project.tags.slice(0,3).forEach((tag,i)=>{
    const w=tag.length*9+22;
    body+=rect(x,156,w,29,mix(p.card,p.squares[1],.3),6,'class="pop" '+delay(i*.14))+
      text(x+11,176,tag,14,p.secondary);
    x+=w+8;
  });
  return shell(p,630,205,project.name,body);
}
function linkCard(name,p) {
  const body=group(icon(name,24,26,38,p)+text(77,54,name,19,p.text),'class="flip"')+rect(25,83,245,3,p.squares[0],1)+
    rect(25,83,75,3,p.squares[3],1,'class="pop" '+delay(.12));
  return shell(p,300,105,name,body);
}
function footer(cfg,p) {
  let body=text(30,43,'git push origin main',23,p.text);
  for(let i=0;i<48;i++) body+=rect(31+i*25,66,19,19,p.squares[0],3)+pop(31+i*25,66,19,19,p.squares[3],3,i*.025);
  body+=group(text(30,123,'Everything up-to-date',19,p.secondary)+text(1248,123,cfg.name,16,p.secondary,'text-anchor="end"'),'class="reveal" '+delay(.8));
  return shell(p,1280,150,'Profile footer',body);
}

export async function renderCards(cfg,data,theme) {
  if(!['light','dark'].includes(theme)) throw new Error('Unknown theme');
  if(!cfg.shortName || cfg.shortName.length>8 || cfg.stack.length>16 || cfg.projects.length!==4) throw new Error('Check profile configuration.');
  const p=cfg.palette[theme];
  const cards={
    header:await header(cfg,p,theme,data), about:about(cfg,p), stack:stack(cfg,p),
    stats:statsCard(data,p), languages:languagesCard(data,p), streak:streakCard(data,p),
    projects:projectsHeading(p), footer:footer(cfg,p)
  };
  cfg.projects.forEach((project,i)=>{cards['project-'+(i+1)]=projectCard(project,p);});
  Object.keys(cfg.links).forEach(name=>{cards['link-'+name.toLowerCase()]=linkCard(name,p);});
  return Object.fromEntries(await Promise.all(Object.entries(cards).map(async ([name,svg])=>[name,await embedFont(svg)])));
}
