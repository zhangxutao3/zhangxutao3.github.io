'use strict';

const one = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const texts = all('[data-en]').map(node => [node, node.textContent]);
const controls = {
  '#nav': ['主导航', 'Main navigation'], '#query': ['搜索论文', 'Search publications'],
  '#year': ['发表年份', 'Publication year'], '#topic': ['研究方向', 'Research topic'],
  '#dismiss': ['关闭', 'Close'], '#reference': ['引用内容', 'Citation']
};
let english = new URLSearchParams(location.search).get('lang') === 'en';
let featured = true;
let currentPaper, bibUrl;
const t = (cn,en) => english ? en : cn;
const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
const external = url => 'href="' + escapeText(url) + '" target="_blank" rel="noopener noreferrer"';

function renderProfile(){
  one('#awards').innerHTML = honors.map(([yr,zh,en,id]) =>
    '<a class="item" '+ external(sources[id]) +'><time>' + yr + '</time><h3>' +
    escapeText(t(zh,en)) + '</h3>' + icon('out') + '</a>').join('');
  one('#schools').innerHTML = education.map(([from,end,endEN,role,roleEN,cn,en,id]) =>
    '<a class="edu" ' + external(sources[id]) + '><time>' + from + ' – ' + t(end,endEN) +
    '</time><span>' + t(role,roleEN) + '</span><strong>' + escapeText(t(cn,en)) + '</strong>' +
    icon('out') + '</a>').join('');
  one('#events').innerHTML = talks.map(([date,cn,en,place,placeEN,id]) =>
    '<a class="item" ' + external(sources[id]) + '><time datetime="' + date.replaceAll('.','-') + '">' +
    date + '</time><div><h3>' + escapeText(t(cn,en)) + '</h3><p class="detail">' +
    escapeText(t(place,placeEN)) + '</p></div>' + icon('out') + '</a>').join('');
}

function chooseLanguage(){
  document.documentElement.lang = t('zh-CN','en');
  document.title = t('张栩滔 · Xutao Zhang | 中国气象科学研究院','Xutao Zhang | Chinese Academy of Meteorological Sciences');
  texts.forEach(([node,cn]) => node.textContent = t(cn, node.dataset.en));
  Object.entries(controls).forEach(([sel,labels]) => one(sel).setAttribute('aria-label',t(...labels)));
  one('#language span').textContent = t('EN','中文');
  one('#language').setAttribute('aria-label',t('Switch to English','切换到中文'));
  one('.portrait img').alt = t('张栩滔在 2026 全球人工智能技术大会上作报告','Xutao Zhang presenting at GAITC 2026');
  one('#cv').href = 'assets/Xutao-Zhang-CV-' + t('zh','en') + '.pdf';
  one('#query').placeholder = t('搜索题目、期刊、作者或 DOI','Search titles, journals, authors or DOI');
  openNav(false);
  renderProfile();
  renderPapers();
  highlight();
}
one('#language').onclick = () => {
  english = !english;
  const url = new URL(location.href);
  if(english) url.searchParams.set('lang','en');
  else url.searchParams.delete('lang');
  try { history.replaceState(null,'',url); } catch { /* Local files may disallow URL updates. */ }
  chooseLanguage();
};

