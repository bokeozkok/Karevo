'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const ns = 'http://www.w3.org/2000/svg';
  const bytes = new TextEncoder();
  let storage;
  try { storage=window.localStorage; } catch {}
  const locale=signalI18n.localizer(document,navigator,storage);
  const t=locale.t;
  const zoomNumber=n=>Number(n).toLocaleString(locale.lang()==='tr'?'tr-TR':'en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'×';
  function showZoom(value){
    const slider=$('zoom'),floor=Number(slider.min),ceil=Number(slider.max);
    const position=ceil>floor?Math.max(0,Math.min(100,(Number(value)-floor)*100/(ceil-floor))):0;
    slider.style.setProperty('--zoom-fill',position+'%');
    const ratio=zoomNumber(value);
    slider.setAttribute('aria-valuetext',ratio);
    $('zoom-value').textContent=ratio;
  }
  const label=(key,params)=>()=>t(key,typeof params==='function'?params():params);
  const uxError=(key,params)=>Object.assign(new Error(key),{uxParams:params});
  const messages=new Map();
  locale.apply();
  $('language-choice').value=locale.mode();
  const autoOpenKey = 'signal-studio:auto-open-websites';
  const autoOpen = $('auto-open');
  try { autoOpen.checked = localStorage.getItem(autoOpenKey) === '1'; } catch {}
  autoOpen.addEventListener('change',()=>{
    try {
      localStorage.setItem(autoOpenKey,autoOpen.checked?'1':'0');
      setMessage('settings-status');
    } catch {
      setMessage('settings-status','This browser cannot save the setting. It applies until the page closes.',true);
    }
  });
  const describe = value => signalResultActions.describe(value,signalWebsiteTarget);
  const canPersist = ({value}) => !describe(value).sensitive;
  const historyLog=signalScanLog.createHistory({storage,canPersist});
  const batchLog=signalScanLog.createBatch({});
  let batchMode=false,logView='history',clearArmed=false,menuResume=false,resultAction=null;
  let cameraTrack=null,cameraSettings={},zoomTimer=0,zoomBusy=false,zoomPending=null,torchBusy=false;
  $('save-history').checked=historyLog.isEnabled();
  $('save-history').addEventListener('change',()=>{
    if(!historyLog.setEnabled($('save-history').checked))setMessage('settings-status','Could not save this preference on this device.',true);
    else setMessage('settings-status');
    $('save-history').checked=historyLog.isEnabled();
  });
  function showPreferences(show){
    $('scanner-prefs').hidden=!show;
    $('menu-preferences').setAttribute('aria-expanded',String(show));
  }
  for(const id of ['settings-button','camera-menu'])$(id).addEventListener('click',()=>{
    menuResume=Boolean(media);
    showPreferences(false);
    $('settings').showModal();
  });
  $('menu-preferences').addEventListener('click',()=>showPreferences($('scanner-prefs').hidden));
  $('close-menu').addEventListener('click',()=>$('settings').close());
  $('menu-scan').addEventListener('click',()=>{menuResume=false;$('settings').close();setBatch(false);toggle('scan');startCamera();});
  $('menu-generate').addEventListener('click',()=>{menuResume=false;$('settings').close();toggle('make',true);});
  $('menu-batch').addEventListener('click',()=>{
    menuResume=false;$('settings').close();
    setBatch(true);toggle('scan');
    if(!media)startCamera();
    else setMessage('camera-feedback',label('{total} · Auto-open off',()=>({total:batchText()})));
  });
  $('menu-history').addEventListener('click',()=>{menuResume=false;$('settings').close();openLog('history');});
  $('settings').addEventListener('close',()=>{
    const resume=menuResume;menuResume=false;
    if(resume&&active==='scan'&&!media)startCamera();
  });
  const formats = {
    QR_CODE:{label:'QR code',field:'Text or link',help:'Paste a link or enter plain text.',sample:'https://dnzworks.com',max:1200},
    CODE_128:{label:'Code 128',field:'Barcode value',help:'Use up to 48 printable English letters, numbers, spaces, or symbols.',sample:'SIGNAL-123456',max:48,encoder:'CODE128'},
    EAN_13:{label:'EAN-13',field:'Barcode digits',help:'Enter 12 digits to calculate the check digit, or 13 digits to validate it.',sample:'4006381333931',max:13,encoder:'EAN13'},
    UPC_A:{label:'UPC-A',field:'Barcode digits',help:'Enter 11 digits to calculate the check digit, or 12 digits to validate it.',sample:'036000291452',max:12,encoder:'UPC'}
  };
  let generated = null;
  let readResult = null;
  let reader = null;
  let media = null;
  let request = 0;
  let timer = 0;
  let loadingPhoto = 0;
  let active = 'scan';
  const video = $('video');
  const canvas = document.createElement('canvas');
  const photoCanvas = document.createElement('canvas');
  function setMessage(id, text='', isError=false) {
    const node = $(id);
    node.hidden = !text;
    node.classList.toggle('error',isError);
    if(text)messages.set(id,text);else messages.delete(id);
    node.textContent = typeof text==='function'?text():t(text);
  }
  function svgNode(name, attrs={}) {
    const element = document.createElementNS(ns,name);
    for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,String(value));
    return element;
  }
  function checkDigit(body) {
    let sum=0, weight=3;
    for (let i=body.length-1;i>=0;i--){sum+=Number(body[i])*weight;weight=4-weight;}
    return String((10-sum%10)%10);
  }
  function normalise(kind, input) {
    if (!input.trim()) throw new Error('Enter something to encode first.');
    if (kind==='QR_CODE') {
      if (bytes.encode(input).length>formats[kind].max) throw new Error('Use 1,200 bytes or fewer for a QR code.');
      return input;
    }
    if (kind==='CODE_128') {
      if(!/^[\x20-\x7e]+$/.test(input)) throw new Error('Code 128 here uses printable ASCII characters only.');
      if(input.length>48) throw new Error('Use 48 characters or fewer for Code 128.');
      return input;
    }
    const v=input.trim();
    const n=formats[kind].max;
    if(!/^\d+$/.test(v)||!([n-1,n].includes(v.length))) throw uxError('Enter {short} or {long} digits, without spaces or dashes.',{short:n-1,long:n});
    const base=v.slice(0,n-1);
    const digit=checkDigit(base);
    if(v.length===n && v.at(-1)!==digit) throw uxError('Invalid check digit. The last digit should be {digit}.',{digit});
    return base+digit;
  }
  function emptyOutput() {
    generated=null;
    $('symbol').replaceChildren();
    $('symbol').hidden=true;
    $('empty').hidden=false;
    $('download-png').disabled=true;
    $('download-svg').disabled=true;
    $('share-png').disabled=true;
  }
  function updateInput() {
    const kind=$('format').value, spec=formats[kind], field=$('data');
    $('input-help').textContent=t(spec.help);
    document.querySelector('label[for="data"]').textContent=t(spec.field);
    field.placeholder=(kind==='QR_CODE'?'https://example.com':spec.sample);
    field.inputMode=kind==='EAN_13'||kind==='UPC_A'?'numeric':'text';
    const n=kind==='QR_CODE'?bytes.encode(field.value).length:field.value.length;
    $('counter').textContent=kind==='QR_CODE'?t('{count} bytes',{count:n}):n+' / '+spec.max;
    $('badge').textContent=t(spec.label).toLocaleUpperCase(locale.lang());
  }
  function toggleQrFields(){
    const qr=$('format').value==='QR_CODE', kind=qr?$('qr-type').value:'text';
    $('qr-picker').hidden=!qr;
    $('text-fields').hidden=kind!=='text';
    $('wifi-fields').hidden=kind!=='wifi';
    for(const type of ['contact','email','sms','phone','location'])$(type+'-fields').hidden=kind!==type;
    $('wifi-password-field').hidden=$('wifi-encryption').value==='nopass';
  }
  function generatorInput(){
    if($('format').value!=='QR_CODE')return $('data').value;
    if($('qr-type').value==='wifi')return signalQrPayload.wifi({
      ssid:$('wifi-ssid').value,password:$('wifi-password').value,
      encryption:$('wifi-encryption').value,hidden:$('wifi-hidden').checked
    });
    if($('qr-type').value==='contact')return signalQrPayload.contact({
      name:$('contact-name').value,phone:$('contact-phone').value,email:$('contact-email').value
    });
    const v=id=>$(id).value;
    switch(v('qr-type')){
      case 'email':return signalQrPayload.email({address:v('qr-email'),subject:v('email-subject'),body:v('email-body')});
      case 'sms':return signalQrPayload.sms({number:v('sms-number'),body:v('sms-body')});
      case 'phone':return signalQrPayload.phone({number:v('qr-phone')});
      case 'location':return signalQrPayload.location({latitude:v('latitude'),longitude:v('longitude')});
      default:return v('data');
    }
  }

  function qr(value) {
    if(typeof qrcode!=='function') throw new Error('The generator did not load. Reload this page and try again.');
    qrcode.stringToBytes = s => Array.from(bytes.encode(s));
    const code=qrcode(0,'M'); code.addData(value,'Byte'); code.make();
    const size=code.getModuleCount(), q=4, dim=size+q*2, img=dim*16;
    const svg=svgNode('svg',{class:'qr',width:img,height:img,viewBox:'0 0 '+dim+' '+dim,'shape-rendering':'crispEdges'});
    svg.append(svgNode('rect',{width:dim,height:dim,fill:'#fff'}));
    let path='';
    for(let y=0;y<size;y++){
      for(let x=0;x<size;x++){
        if(code.isDark(y,x)){
          const start=x;
          while(x+1<size&&code.isDark(y,x+1))x++;
          const run=x-start+1;
          path+='M'+(start+q)+' '+(y+q)+'h'+run+'v1h-'+run+'z';
        }
      }
    }
    svg.append(svgNode('path',{d:path,fill:'#111'}));
    return svg;
  }
  function barcode(kind,value) {
    if(typeof JsBarcode!=='function') throw new Error('The generator did not load. Reload this page and try again.');
    const svg=svgNode('svg');
    JsBarcode(svg,value,{format:formats[kind].encoder,width:4,height:128,margin:44,marginTop:24,marginBottom:19,fontSize:22,fontOptions:'bold',lineColor:'#111',background:'#fff',displayValue:true});
    return svg;
  }
  function generate(e) {
    if(e)e.preventDefault();
    emptyOutput(); setMessage('make-message');
    try{
      const kind=$('format').value, input=generatorInput(), value=normalise(kind,input);
      const svg=kind==='QR_CODE'?qr(value):barcode(kind,value);
      svg.setAttribute('role','img');
      svg.setAttribute('aria-label',t('{label} image',{label:t(formats[kind].label)}));
      $('symbol').replaceChildren(svg);
      $('symbol').hidden=false; $('empty').hidden=true;
      generated={svg,kind,value};
      $('download-png').disabled=false; $('download-svg').disabled=false; $('share-png').disabled=false;
      const added=(kind==='EAN_13'||kind==='UPC_A')&&value!==input.trim();
      setMessage('make-message',added?label('Code ready. Added check digit {digit}.',{digit:value.at(-1)}):'Code ready to download.');
    }catch(err){setMessage('make-message',label(err?.message||'Could not generate a code.',err?.uxParams),true);}
  }
  function serialize(svg) {
    return new XMLSerializer().serializeToString(svg);
  }
  function save(blob, filename) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url;a.download=filename;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function readImage(src) {
    return new Promise((res,rej)=>{
      const img=new Image();
      img.onload=()=>res(img); img.onerror=()=>rej(new Error('This image could not be opened. Try a PNG or JPEG.'));
      img.src=src;
    });
  }
  async function makePng(blob) {
    const url=URL.createObjectURL(blob);
    try{
      const im=await readImage(url),out=document.createElement('canvas');
      out.width=im.naturalWidth;out.height=im.naturalHeight;
      const c=out.getContext('2d');
      c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height);c.drawImage(im,0,0);
      const img=await new Promise(res=>out.toBlob(res,'image/png'));
      if(!img)throw new Error('PNG export failed.');
      return img;
    }finally{URL.revokeObjectURL(url);}
  }
  async function download(png,share=false) {
    if(!generated)return;
    const {svg,kind}=generated;
    const blob=new Blob([serialize(svg)],{type:'image/svg+xml;charset=utf-8'});
    const filename='signal-'+kind.toLowerCase().replaceAll('_','-');
    if(!png){save(blob,filename+'.svg');return;}
    try{
      const img=await makePng(blob);
      if(share&&typeof navigator.share==='function'&&typeof File==='function'){
        const data={files:[new File([img],filename+'.png',{type:'image/png'})]};
        try { if(navigator.canShare?.(data)){await navigator.share(data);return;} }
        catch(err){if(err?.name==='AbortError')return;}
      }
      save(img,filename+'.png');
      if(share)setMessage('make-message','PNG saved. Share it from your downloads.');
    }catch{setMessage('make-message','PNG export failed. Try saving the SVG instead.',true);}
  }
  function decoder() {
    if(!reader)reader=signalScanFormats.createReader(globalThis.ZXing);
    return reader;
  }
  function decodePixels(pixelContext,w,h,invert,allowPureQR,live) {
    const codeReader=decoder(), Z=globalThis.ZXing;
    const raw=pixelContext.getImageData(0,0,w,h).data;
    const luminance=new Uint8ClampedArray(w*h);
    for(let i=0,j=0;i<raw.length;i+=4,j++) {
      const value=(raw[i]+2*raw[i+1]+raw[i+2])>>2;
      const alpha=raw[i+3];
      const grey=alpha===255?value:255-((255-value)*alpha/255);
      luminance[j]=invert?255-grey:grey;
    }
    return live ? signalScanFormats.decodeCameraLuminance(Z,codeReader,luminance,w,h)
      : signalScanFormats.decodeLuminance(Z,codeReader,luminance,w,h,allowPureQR);
  }
  function drawAndDecode(source,sourceW,sourceH,target,limit,turn=0,invert=false,allowPureQR=false,live=false) {
    const ratio=Math.min(1,limit/Math.max(sourceW,sourceH));
    const w=Math.max(1,Math.round(sourceW*ratio)),h=Math.max(1,Math.round(sourceH*ratio));
    const swap=turn===1;
    target.width=swap?h:w; target.height=swap?w:h;
    const g=target.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#fff';g.fillRect(0,0,target.width,target.height);
    if(swap){g.translate(h,0);g.rotate(Math.PI/2);}
    g.drawImage(source,0,0,w,h);
    return decodePixels(g,target.width,target.height,invert,allowPureQR,live);
  }
  const labelFor=kind=>t(signalScanFormats.labels[kind]||formats[kind]?.label||String(kind).replaceAll('_',' '));
  const normalResult=result=>result.kind==='EAN_13'&&/^0\d{12}$/.test(result.value)?{kind:'UPC_A',value:result.value.slice(1)}:result;
  function clearScan() {
    resultAction=null;readResult=null;
    for(const id of ['rescan-link','save-contact','scan-value','decoded-content','scan-badge','result-host','copy-message','sms-message-text','raw-copy-value'])$(id).hidden=true;
    $('scan-value').textContent='';$('sms-message-text').textContent='';$('scan-output').hidden=true;
    $('raw-copy-value').value='';
    $('copy').disabled=true;$('share-result').disabled=true;
    for(const id of ['decoded-link','open-link']){
      $(id).hidden=true;$(id).removeAttribute('href');
    }
    $('decoded-link').textContent='';
    $('result-host').textContent='';
  }
  function showDecoded(result,{navigate=true}={}) {
    readResult=result;
    resultAction=describe(result.value);
    const website=resultAction.type==='website';
    const tag={website:'Website',phone:'Phone',location:'Location',contact:'Contact',wifi:'Wi-Fi',email:'Email',sms:'SMS'}[resultAction.type];
    $('scan-badge').textContent=(tag?t(tag):labelFor(result.kind)).toLocaleUpperCase(locale.lang());
    $('scan-badge').hidden=false;
    $('scan-value').textContent=resultAction.type==='sms'&&resultAction.recipientHref?resultAction.recipientHref.slice(4):resultAction.display??result.value;
    $('sms-message-text').textContent=resultAction.type==='sms'?(resultAction.body||''):'';
    $('sms-message-text').hidden=!$('sms-message-text').textContent;
    $('scan-value').hidden=website;
    $('decoded-content').hidden=false;$('scan-output').hidden=false;$('copy').disabled=false;$('share-result').disabled=false;
    if(resultAction.href){
      const open=$('open-link');
      const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform||'')&&navigator.maxTouchPoints>1);
      open.href=resultAction.type==='sms'&&appleMobile?resultAction.recipientHref:resultAction.href;
      open.textContent=t(resultAction.label);
      open.target=['phone','email','sms'].includes(resultAction.type)?'_self':'_blank';open.hidden=false;
      if(website){
        const host=new URL(resultAction.href).host;
        $('result-host').textContent=host;
        $('result-host').hidden=!host;
        $('decoded-link').textContent=resultAction.href;
        $('decoded-link').href=resultAction.href;$('decoded-link').hidden=false;
      }
    }
    $('save-contact').hidden=!resultAction.download;
    $('copy-message').hidden=!(resultAction.type==='sms'&&resultAction.body);
    $('rescan-link').hidden=false;
    $('start-label').textContent=t('Scan again');
    setMessage('scan-message');
    if(navigate&&website&&autoOpen.checked&&!batchMode){
      try { window.location.assign(resultAction.href); }
      catch { setMessage('scan-message','Could not open automatically. Use Open link.',true); }
    }
  }
  const batchText=()=>{const n=batchLog.list().length;return t(n===1?'{count} scan':'{count} scans',{count:n});};
  function setBatch(enabled){
    batchMode=enabled;$('batch-strip').hidden=!enabled;$('scan').classList.toggle('is-batch',enabled);
    $('show-batch').hidden=false;$('batch-count').textContent=batchText();
    $('review-batch-menu').hidden=!(enabled||batchLog.list().length);
    $('menu-batch').textContent=t('Scan multiple');
  }
  function registerScan(result){
    result=normalResult(result);
    const allowed=canPersist(result);
    if(batchMode){
      const saved=allowed?batchLog.add(result):{status:'skipped'};
      if(saved.status==='added')historyLog.add(result);
      const info=({added:label('{total} · Keep scanning',()=>({total:batchText()})),
        duplicate:label('Already in this batch · {total}',()=>({total:batchText()})),
        skipped:label('Sensitive code not added · {total}',()=>({total:batchText()})),
        full:'Batch full · Export or clear it'})[saved.status]||batchText;
      $('batch-count').textContent=batchText();
      setMessage('camera-feedback',info);
      return {result,info};
    }
    if(allowed)historyLog.add(result);
    return {result};
  }
  function openLog(view) {
    logView=view;clearArmed=false;
    if(media||$('start-camera').disabled)stopCamera();
    renderLog();
    if(!$('scan-log').open)$('scan-log').showModal();
  }
  const currentLog=()=>logView==='batch'?batchLog:historyLog;
  function renderLog(){
    const log=currentLog(),entries=log.list(),isBatch=logView==='batch';
    $('log-title').textContent=t(isBatch?'Current batch':'Scan history');
    $('log-summary').textContent=isBatch
      ? t('{total} in this session. Duplicate and sensitive codes are excluded.',{total:batchText()})
      : t(historyLog.isEnabled()?'Saved only on this device. Sensitive content is excluded.':'History is off. You can turn it on in Menu → Settings.');
    $('log-list').replaceChildren();
    for(const entry of entries){
      const li=document.createElement('li'),detail=document.createElement('div'),stamp=document.createElement('time'),value=document.createElement('span'),remove=document.createElement('button');
      stamp.dateTime=entry.scannedAt;
      stamp.textContent=labelFor(entry.kind)+' · '+new Date(entry.scannedAt).toLocaleString(locale.lang()==='tr'?'tr-TR':'en-US');
      value.textContent=entry.value;
      remove.type='button';remove.className='quiet';remove.textContent=t('Delete');
      remove.addEventListener('click',()=>{clearArmed=false;const ok=log.remove(entry.id);renderLog();setMessage('log-message',ok===false?'Could not save this change on your device.':'Scan deleted.',ok===false);});
      detail.append(stamp,value);li.append(detail,remove);$('log-list').append(li);
    }
    $('export-log').disabled=entries.length===0;$('clear-log').disabled=entries.length===0;
    $('clear-log').textContent=t(clearArmed?'Yes, clear all':'Clear all');
    $('cancel-clear-log').hidden=!clearArmed;
    $('batch-count').textContent=batchText();
    $('review-batch-menu').hidden=!(batchMode||batchLog.list().length);
    setMessage('log-message',clearArmed?'Delete all scans in this list?':'');
  }
  $('show-batch').addEventListener('click',()=>openLog('batch'));
  $('leave-batch').addEventListener('click',()=>{setBatch(false);openLog('batch');});
  $('close-log').addEventListener('click',()=>$('scan-log').close());
  $('export-log').addEventListener('click',()=>save(new Blob([signalScanLog.toCSV(currentLog().list())],{type:'text/csv;charset=utf-8'}),logView==='batch'?'signal-batch.csv':'signal-history.csv'));
  $('clear-log').addEventListener('click',()=>{
    if(!clearArmed){clearArmed=true;renderLog();return;}
    clearArmed=false;const ok=currentLog().clear();renderLog();
    setMessage('log-message',ok===false?'Could not save this change on your device.':'Scans cleared.',ok===false);
  });
  $('cancel-clear-log').addEventListener('click',()=>{clearArmed=false;renderLog();});
  function revealResult(){
    const control=!$('open-link').hidden?$('open-link'):!$('save-contact').hidden?$('save-contact'):$('copy');
    control.focus({preventScroll:true});
    $('scan-value').closest('.output').scrollIntoView({block:'nearest'});
  }
  function bindCameraControls(track){
    cameraTrack=track;cameraSettings={};
    let cap={};try{cap=track?.getCapabilities?.()||{};}catch{}
    const z=cap.zoom,zoom=Boolean(z&&Number.isFinite(z.min)&&Number.isFinite(z.max)&&z.max>z.min);
    const torch=Boolean(cap.torch===true||(Array.isArray(cap.torch)&&cap.torch.includes(true)));
    $('torch').hidden=!torch;$('torch').setAttribute('aria-pressed','false');
    $('zoom-control').hidden=!zoom;
    if(zoom){
      const input=$('zoom');input.min=z.min;input.max=z.max;input.step=Number.isFinite(z.step)&&z.step>0?z.step:'any';
      input.value=track.getSettings?.().zoom??z.min;showZoom(input.value);
    }
  }
  async function applyCamera(value){
    const track=cameraTrack;
    if(!track) return false;
    try {
      await track.applyConstraints({advanced:[value]});
      if(track!==cameraTrack)return false;
      const actual=track.getSettings?.()||{};
      if('zoom' in value&&Number.isFinite(actual.zoom)&&Math.abs(actual.zoom-value.zoom)>.15)return false;
      if('torch' in value&&typeof actual.torch==='boolean'&&actual.torch!==value.torch)return false;
      cameraSettings={...cameraSettings,...value};return true;
    }catch{return false;}
  }
  $('torch').addEventListener('click',async()=>{
    if(torchBusy||zoomBusy||!cameraTrack)return;
    const track=cameraTrack,next=!Boolean(cameraSettings.torch);torchBusy=true;
    const ok=await applyCamera({...cameraSettings,torch:next});torchBusy=false;
    if(track!==cameraTrack)return;
    if(ok)$('torch').setAttribute('aria-pressed',String(next));
    else setMessage('camera-feedback','Torch not available on this camera.',true);
    if(zoomPending!==null)setZoom();
  });
  async function setZoom(){
    if(!cameraTrack||zoomBusy||torchBusy||zoomPending===null)return;
    const track=cameraTrack,next=zoomPending;zoomPending=null;zoomBusy=true;
    const ok=await applyCamera({...cameraSettings,zoom:next});zoomBusy=false;
    if(track!==cameraTrack)return;
    if(!ok){
      const actual=track.getSettings?.().zoom??cameraSettings.zoom??Number($('zoom').min);
      if(zoomPending===null){$('zoom').value=actual;showZoom($('zoom').value);}
      setMessage('camera-feedback','Zoom not available at this setting.',true);
    }
    if(zoomPending!==null)setZoom();
  }
  $('zoom').addEventListener('input',()=>{
    zoomPending=Number($('zoom').value);showZoom(zoomPending);
    clearTimeout(zoomTimer);zoomTimer=setTimeout(setZoom,75);
  });
  function stopCamera(tell=false) {
    request++;
    cameraTrack=null;zoomPending=null;clearTimeout(zoomTimer);
    $('torch').hidden=true;$('zoom-control').hidden=true;setMessage('camera-feedback');
    clearTimeout(timer);timer=0;
    if(media){media.getTracks().forEach(t=>t.stop());media=null;}
    video.srcObject=null;
    $('camera').hidden=true;$('start-camera').disabled=false;
    canvas.width=canvas.height=1;
    if(tell)setMessage('scan-message');
  }
  async function startCamera(automatic=false) {
    if(document.hidden||active!=='scan'||media||$('start-camera').disabled)return;
    clearScan(); setMessage('scan-message');
    $('start-label').textContent=t('Start camera');
    if(!navigator.mediaDevices?.getUserMedia){
      setMessage('scan-message','Camera unavailable here. Choose a photo.',true);return;
    }
    const token=++request; loadingPhoto++;startCamera.lastBatchKey=null;
    $('start-camera').disabled=true;
    setMessage('scan-message','Waiting for camera permission…');
    try{
      decoder();
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
      if(token!==request||active!=='scan'){stream.getTracks().forEach(t=>t.stop());return;}
      media=stream;video.srcObject=stream;
      $('camera').hidden=false;
      await video.play();
      if(token!==request||!media)return;
      bindCameraControls(stream.getVideoTracks()[0]);
      if(['start-camera','scan-tab'].includes(document.activeElement?.id))$('camera-menu').focus({preventScroll:true});
      if(batchMode)setMessage('camera-feedback',label('{total} · Auto-open off',()=>({total:batchText()})));
      setMessage('scan-message');
      let frames=0;
      const frame=()=>{
        if(token!==request||!media)return;
        try{
          if(video.readyState>=2&&video.videoWidth){
            const result=drawAndDecode(video,video.videoWidth,video.videoHeight,canvas,1050,frames++%6===5?1:0,false,false,true);
            if(result&&!$('settings').open){
              if(batchMode){
                const key=result.kind+'\0'+result.value;
                if(key!==startCamera.lastBatchKey){startCamera.lastBatchKey=key;registerScan(result);}
              }else{
                stopCamera();showDecoded(registerScan(result).result);revealResult();return;
              }
            }else if(!result&&batchMode)startCamera.lastBatchKey=null;
          }
          timer=setTimeout(frame,245);
        }catch{stopCamera();setMessage('scan-message','Could not read from the camera. Choose an image instead.',true);}
      };
      frame();
    }catch(err){
      if(token!==request)return;
      stopCamera();
      const known=['NotAllowedError','SecurityError'].includes(err?.name);
      setMessage('scan-message',known?(automatic?'Tap Start camera or choose a photo.':'Allow camera access or choose a photo.'):(err?.name==='NotFoundError'?'No camera found. You can still choose a photo.':'Camera unavailable. Choose a photo.'),true);
    }
  }
  async function scanPhoto(file) {
    stopCamera(); clearScan();
    const token=++loadingPhoto;
    if(!file)return;
    if(file.size>25*1024*1024){setMessage('scan-message','Choose an image smaller than 25 MB.',true);return;}
    setMessage('scan-message','Checking the image…');
    const objectURL=URL.createObjectURL(file);
    try{
      const im=await readImage(objectURL);
      if(token!==loadingPhoto||active!=='scan')return;
      const w=im.naturalWidth,h=im.naturalHeight;
      const attempts=[[1800,0,false],[1800,1,false],[1800,0,true],[1800,1,true],[2800,0,false],[2800,1,false]];
      let result=null;
      for(const [limit,turn,invert] of attempts){
        result=drawAndDecode(im,w,h,photoCanvas,limit,turn,invert,true);
        if(result)break;
      }
      if(result){const scan=registerScan(result);showDecoded(scan.result);if(scan.info)setMessage('scan-message',scan.info);revealResult();}
      else setMessage('scan-message','No supported code found. Try a sharper image, crop around the code but leave a little margin, or use a better-lit photo.',true);
    }catch(err){if(token===loadingPhoto)setMessage('scan-message',err?.message||'This image could not be read.',true);}
    finally{URL.revokeObjectURL(objectURL);photoCanvas.width=photoCanvas.height=1;}
  }
  async function copyValue(result){
    if(result!==readResult)return false;
    try{await navigator.clipboard.writeText(result.value);return true;}
    catch{
      if(result!==readResult)return false;
      const displayed=$('scan-value');
      if(displayed.textContent!==result.value){
        const raw=$('raw-copy-value');
        raw.value=result.value;
        raw.hidden=false;
        raw.focus();
        raw.select();
        return false;
      }
      displayed.hidden=false;
      const range=document.createRange();range.selectNodeContents(displayed);
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range);return false;
    }
  }
  async function copyResult(){
    const result=readResult;
    if(!result)return;
    const copied=await copyValue(result);
    if(result===readResult)setMessage('scan-message',copied?'Copied to the clipboard.':'Text selected. Use your device’s Copy command.');
  }
  $('share-result').addEventListener('click',async()=>{
    const result=readResult;
    if(!resultAction||!result)return;
    const status=await signalResultActions.share(resultAction.shareText,navigator,()=>copyValue(result));
    if(result!==readResult)return;
    if(status==='copied')setMessage('scan-message','Copied to the clipboard. Paste it wherever you want to share.');
    if(status==='unavailable')setMessage('scan-message','Sharing is unavailable here. The text is selected for copying.');
  });
  $('save-contact').addEventListener('click',()=>{
    const item=resultAction?.download;if(item)save(new Blob([item.text],{type:item.mime}),item.filename);
  });
  function toggle(part,focus=false) {
    active=part;
    for(const panel of ['make','scan']){
      const button=$(panel+'-tab'), shown=part===panel;
      $(panel).hidden=!shown;button.tabIndex=shown?0:-1;
      button.setAttribute('aria-selected',String(shown));
      if(shown&&focus)button.focus();
    }
    if(part!=='scan'){loadingPhoto++;stopCamera();setMessage('scan-message');}
  }
  $('make-tab').addEventListener('click',()=>toggle('make'));
  $('scan-tab').addEventListener('click',()=>{const fromMake=active==='make';toggle('scan');if(fromMake)startCamera();});
  document.querySelector('[role=tablist]').addEventListener('keydown',e=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();const from=active;toggle(e.key==='Home'?'scan':e.key==='End'?'make':active==='make'?'scan':'make',true);
    if(from==='make'&&active==='scan')startCamera();
  });
  const generatorChanged=()=>{toggleQrFields();updateInput();emptyOutput();setMessage('make-message');};
  for(const id of ['format','qr-type','wifi-encryption','wifi-hidden'])$(id).addEventListener('change',generatorChanged);
  for(const id of ['wifi-ssid','wifi-password','contact-name','contact-phone','contact-email','qr-email','email-subject','email-body','sms-number','sms-body','qr-phone','latitude','longitude'])$(id).addEventListener('input',generatorChanged);
  $('data').addEventListener('input',()=>{updateInput();if(generated)emptyOutput();setMessage('make-message');});
  $('code-form').addEventListener('submit',generate);
  $('download-png').addEventListener('click',()=>download(true));
  $('download-svg').addEventListener('click',()=>download(false));
  $('share-png').addEventListener('click',()=>download(true,true));
  $('camera-image').addEventListener('click',()=>$('image-file').click());
  $('rescan-link').addEventListener('click',()=>startCamera());
  $('start-camera').addEventListener('click',()=>startCamera());
  $('review-batch-menu').addEventListener('click',()=>{
    menuResume=false;$('settings').close();openLog('batch');
  });
  $('image-file').addEventListener('change',e=>{const file=e.target.files?.[0]; e.target.value=''; if(file){resumeAfterHide=false;scanPhoto(file);}});
  const drop=$('drop');
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('drag'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');const file=e.dataTransfer?.files?.[0];if(file)scanPhoto(file);});
  $('copy').addEventListener('click',copyResult);
  $('copy-message').addEventListener('click',async()=>{
    if(resultAction?.type!=='sms'||!resultAction.body)return;
    try{await navigator.clipboard.writeText(resultAction.body);setMessage('scan-message','Copied to the clipboard.');return;}catch{}
    const field=$('sms-message-text'), range=document.createRange();range.selectNodeContents(field);
    const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
    setMessage('scan-message','Text selected. Use your device’s Copy command.');
  });
  let resumeAfterHide=false;
  function pauseForBackground(){
    if(media||$('start-camera').disabled){
      resumeAfterHide=true;
      stopCamera(true);
    }
  }
  function resumeWhenVisible(){
    if(document.hidden||document.visibilityState!=='visible'||!resumeAfterHide)return;
    resumeAfterHide=false;
    if(active==='scan'&&!$('settings').open&&!$('scan-log').open)startCamera();
  }
  window.addEventListener('pagehide',pauseForBackground);
  window.addEventListener('pageshow',resumeWhenVisible);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pauseForBackground();else resumeWhenVisible();
  });
  toggleQrFields();
  updateInput();
  toggle('scan');
  if('serviceWorker' in navigator && isSecureContext && ['https:','http:'].includes(location.protocol)){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
  $('language-choice').addEventListener('change',()=>{
    const saved=locale.set($('language-choice').value);
    updateInput();
    if(generated)generated.svg.setAttribute('aria-label',t('{label} image',{label:t(formats[generated.kind].label)}));
    setBatch(batchMode);
    if(!$('zoom-control').hidden)showZoom($('zoom').value);
    $('start-label').textContent=t(readResult?'Scan again':'Start camera');
    if(resultAction&&readResult){
      const tag={website:'Website',phone:'Phone',location:'Location',contact:'Contact',wifi:'Wi-Fi',email:'Email',sms:'SMS'}[resultAction.type];
      $('scan-badge').textContent=(tag?t(tag):labelFor(readResult.kind)).toLocaleUpperCase(locale.lang());
      if(resultAction.href)$('open-link').textContent=t(resultAction.label);
    }
    if($('scan-log').open)renderLog();
    for(const [id,value] of messages)setMessage(id,value,$(id).classList.contains('error'));
    setMessage('settings-status',saved?'':'This browser cannot save the setting. It applies until the page closes.',!saved);
  });
  const initialCamera=()=>{
    if(document.hidden){document.addEventListener('visibilitychange',initialCamera,{once:true});return;}
    if(active==='scan')startCamera(true);
  };
  if(window.karevoIntro?.active())window.addEventListener('karevo:intro-finished',initialCamera,{once:true});
  else initialCamera();
})();
