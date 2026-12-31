const escape = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const cardFileName = name => name === 'header' ? 'header-v4' : name;
function picture(name,alt,width,theme) {
  const base='profile/cards/v2/'+cardFileName(name);
  if(theme) return '<img width="'+width+'" alt="'+escape(alt)+'" src="'+base+(theme==='light'?'-light':'')+'.svg">';
  return '<picture>\n  <source media="(prefers-color-scheme: light)" srcset="'+base+'-light.svg">\n  <img width="'+width+'" alt="'+escape(alt)+'" src="'+base+'.svg">\n</picture>';
}
export function profileLayout(cfg,theme) {
  const img=(name,alt,width='100%')=>picture(name,alt,width,theme);
  const linked=(url,name,alt,width)=>'<a href="'+escape(url)+'">'+img(name,alt,width)+'</a>';
  const row=items=>'<p>\n'+items.join('\n')+'\n</p>';
  return [
    img('header',cfg.name+' pixel portrait and profile header'),
    img('about','About '+cfg.name+', styled as a commit log'),
    img('stack','Technology stack'),
    row([img('stats','GitHub statistics','49%'),img('languages','Language byte distribution','49%')]),
    img('streak','Contribution calendar and streaks'),
    img('projects','Selected projects'),
    row(cfg.projects.slice(0,2).map((p,i)=>linked(p.url,'project-'+(i+1),p.name+' project','49%'))),
    row(cfg.projects.slice(2,4).map((p,i)=>linked(p.url,'project-'+(i+3),p.name+' project','49%'))),
    row(Object.entries(cfg.links).map(([name,url])=>linked(url,'link-'+name.toLowerCase(),name,'23%'))),
    img('footer','Git push origin main, everything up-to-date')
  ].join('\n\n')+'\n';
}