const navLinks = all('nav a');
function openNav(visible){
  one('#toggle').setAttribute('aria-expanded', String(visible));
  one('#toggle').setAttribute('aria-label', visible ? t('收起菜单','Close menu') : t('展开菜单','Open menu'));
  one('#toggle use').setAttribute('href',visible ? '#close' : '#menu');
  one('nav').classList.toggle('open',visible);
}
one('#toggle').onclick = () => openNav(!one('nav').classList.contains('open'));
document.addEventListener('click', e => {
  if(one('nav').classList.contains('open') && !e.target.closest('#toggle')) openNav(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && one('nav').classList.contains('open')) {
    openNav(false);
    one('#toggle').focus();
  }
});
function highlight(){
  let idx=0;
  navLinks.forEach((link,i) => {
    if(one(link.hash).getBoundingClientRect().top < one('.top').offsetHeight+90) idx=i;
  });
  if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight-2){
    const target=navLinks.findIndex(a=>a.hash===location.hash && one(a.hash).getBoundingClientRect().top>=one('.top').offsetHeight-2);
    idx=target>=0 ? target : navLinks.length-1;
  }
  navLinks.forEach((link,i) => {
    if(i===idx) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
window.addEventListener('hashchange',highlight);

// Keep the complete order of authors in the metadata, citation and expanded view.
const authorName = a => a === 'Xutao Zhang' ? '<strong>Xutao Zhang</strong>' : escapeText(a);
function authors(paper,expanded){
  const list=paper.authors;
  const me=list.indexOf('Xutao Zhang');
  if(list.length <= 5) return list.map(authorName).join(', ');
  const abridged=me<3 ? list.slice(0,3).map(authorName).join(', ') :
    list.slice(0,2).map(authorName).join(', ') + ', …, ' + authorName(list[me]);
  return '<span lang="en">'+(expanded?list.map(authorName).join(', '):abridged+', …, '+authorName(list.at(-1)))+'</span>'+
    ' <button type="button" data-action="authors" aria-expanded="'+expanded+'">'+
    (expanded?t('收起','Less'):t('全部作者','All authors'))+'</button>';
}
function makePaper(p,idx){
  const article=document.createElement('article');
  article.className='paper';
  article.dataset.id=publications.indexOf(p);
  const direct=external('https://doi.org/'+p.doi);
  const role=p.equal?t('共同第一作者','Co-first author'):p.authors[0]==='Xutao Zhang'?t('第一作者','First author'):'';
  article.innerHTML='<span class="index">['+(idx+1)+']</span>'+
    '<h3 lang="en"><a '+direct+'>'+escapeText(p.title)+icon('out')+'</a></h3>'+
    '<p class="authors">'+authors(p,false)+'</p>'+
    '<div class="citation-line"><p><span lang="en"><em>'+escapeText(p.journal)+'</em>, '+p.year+', '+p.volume+
    (p.issue?'('+p.issue+')':'')+', '+p.pages.replace('-', '–')+'.</span>'+
    (role?'<span class="role">'+role+'</span>':'')+'</p>'+
    '<div class="paper-links">'+(p.code?'<a '+external(p.code)+'>AI-GAMFS'+icon('out')+'</a>':'')+
    '<a '+direct+' title="'+p.doi+'">DOI'+icon('out')+'</a>'+
    (p.zh?'<button type="button" data-action="summary" aria-expanded="false">'+t('研究要点','Summary')+'</button>':'')+
    '<button type="button" data-action="cite">'+icon('copy')+t('引用','Cite')+'</button></div></div>'+
    (p.zh?'<p class="synopsis" hidden>'+escapeText(t(p.zh,p.en))+'</p>':'');
  return article;
}

const search = one('#query');
const topic = one('#topic');
const year = one('#year');
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'');
const years=[...new Set(publications.map(p=>p.year))].sort((a,b)=>b-a);
years.forEach(y=>year.add(new Option(String(y),String(y))));
one('#all .num').textContent=publications.length;
function renderPapers(){
  const needle=normalize(search.value);
  const shown = featured ? publications.filter(p=>p.rank).sort((a,b)=>a.rank-b.rank) :
    publications.filter(p=>
      (!year.value || p.year===Number(year.value)) &&
      (!topic.value || topic.value===p.topic) &&
      normalize([p.title,p.journal,p.doi,p.zh,p.en,p.authors.join(' ')].join(' ')).includes(needle)
    );
  one('#selected').setAttribute('aria-pressed',String(featured));
  one('#all').setAttribute('aria-pressed',String(!featured));
  one('#more').hidden=!featured;
  one('.filters').hidden=featured;
  one('#results').hidden=featured;
  one('#results').textContent=shown.length?
    t('显示 '+shown.length+' 篇，共收录 '+publications.length+' 篇','Showing '+shown.length+' of '+publications.length+' listed articles'):
    t('没有匹配的论文，请更换关键词或重置筛选条件。','No articles found. Try another keyword or reset the filters.');
  one('#list').replaceChildren(...shown.map(makePaper));
}
function resetFilters(){
  year.value=topic.value=search.value='';
  renderPapers();
}
one('#selected').onclick=()=>{featured=true;resetFilters()};
one('#all').onclick=()=>{featured=false;resetFilters()};
one('#clear').onclick=resetFilters;
one('#more').onclick=()=>{
  featured=false;
  resetFilters();
  search.focus({preventScroll:true});
  one('#papers').scrollIntoView();
};
search.addEventListener('input',renderPapers);
year.addEventListener('change',renderPapers);
topic.addEventListener('change',renderPapers);
one('#list').onclick=e=>{
  const button=e.target.closest('[data-action]');
  if(!button)return;
  const article=button.closest('.paper');
  const p=publications[article.dataset.id];
  const expand=button.getAttribute('aria-expanded')!=='true';
  if(button.dataset.action==='cite')showCitation(p);
  if(button.dataset.action==='summary'){
    article.querySelector('.synopsis').hidden=!expand;
    button.setAttribute('aria-expanded',String(expand));
    button.textContent=expand?t('收起要点','Hide summary'):t('研究要点','Summary');
  }
  if(button.dataset.action==='authors'){
    article.querySelector('.authors').innerHTML=authors(p,expand);
    article.querySelector('[data-action="authors"]').focus({preventScroll:true});
  }
};

const dialog=one('#cite');
const area=one('#reference');
const firstSurname=p=>p.authors[0].split(' ').at(-1);
const keyFor=p=>firstSurname(p)+p.year+p.title.match(/[A-Za-z]+/)[0];
function bibtex(p){
  const fields={
    author:p.authors.join(' and '),
    title:'{'+p.title+'}',
    journal:p.journal,
    year:p.year, volume:p.volume, number:p.issue,
    pages:p.pages.replace('-','--'), doi:p.doi
  };
  const entries=Object.entries(fields).filter(([,v])=>v!==undefined).map(([key,val])=>
    '  '+key+' = {'+String(val).replaceAll('&','\\&')+'}');
  return '@article{'+keyFor(p)+',\n'+entries.join(',\n')+'\n}\n';
}
function showFormat(bib){
  const p=currentPaper;
  one('#plain').setAttribute('aria-pressed',String(!bib));
  one('#bib').setAttribute('aria-pressed',String(bib));
  one('#copy-status').textContent='';
  area.value=bib?bibtex(p):p.authors.join(', ')+' ('+p.year+'). '+p.title+'. '+p.journal+
    ', '+p.volume+(p.issue?'('+p.issue+')':'')+', '+p.pages.replace('-','–')+'. https://doi.org/'+p.doi;
  area.scrollTop=0;
}
function showCitation(p){
  currentPaper=p;
  showFormat(false);
  bibUrl=URL.createObjectURL(new Blob([bibtex(p)],{type:'application/x-bibtex;charset=utf-8'}));
  one('#download').href=bibUrl;
  one('#download').download=keyFor(p)+'.bib';
  dialog.showModal();
}
one('#plain').onclick=()=>showFormat(false);
one('#bib').onclick=()=>showFormat(true);
one('#dismiss').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>URL.revokeObjectURL(bibUrl));
dialog.addEventListener('click',e=>{
  const b=dialog.getBoundingClientRect();
  if(e.target===dialog && (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom))dialog.close();
});
one('#copy-ref').onclick=async()=>{
  let copied=false;
  try{
    await navigator.clipboard.writeText(area.value);
    copied=true;
  }catch{
    area.focus();
    area.select();
    try { copied=document.execCommand('copy'); } catch { /* Keep the citation selected for manual copying. */ }
  }
  one('#copy-status').textContent=copied?t('已复制','Copied'):t('已选中文本，可手动复制。','Text selected. Copy it with your keyboard.');
};
chooseLanguage();
