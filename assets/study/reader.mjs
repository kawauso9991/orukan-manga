import { sections, rowAt, spreadPages, advance, keyDirection, pageBox, bindTurns } from "./turns.mjs";
import { icon } from "./icons.mjs?v=3";
import { mountTails } from "../balloon-joins.mjs?v=1";

const $ = id => document.getElementById(id);
const px = n => n + "px";
const read = key => { try { return localStorage.getItem("orukan-study-"+key); } catch {} };
const keep = (key,value) => { try { localStorage.setItem("orukan-study-"+key,value); } catch {} };
const modes = ["read","fit","spread","rows"];
const valid = (key,fallback) => modes.includes(read(key)) ? read(key) : fallback;

export function reader({book,get,jump,narrow,notify,help,mateHTML,pick,offer}) {
  const shell=$("shell"), stage=$("stage"), deck=$("deck"), slice=$("slice");
  const paper=$("paper"), mate=$("mate"), side=$("toggle-aside"), divider=$("splitter");
  const fullscreen=$("full-view"), nav=$("row-nav"), other=$("other-page");
  const choices=[...shell.querySelectorAll("button[data-paper]")];
  const normalKey="paper", fullKey="paper-full";
  let normal=valid(normalKey,"read"), large=valid(fullKey,"");
  let readingY=0;
  let screen=false, pseudo=false, small=narrow(), folded=false, foldedBefore=false;
  let p=0, row=0, peer=0, initialRow, previousPage, frame, turnAnimation;
  let wanted=Number(read("guide-width"));
  const state=()=>({p,mode:mode(),row});
  function mode(){
    if(narrow())return "fit";
    const m=screen ? large : normal;
    return get().path && m==="spread" ? "fit" : m;
  }
  const next=d=>advance(get().p,d,mode(),get().path);
  const locked=()=>get().placing || !!document.querySelector("dialog[open]");
  const rows=()=>mode()==="rows";
  const center=()=>{
    if (rows()) {
      const s=sections(p)[row];
      return readingY=s.top+s.size/2;
    }
    if (!paper.clientHeight || mode()!=="read" || stage.scrollHeight<=stage.clientHeight+1) return readingY;
    const y=stage.getBoundingClientRect().top+stage.clientHeight/2-paper.getBoundingClientRect().top;
    return readingY=stage.scrollTop<=1 ? 0 : Math.max(0,Math.min(1,y/paper.clientHeight));
  };
  function width(){
    const min=354, max=Math.max(min,Math.min(innerWidth-435,Math.floor(innerWidth*.52),840));
    const size=Math.max(min,Math.min(max,wanted || Math.max(398,Math.min(innerWidth*.37,680))));
    shell.style.setProperty("--guide-width",px(size));
    divider.setAttribute("aria-valuemin",min);
    divider.setAttribute("aria-valuemax",max);
    divider.setAttribute("aria-valuenow",Math.round(size));
    divider.setAttribute("aria-valuetext",Math.round(size)+" ピクセル");
  }
  function resizeSide(value,commit=true){
    wanted=value;
    width();
    if(commit)keep("guide-width",wanted ? divider.getAttribute("aria-valuenow") : 0);
  }
  divider.addEventListener("pointerdown",e=>{
    if(e.button!==0)return;
    divider.setPointerCapture(e.pointerId);
    shell.classList.add("resizing");
  });
  divider.addEventListener("pointermove",e=>{
    if(divider.hasPointerCapture(e.pointerId))resizeSide(Math.max(1,innerWidth-e.clientX),false);
  });
  divider.addEventListener("lostpointercapture",()=>{
    shell.classList.remove("resizing");
    resizeSide(Number(divider.getAttribute("aria-valuenow")));
  });
  divider.ondblclick=()=>resizeSide(0);
  divider.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const n=Number(divider.getAttribute("aria-valuenow"));
    resizeSide(e.key==="Home"?1:e.key==="End"?innerWidth:n+(e.key==="ArrowLeft"?28:-28));
  };
  function panel(open){
    const keepPosition = p && !narrow() && folded === open && mode() === "read";
    const y = keepPosition ? center() : 0;
    folded=!open && !narrow();
    if (folded && $("companion").contains(document.activeElement)) side.focus({preventScroll:true});
    shell.classList.toggle("side-closed",folded);
    side.setAttribute("aria-expanded",!folded);
    side.title=folded?"解説を開く（L）":"解説を隠す（L）";
    side.setAttribute("aria-label",side.title);
    side.lastElementChild.textContent=folded?"解説を開く":"解説を隠す";
    if(p)fit();
    if(keepPosition)restoreY(y);
  }
  function select(which){
    const y=center();
    if (screen) { large=which;keep(fullKey,which); }
    else { normal=which;keep(normalKey,which); }
    row=rows()?rowAt(p,y):0;
    paint();
    restoreY(y);
  }
  function restoreY(y){
    stage.scrollTop=mode()==="read" ? Math.max(0,deck.offsetTop+paper.clientHeight*y-stage.clientHeight/2) : 0;
  }
  function showScreen(on){
    if(on===screen)return;
    const y=center();
    if(on){
      foldedBefore=folded;
      if (!large) large=normal==="rows"?"rows":(innerWidth/innerHeight>=1.18?"spread":"fit");
    }
    screen=on;
    document.body.classList.toggle("reading-screen",on);
    shell.classList.toggle("in-window",pseudo&&on);
    fullscreen.setAttribute("aria-pressed",on);
    fullscreen.setAttribute("aria-label",on?"全画面を終了":"全画面");
    fullscreen.title=on?"全画面を終了（Esc・F）":"全画面（F）";
    fullscreen.innerHTML=icon(on?"shrink":"expand")+"<span>"+(on?"終了":"全画面")+"</span>";
    row=rows()?rowAt(p,y):0;
    width();
    panel(on ? false : !foldedBefore);
    paint();
    restoreY(y);
    if(narrow())window.scrollTo(0,0);
    if(pseudo&&on)notify("この端末ではブラウザー内で紙面を広げました");
  }
  async function toggle(){
    if(pseudo) {pseudo=false;showScreen(false);return;}
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else if (document.fullscreenEnabled && document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else {pseudo=true;showScreen(true);}
    }catch{
      if(!document.fullscreenElement){pseudo=true;showScreen(true);}
      else notify("Esc キーで全画面を終了できます");
    }
  }
  document.addEventListener("fullscreenchange",()=>{
    pseudo=false;
    showScreen(document.fullscreenElement===document.documentElement);
  });
  // Fetch the ordinary page first. Never substitute a broken high-res image.
  function quality(img,n,w){
    const page=book.pages[n-1];
    if (!page?.zoom || navigator.connection?.saveData || img.dataset.hq===String(n) ||
        w<740 || w*Math.min(window.devicePixelRatio||1,2)<1200) return;
    img.dataset.hq=String(n);
    const candidate=new Image();
    candidate.fetchPriority="low";
    candidate.onload=()=>{
      if (img.dataset.hq===String(n) && img.getAttribute("src")===page.src) img.src=page.zoom;
    };
    candidate.src=page.zoom;
  }
  function warm(){
    clearTimeout(frame);
    frame=setTimeout(()=>{
      if(navigator.connection?.saveData || document.hidden)return;
      const n=next(1);
      if(!n)return;
      for(const number of spreadPages(n,mode())){
        const img=new Image();
        img.fetchPriority="low";
        img.src=book.pages[number-1].src;
      }
    },430);
  }
  function setPeer(n){
    peer=n;
    mate.hidden=!peer;
    const arr=$("other-areas");
    if(!peer){arr.replaceChildren();$("both-pages").textContent="";return;}
    const data=book.pages[peer-1];
    mate.style.order=peer<p?"1":"-1";
    $("both-pages").textContent="・"+peer;
    other.alt="P."+peer;
    if(other.dataset.n!==String(peer)){
      other.dataset.n=String(peer);
      mountTails(other,peer);
      other.dataset.hq="";
      mate.classList.remove("broken");
      other.src=data.src;
    }
    arr.innerHTML=mateHTML(peer);
    arr.querySelectorAll("button").forEach(b=>{
      b.dataset.peer=b.dataset.act;
      delete b.dataset.act;
      b.setAttribute("aria-label","P."+peer+"　"+b.getAttribute("aria-label"));
    });
    const chooser=document.createElement("button");
    chooser.className="pick-page";
    chooser.textContent="P."+peer+" を選ぶ";
    arr.append(chooser);
    const retry=document.createElement("button");
    retry.className="retry-mate";
    retry.textContent="P."+peer+" を再読み込み";
    retry.onclick=e=>{
      e.stopPropagation();
      mate.classList.remove("broken");
      other.dataset.hq="";
      other.src=data.src;
    };
    arr.append(retry);
  }
  other.onload=()=>mate.classList.remove("broken");
  other.onerror=()=>{
    const data=book.pages[peer-1];
    if(data && other.getAttribute("src")!==data.src)other.src=data.src;
    else mate.classList.add("broken");
  };
  mate.onclick=e=>{
    if(!peer)return;
    if(get().placing){notify("今のページに印を置くか、付箋をもう一度押して解除してください");return;}
    const b=e.target.closest("[data-peer]");
    pick(peer,b?.dataset.peer,b?.dataset.id);
  };
  function announce(){
    const label = peer ? "P."+Math.min(p,peer)+"・"+Math.max(p,peer) : "P."+p;
    $("reading-live").textContent=label+(rows()?"　"+(row+1)+" / "+sections(p).length+" 段":"");
  }
  function fit(){
    if(!p)return;
    const minimal=narrow(), kind=mode();
    const list=sections(p), section=list[row]||list[0];
    const gutter=minimal?12:kind==="read"?32:screen?4:12;
    // Match the original door. The note and link coordinates still belong
    // to the central A4 image, even when the artwork continues to both sides.
    const cover=p===1 && !peer;
    const art=$("page");
    const square=cover && !art.dataset.coverFallback && innerWidth>=600 &&
      !(navigator.maxTouchPoints>0 && innerHeight>innerWidth);
    if(cover){
      const src=art.dataset.coverFallback==="print" ? book.pages[0].src :
        square?"assets/orukan-cover-square-protected-web.webp":"assets/orukan-cover-A4-fullbleed-web.webp";
      if(art.getAttribute("src")!==src)art.src=src;
    }
    slice.classList.toggle("square-cover",square);
    const {width:w,height:h,cut,gap}=pageBox({
      width:stage.clientWidth-gutter, height:stage.clientHeight-(minimal?4:screen?4:14),
      vw:innerWidth,mode:cover?"fit":kind,count:peer?2:1,section,
      ratio:square?1:cover?3508/2481:undefined
    });
    deck.style.gap=px(gap);
    slice.style.width=px(w);
    slice.style.height=px(cut);
    paper.style.width=px(square?w*2481/3508:w);
    paper.style.height=px(h);
    paper.style.transform=rows()?"translateY("+(-section.top*100)+"%)":"";
    if(peer){mate.style.width=px(w);mate.style.height=px(h);quality(other,peer,w);}
    if(!cover)quality($("page"),p,w);
    paper.querySelectorAll(".hot,.marker").forEach(el=>{
      const center=parseFloat(el.style.top)+(parseFloat(el.style.height)||0)/2;
      const lo=parseFloat(el.style.top)/100;
      const delta=(lo-section.top)*h;
      el.style.setProperty("--marker-y",px(rows()?Math.max(0,11-delta):0));
      el.inert=rows()&&(center<section.top*100 || center>=section.bottom*100 && section.bottom<1);
    });
    if(kind!=="read")stage.scrollTop=0;
    if(rows())readingY=section.top+section.size/2;
    nav.hidden=!rows();
    $("row-counter").textContent=(row+1)+"/"+list.length+"段";
    $("row-up").disabled=row===0&&!next(-1);
    $("row-down").disabled=row===list.length-1&&!next(1);
    deck.dataset.row=String(row+1);
    deck.dataset.rows=String(list.length);
  }
  function paint(){
    const old=p;
    p=get().p;
    const kind=mode();
    const changed=p!==old;
    if(changed){
      readingY=0;
      row=rows() && initialRow==="last" ? sections(p).length-1 : 0;
      initialRow=null;
      $("page").dataset.hq="";
    }
    shell.dataset.paper=kind;
    choices.forEach(b=>{
      b.setAttribute("aria-pressed",b.dataset.paper===kind);
      if(b.dataset.paper==="spread"){
        b.disabled=!!get().path;
        b.title=b.disabled?"テーマ順では１ページずつ進みます":"右から左へ、２ページずつ読む";
      }
    });
    setPeer(spreadPages(p,kind).find(n=>n!==p)||0);
    offer(p,peer);
    $("prev").disabled=!next(-1);
    $("next").disabled=!next(1);
    const spread=kind==="spread";
    $("prev").title=spread?"前の見開き（→）":"前のページ（→）";
    $("next").title=spread?"次の見開き（←）":"次のページ（←）";
    fit();
    announce();
    if(changed){
      stage.scrollTop=0;
      if(old && old!==peer && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        turnAnimation?.cancel();
        const dir=previousPage||Math.sign(p-old);
        turnAnimation=deck.animate([{transform:"translateX("+(-dir*10)+"px)",opacity:.78},
            {transform:"translateX(0)",opacity:1}],{duration:165,easing:"ease-out"});
      }
      previousPage=0;
    }
    warm();
  }
  function turn(d,last=false){
    const n=next(d);
    if(!n)return;
    initialRow=last?"last":null;
    previousPage=d;
    jump(n,true);
  }
  function moveRow(i) {
    if(row===i)return;
    row=i;
    const s=sections(p)[row];
    readingY=s.top+s.size/2;
    fit();
    announce();
  }
  function step(d){
    if(rows()&&sections(p)[row+d])return moveRow(row+d);
    turn(d,rows()&&d<0);
  }
  function focusAt(y){
    readingY=y;
    if(!rows())return false;
    moveRow(rowAt(p,y));
    return true;
  }
  function key(e){
    if(e.shiftKey||e.isComposing||e.defaultPrevented||e.target.isContentEditable)return false;
    const k=e.key;
    if(k==="f"||k==="F"||(k==="Escape"&&screen)){
      e.preventDefault();toggle();return true;
    }
    if((k==="l"||k==="L")&&!narrow()){e.preventDefault();panel(folded);return true;}
    if(locked())return false;
    const d=keyDirection(k);
    if(!d)return false;
    const horizontal=k==="ArrowLeft"||k==="ArrowRight";
    if(!horizontal && (narrow()||e.target.closest("#companion")))return false;
    e.preventDefault();
    if(horizontal)turn(d);
    else if (mode()==="read" && (d>0?stage.scrollTop+stage.clientHeight<stage.scrollHeight-2:stage.scrollTop>1))
      stage.scrollBy(0,d*stage.clientHeight*.83);
    else step(d);
    return true;
  }
  function onSize(){
    const changed=small!==narrow();
    width();
    if(changed){
      small=narrow(); row=rows()&&p?rowAt(p,readingY):0;
      panel(true);
      if(p)paint();
    }else fit();
  }
  width();
  panel(true);
  fullscreen.onclick=toggle;
  side.onclick=()=>panel(folded);
  choices.forEach(b=>b.onclick=()=>select(b.dataset.paper));
  $("prev").onclick=()=>turn(-1);
  $("next").onclick=()=>turn(1);
  $("row-up").onclick=()=>step(-1);
  $("row-down").onclick=()=>step(1);
  $("reader-help").onclick=()=>help("漫画の読み方",
    '<div class="how-read"><h3>本をめくるように</h3><p>漫画を右へスワイプすると次のページ、左へ戻すと前のページです。吹き出しは短くタップして解説を開けます。</p>'+
    '<h3>大きく読む</h3><p>全画面は <kbd>F</kbd>、終了は <kbd>Esc</kbd>。パソコンでは <kbd>L</kbd> で解説の表示を切り替えられます。境目をドラッグすると幅が変わります。</p>'+
    '<p>「見開き」は右から左へ。解説を読みたい方のページを押すと、そのページを選べます。「段送り」は１段ずつ大きく表示します。</p>'+
    '<h3>ページを送る</h3><p>次へ <kbd>←</kbd>　前へ <kbd>→</kbd>。漫画の上でホイールを回すか、<kbd>↑</kbd> <kbd>↓</kbd> で段やページを送れます。ページ番号を直接入力して移動もできます。</p></div>');
  bindTurns({stage,state,next,turn,step,narrow,locked});
  new ResizeObserver(fit).observe(stage);
  window.addEventListener("resize",onSize);
  return {paint,fit,key,focusAt,refreshOffers:()=>offer(p,peer),openPanel:()=>{if(folded)panel(true);},closePanel:()=>panel(false),refresh:()=>{if(p)paint();},
    snapshot:()=>row,restore:i=>{if(rows()&&sections(p)[i])moveRow(i);}};
}
