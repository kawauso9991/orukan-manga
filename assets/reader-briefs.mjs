import { indexBriefs, matchesReference } from './references.mjs?v=briefs-1';

// Keep the comic independent of the optional study data. The original links
// remain usable while the files are loading, on failure and for new sources.
async function loadCatalog(attempt) {
  // Browsers can cache a rejected import for the lifetime of the tab. Use a
  // fresh module URL only on explicit retry. The file: build bundles both.
  const reload=name=>import(new URL('./assets/study/'+name+'.mjs?retry='+attempt,document.URL).href);
  const retry=attempt>0&&location.protocol!=='file:';
  const [{library},{briefs}]=await Promise.all([
    retry?reload('library'):import('./study/library.mjs'),
    retry?reload('briefs'):import('./study/briefs.mjs')
  ]);
  return indexBriefs(library,briefs);
}

export function createReaderBriefs({shell,panel,stage,returnToComic,showList}) {
  const $=id=>document.getElementById(id);
  const dialog=$('reference-brief');
  if(!dialog?.showModal)return null;
  const list=$('reference-content'),filter=$('reference-filter');
  const input=filter.querySelector('input'),result=filter.querySelector('[role=status]');
  const article=dialog.querySelector('article'),retry=$('brief-retry');
  let rows=[],selected=null,frame=0,index,loading=false,attempt=0;

  function filterRows() {
    const query=input.value.trim();
    let count=0;
    for(const {row,text} of rows) {
      row.hidden=Boolean(query)&&!matchesReference(text,query);
      if(!row.hidden)count++;
    }
    for(const group of list.querySelectorAll('section')) {
      group.hidden=Boolean(query)&&!group.querySelector('li:not([hidden])');
      for(const heading of group.querySelectorAll('h4'))
        heading.hidden=Boolean(query)&&!heading.nextElementSibling.querySelector('li:not([hidden])');
    }
    result.textContent=query?(count?count+'件':'該当する文献はありません'):'';
    list.scrollTop=0;
  }
  input.addEventListener('input',filterRows);
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&input.value) {
      event.preventDefault();event.stopPropagation();input.value='';filterRows();
    }
  });

  // The stage keeps its original layout and scroll offset. Only the painted
  // view changes, so opening a note doesn't rewrite zoom or page preferences.
  function resetFit() {
    shell.classList.remove('brief-paired');
    stage.style.removeProperty('--brief-scale');
    stage.style.removeProperty('--brief-left');
  }
  function fit() {
    resetFit();
    if(!dialog.open||shell.dataset.mode==='vertical'||$('zoom-dialog').open)return;
    const bounds=stage.getBoundingClientRect(), space=dialog.offsetLeft;
    if(!bounds.width||space<320)return;
    const scale=Math.min(1,(space-16)/bounds.width);
    stage.style.setProperty('--brief-scale',scale);
    stage.style.setProperty('--brief-left',((space-bounds.width*scale)/2-bounds.left)+'px');
    shell.classList.add('brief-paired');
  }
  function resize() {
    if(!dialog.open)return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(fit);
  }

  function open(item) {
    if(dialog.open)return;
    const {entry,link}=item;
    selected=item;
    $('brief-page').textContent='P.'+String(link.page).padStart(2,'0');
    $('brief-author').textContent=entry.author;
    $('brief-kind').textContent=entry.kind;
    $('brief-heading').textContent=entry.question;
    $('brief-answer').textContent=entry.answer;
    $('brief-limit').textContent=entry.limit;
    $('brief-citation').textContent='出典　'+entry.title+'（'+entry.lang+'）';
    $('brief-study').href='learn.html#p='+link.page+'&ref='+entry.id;
    const source=$('brief-origin');
    source.href=item.anchor.href;
    source.textContent='原文（'+entry.lang+'） ↗';
    source.setAttribute('aria-label','原文を開く（'+entry.lang+'、新しいタブ）');
    dialog.showModal();
    article.scrollTop=0;
    fit();
  }

  function close(destination) {
    if(!dialog.open)return;
    const current=selected;
    selected=null;
    cancelAnimationFrame(frame);
    resetFit();
    dialog.close();
    if(destination==='comic')returnToComic();
    if(destination==='list') {
      showList();
      const item=rows.find(r=>r.link.page===current.link.page&&r.link.url===current.link.url);
      if(!item?.button){
        (filter.hidden?panel:input).focus({preventScroll:true});
        return;
      }
      list.querySelector('.last-brief')?.classList.remove('last-brief');
      item.row.classList.add('last-brief');
      item.button.focus({preventScroll:true});
      if(item!==current)item.button.scrollIntoView({block:'nearest'});
    }
  }
  $('brief-list').addEventListener('click',()=>close('list'));
  $('brief-return').addEventListener('click',()=>close('comic'));
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('cancel',event=>{event.preventDefault();close('list');});
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)close('list');
  });

  function enrich(item,entry) {
    const {row,anchor,link}=item;
    const button=document.createElement('button'),by=document.createElement('small');
    const subject=document.createElement('span'),action=document.createElement('span');
    button.type='button';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','reference-brief');
    by.textContent=entry.author+'　·　'+entry.lang;
    subject.textContent=entry.subject;
    action.className='brief-label';
    action.append(dialog.querySelector('.brief-book').cloneNode(true),'日本語要約');
    button.append(by,subject,action);
    button.addEventListener('click',()=>open(item));
    anchor.className='reference-original';
    anchor.title=entry.title+'の原文（'+entry.lang+'・新しいタブ）';
    anchor.setAttribute('aria-label',anchor.title);
    anchor.textContent='原文 ↗';
    row.classList.add('with-brief');
    row.prepend(button);
    Object.assign(item,{entry,button,text:entry.title});
  }

  function decorate() {
    let count=0;
    for(const item of rows) {
      item.text=item.link.label||item.anchor.textContent;
      const entry=item.link.type==='external'&&index.get(item.link.url);
      if(!entry)continue;
      enrich(item,entry);
      count++;
    }
    input.hidden=false;
    retry.hidden=true;
    result.textContent='';
    filter.hidden=count<8&&!input.value.trim();
    if(input.value)filterRows();
  }

  function offerRetry() {
    filter.hidden=false;
    input.hidden=true;
    retry.hidden=false;
    result.textContent='要約を読み込めませんでした';
  }

  async function load() {
    if(loading)return;
    loading=true;
    retry.disabled=true;
    if(attempt)result.textContent='要約を読み込んでいます…';
    try {
      index=await loadCatalog(attempt++);
    } catch {
      if(rows.some(item=>item.link.type==='external'))offerRetry();
      return;
    } finally {
      loading=false;
      retry.disabled=false;
    }
    // The reader can turn pages during the request. Always use the current
    // rows, never a list belonging to the page that started the download.
    const restore=document.activeElement===retry;
    decorate();
    if(restore)rows.find(item=>item.button)?.button.focus({preventScroll:true});
  }
  retry.addEventListener('click',load);

  function render(items) {
    // Switching from a spread to one page re-creates its source rows. Retain
    // the query only when there is still a page in common with the old list.
    const priorPages=new Set(rows.map(({link})=>link.page));
    const query=items.some(({link})=>priorPages.has(link.page))?input.value:'';
    rows=items;
    input.value=query;
    filter.hidden=true;
    result.textContent='';
    list.scrollTop=0;
    if(!items.some(item=>item.link.type==='external'))return;
    // Once a note has opened, a layout change can rebuild the buttons in
    // the same turn, before focus returns to a selected entry.
    if(index)decorate();
    else if(!attempt)load();
    else if(!loading)offerRetry();
  }
  return {render,resize,get open(){return dialog.open;},dismiss:()=>close('navigation')};
}
