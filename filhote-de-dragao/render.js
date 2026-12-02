// Grava o filme em MP4: node render.js [largura] [fps]
// Requer Playwright (Chromium) e ffmpeg. Saída: o-filhote-de-dragao.mp4 nesta pasta.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{
  const W=+(process.argv[2]||1280),H=Math.round(W*9/16),FPS=+(process.argv[3]||30),SECS=+(process.argv[4]||128);
  const dir=__dirname,tmp=fs.mkdtempSync('/tmp/filhote-');
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+fs.readFileSync(path.join(dir,'index.html'),'utf8')+'</body></html>';
  fs.writeFileSync(path.join(tmp,'page.html'),html);
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.error('page:',e.message));
  await p.goto('file://'+tmp+'/page.html?render=1');
  await p.waitForFunction(()=>window.__narrReady&&window.__narrReady(),null,{timeout:60000});
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p',path.join(tmp,'video.mp4')],{stdio:['pipe','inherit','inherit']});
  const N=Math.round(SECS*FPS),t0=Date.now();
  for(let i=0;i<N;i++){
    await p.evaluate(t=>window.__frame(t),i/FPS);
    const img=await p.screenshot({type:'jpeg',quality:92});
    if(!ff.stdin.write(img))await new Promise(r=>ff.stdin.once('drain',r));
    if(i%150===0)console.log(`quadro ${i}/${N}  ${((Date.now()-t0)/1000).toFixed(0)}s`);
  }
  ff.stdin.end();await new Promise(r=>ff.on('close',r));
  const len=await p.evaluate(()=>window.__renderAudio());
  const parts=[];for(let o=0;o<len;o+=4e6)parts.push(Buffer.from(await p.evaluate(([o])=>window.__wavChunk(o,4e6),[o]),'base64'));
  fs.writeFileSync(path.join(tmp,'audio.wav'),Buffer.concat(parts));
  await b.close();
  const out=path.join(dir,'o-filhote-de-dragao.mp4');
  await new Promise((res,rej)=>spawn('ffmpeg',['-y','-loglevel','error','-i',path.join(tmp,'video.mp4'),'-i',path.join(tmp,'audio.wav'),'-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],{stdio:'inherit'}).on('close',c=>c?rej(c):res()));
  console.log('pronto:',out);
})();
