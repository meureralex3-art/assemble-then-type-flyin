// Corte vertical para Shorts: node short.js [inicio] [duracao] [fps] [--teste]
// Reaproveita o áudio de a-baleia-celeste.mp4 (mesma linha do tempo).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{
  const A=+(process.argv[2]||58),D=+(process.argv[3]||40),FPS=+(process.argv[4]||30),TEST=process.argv.includes('--teste');
  const W=1080,H=1920,dir=__dirname,tmp=fs.mkdtempSync('/tmp/short-');
  const css='<style>.player{width:100vw!important;height:100vh!important;aspect-ratio:auto!important;max-width:none!important}.vign{display:none!important}.subs{bottom:30%!important;left:6%!important;right:6%!important;transform:none!important;max-width:none!important;width:auto!important;font-size:52px!important;line-height:1.25!important;font-weight:800!important}.subs span{font-size:52px!important;padding:10px 22px!important;border-radius:14px!important}</style>';
  fs.writeFileSync(path.join(tmp,'page.html'),'<!doctype html><html><head><meta charset="utf-8">'+css+'</head><body>'+fs.readFileSync(path.join(dir,'index.html'),'utf8')+'</body></html>');
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.error('page:',e.message));
  await p.goto('file://'+tmp+'/page.html?render=1');
  await p.waitForFunction(()=>window.__narrReady&&window.__narrReady(),null,{timeout:60000});
  await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
  if(TEST){for(const t of [A,A+6,A+14,A+22,A+30,A+38]){await p.evaluate(t=>window.__frame(t),t);await p.screenshot({path:path.join(tmp,'t'+t+'.jpg'),type:'jpeg',quality:85});}console.log(tmp);await b.close();return;}
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-vf','crop=1080:1900:0:12,scale=1080:1920','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',path.join(tmp,'video.mp4')],{stdio:['pipe','inherit','inherit']});
  const N=Math.round(D*FPS),t0=Date.now();
  for(let i=0;i<N;i++){
    await p.evaluate(t=>window.__frame(t),A+i/FPS);
    const img=await p.screenshot({type:'jpeg',quality:92});
    if(!ff.stdin.write(img))await new Promise(r=>ff.stdin.once('drain',r));
    if(i%150===0)console.log(`quadro ${i}/${N}  ${((Date.now()-t0)/1000).toFixed(0)}s`);
  }
  ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();
  const out=path.join(dir,'corte-vertical-baleia.mp4');
  await new Promise((res,rej)=>spawn('ffmpeg',['-y','-loglevel','error','-i',path.join(tmp,'video.mp4'),'-ss',String(A),'-t',String(D),'-i',path.join(dir,'a-baleia-celeste.mp4'),
    '-map','0:v','-map','1:a','-c:v','copy','-af',`afade=t=in:d=0.4,afade=t=out:st=${D-1.2}:d=1.2`,'-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],{stdio:'inherit'}).on('close',c=>c?rej(c):res()));
  console.log('pronto:',out);
})();
