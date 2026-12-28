'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage');
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
let W=0,H=0,s=1,x=0,y=0,boxes=[],active=-1,historyStack=[];
let drag=null,pan=false,space=false,autoFit=true,current=null;

function unionArea(rects){
  const edges=[...new Set(rects.flatMap(r=>[r.l,r.r]))].sort((a,b)=>a-b);
  const sorted=rects.slice().sort((a,b)=>a.t-b.t);
  let total=0;
  for(let j=1;j<edges.length;j++){
    const left=edges[j-1],right=edges[j];
    let bottom=0;
    for(const r of sorted){
      if(r.l>=right || r.r<=left) continue;
      total+=(right-left)*Math.max(0,r.b-Math.max(bottom,r.t));
      bottom=Math.max(bottom,r.b);
    }
  }
  return total;
}
function position(el,left,top,width,height){
  Object.assign(el.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
}

const items=[];
function sync(){
  if(current)Object.assign(current,{boxes,active,historyStack});
}
function select(item){
  sync();current=item;
  W=item?.W||0;H=item?.H||0;boxes=item?.boxes||[];active=item?.active??-1;historyStack=item?.historyStack||[];
}
let manual=false;
function extent(){
  const left=Math.min(...items.map(i=>i.wx)),top=Math.min(...items.map(i=>i.wy));
  const right=Math.max(...items.map(i=>i.wx+i.W)),bottom=Math.max(...items.map(i=>i.wy+i.H));
  return {left,top,right,bottom,width:right-left,height:bottom-top};
}
function layout(scale){
  if(manual){
    for(const i of items){i.dx=i.wx*scale;i.dy=i.wy*scale}
    const d=extent();
    return {width:d.width*scale,height:d.height*scale};
  }
  const cellW=Math.max(1,...items.map(i=>i.W))*scale;
  const cellH=Math.max(1,...items.map(i=>i.H))*scale;
  const cols=Math.min(items.length,Math.max(1,Math.floor(stage.clientWidth/245)),Math.ceil(Math.sqrt(items.length)));
  const stride=Math.max(236,cellW+40);
  items.forEach((item,i)=>{
    item.dx=i%cols*stride+(cellW-item.W*scale)/2;
    item.dy=Math.floor(i/cols)*(cellH+84)+(cellH-item.H*scale)/2;
  });
  return {width:(cols-1)*stride+cellW,height:Math.ceil(items.length/cols)*(cellH+84)-84};
}
function render(){
  sync();
  stage.classList.toggle('empty',!W);

  stage.classList.toggle('pan',pan||space);
  stage.classList.toggle('dragging',drag?.kind==='pan');
  $('zoom').disabled=$('fit').disabled=!W;
  $('zoom').textContent=+(100*s).toFixed(2)+'%';

  $('detect').disabled=!W||!!current?.busy;
  stage.classList.toggle('moving',drag?.kind==='image');

  if(!W)return;
  layout(s);
  items.forEach(item=>drawItem(item,x+item.dx,y+item.dy));
}
function drawItem(item,x,y){
  const {W,H,boxes,photo,total}=item,active=item===current?item.active:-1;
  photo.style.imageRendering=$('smooth').checked?'auto':'pixelated';
  item.layer.classList.toggle('front',item===current);
  item.frames.replaceChildren();
  item.title.style.left=(x+W*s/2)+'px';
  item.title.style.top=(y-32)+'px';
  position(photo,x,y,W*s,H*s);
  total.classList.toggle('current',item===current&&items.length>1);
  total.style.left=(x+W*s/2)+'px';total.style.top=(y+H*s+12)+'px';
  total.firstChild.textContent=item.status||'Площадь выделений:';
  total.querySelector('b').textContent=(100*unionArea(boxes)/(W*H)).toFixed(2).replace('.',',')+' %';
  boxes.forEach((r,index)=>{
    const el=document.createElement('div');
    el.className='box'+(index===active?' active':'');
    el.dataset.index=index;el.ownerItem=item;
    const w=(r.r-r.l)*s,h=(r.b-r.t)*s;
    position(el,x+s*r.l,y+s*r.t,w,h);
    if(index===active) for(const dir of ['nw','n','ne','e','se','s','sw','w']){
      if((w<38 && ['n','s'].includes(dir))||(h<38 && ['w','e'].includes(dir))) continue;
      const grip=document.createElement('i');
      grip.dataset.dir=dir;
      grip.style.left=dir.includes('w')?'0':dir.includes('e')?'100%':'50%';
      grip.style.top=dir.includes('n')?'0':dir.includes('s')?'100%':'50%';
      grip.style.cursor=dir+'-resize';
      el.append(grip);
    }
    if($('sizes').checked){
      const width=r.r-r.l,height=r.b-r.t;
      const left=x+s*r.l,top=y+s*r.t;
      const size=document.createElement('span'), percent=document.createElement('span');
      size.className=percent.className='measure';
      size.textContent=width+' × '+height+' пикс.';
      percent.textContent=(100*width*height/(W*H)).toFixed(2).replace('.',',')+' %';

      const above=top>=31;
      size.style.top=(above?-30:h+10)+'px';
      size.style.left=clamp(0,5-left,stage.clientWidth-left-126)+'px';
      if(left+w+84<=stage.clientWidth){
        percent.style.left=(w+12)+'px';
        percent.style.top=Math.max(0,4-top)+'px';
      }else{
        percent.style.right=Math.max(0,left+w-stage.clientWidth+6)+'px';
        percent.style.top=(above?-30:h+10)+(w<205?(above?-21:21):0)+'px';
      }
      el.append(size,percent);
    }
    item.frames.append(el);
  });
}

function fitScale(){
  if(manual){
    const d=extent();
    return Math.min(Math.max(1,stage.clientWidth-32)/d.width,Math.max(1,stage.clientHeight-190)/d.height);
  }
  let lo=0,hi=Math.min(stage.clientWidth,stage.clientHeight);
  for(let i=0;i<32;i++){
    const mid=(lo+hi)/2,d=layout(mid);
    if(d.width<=stage.clientWidth-32&&d.height<=Math.max(stage.clientHeight-150,layout(0).height+Math.ceil(items.length/Math.min(Math.max(1,Math.floor(stage.clientWidth/245)),Math.ceil(Math.sqrt(items.length))))*100))lo=mid;else hi=mid;
  }
  return Math.max(lo,Math.min(.01,stage.clientWidth/Math.max(...items.map(i=>i.W))));
}
function fit(){
  if(!W||drag)return;
  autoFit=true;s=fitScale();
  if(manual){
    const d=extent();
    x=(stage.clientWidth-d.width*s)/2-d.left*s;
    y=(stage.clientHeight-d.height*s)/2-d.top*s+16;
    render();return;
  }
  const d=layout(s);
  x=(stage.clientWidth-d.width)/2;y=Math.max(76,(stage.clientHeight-d.height)/2);
  render();
}
function limitPan(){
  if(manual){
    const d=extent();
    x=clamp(x,30-d.right*s,stage.clientWidth-30-d.left*s);
    y=clamp(y,30-d.bottom*s,stage.clientHeight-30-d.top*s);
    return;
  }
  const d=layout(s);
  x=clamp(x,30-d.width,stage.clientWidth-30);
  y=clamp(y,30-d.height,stage.clientHeight-30);
}
function zoomTo(value,cx=stage.clientWidth/2,cy=stage.clientHeight/2){
  if(!W||drag)return;
  autoFit=false;
  const anchor=hit(cx,cy)||current;
  const u=(cx-x-anchor.dx)/s,v=(cy-y-anchor.dy)/s;
  const f=fitScale();
  s=clamp(value,Math.min(.1,f),Math.max(32,f));
  layout(s);x=cx-anchor.dx-u*s;y=cy-anchor.dy-v*s;
  limitPan();render();
}
function hit(u,v){
  return [current,...items.slice().reverse()].filter(Boolean).find(i=>u>=x+i.dx&&u<=x+i.dx+i.W*s&&v>=y+i.dy&&v<=y+i.dy+i.H*s);
}
function point(e){
  const bounds=stage.getBoundingClientRect();
  const u=e.clientX-bounds.left,v=e.clientY-bounds.top;
  return {u,v,a:clamp(Math.round((u-x-current.dx)/s),0,W),b:clamp(Math.round((v-y-current.dy)/s),0,H)};
}
function snapshot(){return {boxes:boxes.slice(),active}}
function save(state){
  historyStack.push(state);
  if(historyStack.length>100)historyStack.shift();
}
function restore(state){boxes=state.boxes;active=state.active}
function cancel(){
  if(!drag)return;
  if(drag.kind==='image'){
    manual=drag.manual;current.wx=drag.wx;current.wy=drag.wy;
  }
  restore(drag.before);
  x=drag.x;y=drag.y;autoFit=drag.autoFit;
  drag=null;
  render();
}
stage.onpointerdown=e=>{
  if(!W||drag||e.button>1)return;
  const badge=e.target.closest('.total');
  if(badge){
    if(e.target.closest('button')||e.button!==0)return;
    e.preventDefault();select(badge.ownerItem);
    if(!manual)for(const i of items){i.wx=i.dx/s;i.wy=i.dy/s}
    drag={kind:'image',id:e.pointerId,p:point(e),x,y,autoFit,manual,wx:current.wx,wy:current.wy,before:snapshot()};
    stage.setPointerCapture(e.pointerId);render();return;
  }
  const item=e.target.closest('.box')?.ownerItem||hit(e.clientX,e.clientY);
  if(item&&!pan&&!space&&e.button===0)select(item);
  const p=point(e),before=snapshot();
  const target=e.target.closest('.box');
  const dir=e.target.dataset.dir;
  let kind;
  if(pan||space||e.button===1||e.buttons===4)kind='pan';
  else if(target&&!e.shiftKey){
    active=Number(target.dataset.index);
    kind=dir?'resize':'move';
  }else{
    if(!hit(p.u,p.v)){kind='pan'}else{
    kind='draw';
    active=boxes.length;
    boxes.push({l:p.a,r:p.a,t:p.b,b:p.b});}
  }
  document.activeElement?.blur();
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,kind,dir,p,x,y,autoFit,before,rect:boxes[active]};
  render();
};
function update(e){
  if(!drag||drag.id!==e.pointerId)return;
  const q=point(e),{p,kind,dir,rect}=drag;
  if(kind==='image'){
    if(q.u!==p.u||q.v!==p.v){
      manual=true;autoFit=false;
    }
    current.wx=drag.wx+(q.u-p.u)/s;
    current.wy=drag.wy+(q.v-p.v)/s;
  }else if(kind==='pan'){
    autoFit=false;
    x=drag.x+q.u-p.u;y=drag.y+q.v-p.v;
    limitPan();
  }else if(kind==='move'){
    const dx=clamp(Math.round((q.u-p.u)/s),-rect.l,W-rect.r);
    const dy=clamp(Math.round((q.v-p.v)/s),-rect.t,H-rect.b);
    boxes[active]={l:rect.l+dx,r:rect.r+dx,t:rect.t+dy,b:rect.b+dy};
  }else if(kind==='resize'){
    const r={...rect};
    const dx=Math.round((q.u-p.u)/s),dy=Math.round((q.v-p.v)/s);
    if(dir.includes('w'))r.l=clamp(rect.l+dx,0,r.r-1);
    if(dir.includes('e'))r.r=clamp(rect.r+dx,r.l+1,W);
    if(dir.includes('n'))r.t=clamp(rect.t+dy,0,r.b-1);
    if(dir.includes('s'))r.b=clamp(rect.b+dy,r.t+1,H);
    boxes[active]=r;
  }else{
    boxes[active]={l:Math.min(p.a,q.a),r:Math.max(p.a,q.a),t:Math.min(p.b,q.b),b:Math.max(p.b,q.b)};
  }
  render();
}
stage.onpointermove=update;
stage.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  update(e);
  const r=boxes[active];
  if(drag.kind==='draw'&&(r.l===r.r||r.t===r.b)){
    boxes.pop();active=-1;
  }else if(JSON.stringify(boxes)!==JSON.stringify(drag.before.boxes))save(drag.before);
  drag=null;
  render();
};
stage.onlostpointercapture=stage.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
stage.onwheel=e=>{
  if(!W)return;
  e.preventDefault();
  const p=point(e);
  zoomTo(s*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-250,250)*.002),p.u,p.v);
};
$('zoom').onclick=()=>zoomTo(1);
$('fit').onclick=fit;
function undo(){if(!drag&&historyStack.length){restore(historyStack.pop());render()}}
function removeSelected(){if(!drag&&active>=0){save(snapshot());boxes.splice(active,1);active=-1;render()}}
function clearAll(){if(!drag&&boxes.length){save(snapshot());boxes=[];active=-1;render()}}
$('smooth').onchange=render;
$('sizes').onchange=render;
window.onkeydown=e=>{
  if($('guide').open||e.target.closest?.('#help'))return;
  if(e.code==='Space'&&e.target.matches?.('input[type=checkbox]'))return;
  if(!W)return;
  if(e.code==='Escape')cancel();
  if(e.code==='KeyH'&&!e.ctrlKey&&!e.metaKey&&!drag){pan=!pan;render()}
  if(e.code==='Space'){e.preventDefault();if(!space){space=true;render()}}
  if(e.code==='Delete')e.shiftKey?clearAll():removeSelected();
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo()}
};
window.onkeyup=e=>{if(e.code==='Space'){space=false;render()}};
window.onblur=()=>{space=false;cancel();render()};
new ResizeObserver(()=>{if(W&&!drag){if(autoFit)fit();else{limitPan();render()}}}).observe(stage);

