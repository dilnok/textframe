'use strict';
(()=>{
  function poster(){
    const c=document.createElement('canvas');
    c.width=1000;
    c.height=640;
  const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,640);sky.addColorStop(0,'#ffded0');sky.addColorStop(.7,'#ff9867');sky.addColorStop(1,'#ff5949');
  g.fillStyle=sky;g.fillRect(0,0,1000,640);
  g.fillStyle='#ffefab';g.beginPath();g.arc(756,254,157,0,Math.PI*2);g.fill();
  for(let j=0;j<5;j++){
   g.fillStyle=['#e97054','#bf4552','#8a3853','#442953','#1c193e'][j];
   g.beginPath();g.moveTo(0,640);
   for(let i=0;i<=1000;i++)g.lineTo(i,327+j*57+50*Math.sin(i/190+j*.84)+17*Math.sin(i/56+j)+5*Math.cos(i/18)+2*Math.sin(i/5)-Math.max(0,i-500)*.20);
   g.lineTo(1000,640);g.fill()
  }
  let seed=1;for(let i=0;i<85000;i++){seed=seed*16807%2147483647;g.fillStyle=i%2?'#ffffff19':'#23003210';g.fillRect(seed%1000,Math.floor(seed/1000)%640,1.3,1.3)}
  const label=(t,f,u,v,color='#261b40')=>{g.fillStyle=color;g.font=f+'px Arial';g.fillText(t,u,v)};
  label('ФЕСТИВАЛЬ МУЗЫКИ','bold 23',65,86);
  label('НА ВЫСОТЕ','bold 78',60,212);
  label('12—14 ИЮЛЯ','bold 34',64,580,'#fff2dc');
    return c;
  }
  $('example').onclick=async()=>{
    $('example').disabled=true;
    try{
      const blob=await new Promise(resolve=>poster().toBlob(resolve));
      if(blob&&!items.length)await addFiles([blob]);
    }finally{$('example').disabled=false}
  };
  const guide=$('guide'),hint=$('hint');
  function dismiss(){
    hint.hidden=true;
    $('dropHint').hidden=false;
  }
  $('dropHint').hidden=true;
  $('dismiss').onclick=dismiss;
  $('choose').onclick=()=>$('file').click();
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!guide.open&&!W&&!hint.hidden)dismiss();
  });
  stage.onclick=e=>{
    if(W||e.target.closest('#hint,footer'))return;
    if(!hint.hidden)dismiss();
    else $('file').click();
  };
  $('help').onclick=()=>guide.showModal();
  guide.onclick=e=>{
    if(e.target===guide){
      const r=guide.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();
    }
  };
  guide.onclose=()=>$('help').blur();
})();
