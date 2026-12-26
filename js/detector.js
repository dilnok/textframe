'use strict';

async function unpack(id){
  const base64=window.textAreaAssets[id];
  const bytes=typeof Uint8Array.fromBase64==='function'
    ? Uint8Array.fromBase64(base64)
    : Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
let detector;

async function detectBlocks({photo,W,H}){
  if(!detector){
    ort.env.wasm.numThreads=1;
    const wasmURL=URL.createObjectURL(new Blob([await unpack('runtime')],{type:'application/wasm'}));
    const moduleURL=URL.createObjectURL(new Blob([await unpack('loader')],{type:'text/javascript'}));
    ort.env.wasm.wasmPaths={mjs:moduleURL,wasm:wasmURL};
    try{detector=await ort.InferenceSession.create(await unpack('model'),{executionProviders:['wasm']})}
    finally{URL.revokeObjectURL(wasmURL);URL.revokeObjectURL(moduleURL)}
  }
  const ratio=Math.min(2,1280/Math.max(W,H));
  const dim=n=>32*Math.max(1,Math.round(n*ratio/32));
  const canvas=document.createElement('canvas'),w=canvas.width=dim(W),h=canvas.height=dim(H);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(photo,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data,n=w*h;
  const input=new Float32Array(3*n);
  for(let k=0;k<3;k++){
    const mean=[.485,.456,.406][k],std=[.229,.224,.225][k];
    for(let i=0;i<n;i++)input[k*n+i]=(pixels[i*4+2-k]/255-mean)/std;
  }
  const out=await detector.run({[detector.inputNames[0]]:new ort.Tensor('float32',input,[1,3,h,w])});
  const map=out[detector.outputNames[0]];
  return regions(map.data,map.dims.at(-1),map.dims.at(-2),W,H);
}

function regions(data,w,h,W,H){
  const queue=new Int32Array(w*h),lines=[];
  for(let start=0;start<data.length;start++){
    if(data[start]<.30)continue;
    let l=w,r=0,t=h,b=0,sum=data[start],count=1;
    data[start]=0;queue[0]=start;
    for(let j=0;j<count;j++){
      const i=queue[j],u=i%w,v=Math.floor(i/w);
      l=Math.min(l,u);r=Math.max(r,u+1);t=Math.min(t,v);b=Math.max(b,v+1);
      for(let yy=Math.max(0,v-1);yy<=Math.min(v+1,h-1);yy++){
        for(let xx=Math.max(0,u-1);xx<=Math.min(u+1,w-1);xx++){
          const idx=yy*w+xx;
          if(data[idx]>=.30){sum+=data[idx];data[idx]=0;queue[count++]=idx}
        }
      }
    }
    if(count<6||sum/count<.56||Math.min(r-l,b-t)<2)continue;
    const pad=.75*(r-l)*(b-t)/(r-l+b-t);
    lines.push({l:l-pad,r:r+pad,t:t-pad,b:b+pad});
  }

  const groups=[];
  for(const a of lines.sort((a,b)=>a.t-b.t)){
    let best=null,score=Infinity;
    for(const g of groups){
      const p=g.last,ah=a.b-a.t,ph=p.b-p.t,m=Math.min(ah,ph);
      if(Math.max(ah,ph)>1.65*m)continue;
      const dx=Math.max(a.l,p.l)-Math.min(a.r,p.r),dy=a.t-p.b;
      const inline=dy<-.55*m&&dx<.8*m;
      const stacked=dy>=-.55*m&&dy<.55*m&&-dx>.48*Math.min(a.r-a.l,p.r-p.l);
      if(!inline&&!stacked)continue;
      const distance=Math.max(0,dy)+Math.max(0,dx)+.05*Math.abs(p.l-a.l);
      if(distance<score){best=g;score=distance}
    }
    if(!best)groups.push({...a,last:a});
    else{
      best.last=a;
      best.l=Math.min(best.l,a.l);best.r=Math.max(best.r,a.r);
      best.t=Math.min(best.t,a.t);best.b=Math.max(best.b,a.b);
    }
  }
  return groups.map(a=>({l:Math.max(0,Math.floor(a.l*W/w)),r:Math.min(W,Math.ceil(a.r*W/w)),t:Math.max(0,Math.floor(a.t*H/h)),b:Math.min(H,Math.ceil(a.b*H/h))}));
}
function duplicate(a,b){
  const overlap=Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));
  return overlap>.8*Math.max((a.r-a.l)*(a.b-a.t),(b.r-b.l)*(b.b-b.t));
}