let jobs=Promise.resolve();
function queueSearch(item){
  if(!item||item.busy)return;
  item.busy=true;item.status='В очереди';render();
  jobs=jobs.then(async()=>{
    if(!items.includes(item))return;
    item.status='Ищу текст…';render();
    try{
      await new Promise(resolve=>setTimeout(resolve,30));
      const found=await detectBlocks(item);
      while(drag)await new Promise(resolve=>setTimeout(resolve,40));
      if(!items.includes(item))return;
      sync();
      const fresh=found.filter(a=>!item.boxes.some(b=>duplicate(a,b)));
      if(fresh.length){
        item.historyStack.push({boxes:item.boxes.slice(),active:item.active});
        item.boxes.push(...fresh);
      }
      item.status='';
    }catch(error){console.error(error);item.status='Ошибка поиска'}
    finally{item.busy=false;render()}
  });
}
function removeItem(item){
  cancel();item.layer.remove();URL.revokeObjectURL(item.photo.src);
  items.splice(items.indexOf(item),1);
  if(current===item)select(items.at(-1));
  if(!W){manual=false;s=1;render()}else if(manual)render();else fit()
}
async function load(file){
  const photo=new Image();
  photo.src=URL.createObjectURL(file);
  try{
    await photo.decode();
    if(!photo.naturalWidth||!photo.naturalHeight)throw Error();
  }catch{URL.revokeObjectURL(photo.src);return false}
  cancel();
  photo.className='photo';photo.draggable=false;
  const layer=document.createElement('div'),title=document.createElement('div'),frames=document.createElement('div');
  layer.className='layer';title.className='dimensions';
  title.textContent=photo.naturalWidth+' × '+photo.naturalHeight+' пикс.';
  stage.append(layer);
  const total=document.createElement('div');
  total.className='total';
  total.innerHTML='<span></span><b></b><button title="Убрать изображение" aria-label="Убрать изображение">×</button>';
  layer.append(photo,frames,title,total);
  const item={layer,title,frames,photo,total,W:photo.naturalWidth,H:photo.naturalHeight,boxes:[],active:-1,historyStack:[]};
  total.ownerItem=item;
  total.title='Потяните, чтобы переместить изображение';
  if(manual){
    const d=extent();
    item.wx=d.right+Math.max(44,240/s);item.wy=d.top;
  }
  total.onclick=e=>{
    e.stopPropagation();
    if(drag)return;
    if(e.target.closest('button'))removeItem(item);
    else{select(item);render()}
  };
  items.push(item);select(item);fit();queueSearch(item);
  return true;
}
async function addFiles(files){
  let failed=0;
  for(const file of files)if(!await load(file))failed++;
  if(failed)alert('Не удалось открыть файлов — '+failed);
}
$('openFile').onclick=()=>$('file').click();

$('file').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
window.addEventListener('paste',e=>{
  if($('guide').open)return;
  const files=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'));
  if(files.length){e.preventDefault();addFiles(files)}
});
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();addFiles([...e.dataTransfer.files])};

$('detect').onclick=()=>queueSearch(current);
render();
