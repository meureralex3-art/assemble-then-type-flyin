// Corte vertical para Shorts, com um ou mais trechos emendados:
//   node short.js 48-61.4 71.2-97.8 [--teste]
// Reaproveita o áudio de o-filhote-de-dragao.mp4 (mesma linha do tempo).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
const run=(cmd,args)=>new Promise((res,rej)=>spawn(cmd,args,{stdio:'inherit'}).on('close',c=>c?rej(new Error(cmd+' '+c)):res()));
(async()=>{
  const TEST=process.argv.includes('--teste');
  const RANGES=process.argv.slice(2).filter(a=>/^[\d.]+-[\d.]+$/.test(a)).map(a=>a.split('-').map(Number));
  const FPS=30,W=1080,H=1920,dir=__dirname,tmp=fs.mkdtempSync('/tmp/short-');
  const css='<style>.player{width:100vw!important;height:100vh!important;aspect-ratio:auto!important;max-width:none!important}.vign{display:none!important}'+
    '.subs{bottom:30%!important;left:6%!important;right:6%!important;transform:none!important;max-width:none!important;width:auto!important;font-size:52px!important;line-height:1.25!important;font-weight:800!important}.subs span{font-size:52px!important;padding:10px 22px!important;border-radius:14px!important}</style>';
  fs.writeFileSync(path.join(tmp,'page.html'),'<!doctype html><html><head><meta charset="utf-8">'+css+'</head><body>'+fs.readFileSync(path.join(dir,'index.html'),'utf8')+'</body></html>');
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.error('page:',e.message));
  await p.goto('file://'+tmp+'/page.html?render=1');
  await p.waitForFunction(()=>window.__narrReady&&window.__narrReady(),null,{timeout:60000});
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
  let last=0;const parts=[];
  for(const [A,B] of RANGES){
    // aquece o estado do mundo (cratera, partículas) antes de gravar o trecho
    for(let x=Math.max(last,A-3);x<A;x+=1/FPS)await p.evaluate(x=>window.__frame(x),x);
    if(TEST){for(const t of [A,(A+B)/2,B-.1]){await p.evaluate(t=>window.__frame(t),t);await p.screenshot({path:path.join(tmp,'t'+t.toFixed(1)+'.jpg'),type:'jpeg',quality:85});}last=B;continue;}
    const part=path.join(tmp,'v'+parts.length+'.mp4');parts.push(part);
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-vf','crop=1080:1900:0:12,scale=1080:1920','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',part],{stdio:['pipe','inherit','inherit']});
    const N=Math.round((B-A)*FPS);
    for(let i=0;i<N;i++){await p.evaluate(t=>window.__frame(t),A+i/FPS);const img=await p.screenshot({type:'jpeg',quality:92});
      if(!ff.stdin.write(img))await new Promise(r=>ff.stdin.once('drain',r));if(i%150===0)console.log(`trecho ${A}-${B}: quadro ${i}/${N}`);}
    ff.stdin.end();await new Promise(r=>ff.on('close',r));last=B;
  }
  await b.close();
  if(TEST){console.log(tmp);return;}
  const full=path.join(dir,'o-filhote-de-dragao.mp4'),out=path.join(dir,'corte-vertical-filhote.mp4');
  const args=['-y','-loglevel','error'];parts.forEach(v=>args.push('-i',v));args.push('-i',full);
  const ai=parts.length;let fc='';
  RANGES.forEach(([A,B],i)=>{const d=(B-A).toFixed(3);fc+=`[${ai}:a]atrim=${A}:${B},asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=${(B-A-.15).toFixed(3)}:d=0.15[a${i}];`;});
  fc+=parts.map((_,i)=>`[${i}:v][a${i}]`).join('')+`concat=n=${parts.length}:v=1:a=1[v][a]`;
  args.push('-filter_complex',fc,'-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',out);
  await run('ffmpeg',args);console.log('pronto:',out);
})();
