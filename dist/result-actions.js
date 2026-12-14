'use strict';
((root) => {
  const payload=root.signalQrPayload||(typeof module==='object'&&module.exports?require('./qr-payload.js'):null);
  const controls = /[\u0000-\u001f\u007f-\u009f]/u;
  const secretLike = /(?:^\s*(?:otpauth(?:-migration)?|bitcoin|ethereum|lightning|upi|mailto|sms|smsto):|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:^|[^\p{L}\p{N}_])(?:password|passwd|passphrase|pin|otp|api[ _-]?key|secret|access[ _-]?token|authorization|bearer|kurtarma kodu|şifre|parola)\s*[:=\s]\s*\S|\b(?:sk|pk)_(?:live|test)_[a-z0-9]+|\b(?:gh[pousr]|github_pat)_[a-z0-9_]+|\bsk-[a-z0-9_-]{12,}|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b)/iu;

  function phoneTarget(value, allowPlain=false) {
    if (!value || controls.test(value)) return null;
    if (!/^tel:/i.test(value) && !(allowPlain || /^\+/.test(value))) return null;
    let phone=value.replace(/^tel:/i,'');
    try { phone=decodeURIComponent(phone); } catch { return null; }
    // Only real telephone digits and an optional extension, not dialer codes or parameters.
    const match=/^(\+?[\d (.\-)]{3,32})(?:;ext=(\d{1,8}))?$/i.exec(phone);
    if (!match || !/^\+?[\d().\- ]+$/.test(match[1])) return null;
    const number=match[1].replace(/[ .()\-]/g,'');
    if (!/^\+?\d{3,15}$/.test(number) || (!allowPlain && !/^tel:/i.test(value) && number.length<8)) return null;
    return 'tel:'+number+(match[2]?';ext='+match[2]:'');
  }

  function mapTarget(value) {
    if (controls.test(value)) return null;
    const hasScheme=/^geo:/i.test(value);
    const match=/^([+-]?\d{1,3}(?:\.\d{1,12})?),\s*([+-]?\d{1,3}(?:\.\d{1,12})?)(?:,[+-]?\d+(?:\.\d+)?)?(?:;u=\d+(?:\.\d+)?)?$/i.exec(value.replace(/^geo:/i,''));
    if (!match || (!hasScheme && (!value.includes('.') || value.split(',').length!==2))) return null;
    const lat=Number(match[1]), lon=Number(match[2]);
    if (Math.abs(lat)>90 || Math.abs(lon)>180) return null;
    return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lat+','+lon);
  }

  function emailAddress(value) {
    return value && value.length<=254 && /^[\p{L}\d.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,63}$/iu.test(value) ? value : '';
  }

  function vUnescape(value) {
    return value.replace(/\\([nN,;\\])/g,(_,c)=>/[nN]/.test(c)?' ':c).replace(/[\u0000-\u001f\u007f-\u009f]/gu,' ').trim();
  }

  function vEscape(value) {
    return value.replace(/([\\;,])/g,'\\$1');
  }

  function splitCardFields(input, delimiter) {
    const out=[];
    let current='';
    for (let i=0;i<input.length;i++){
      const c=input[i];
      if(c==='\\' && i+1<input.length) current+=c+input[++i];
      else if(c===delimiter){out.push(current);current='';}
      else current+=c;
    }
    out.push(current);
    return out;
  }

  function unfold(input) {
    return input.replace(/\r\n?|\n/g,'\n').replace(/\n[ \t]/g,'');
  }

  function vcardValues(raw) {
    const lines=unfold(raw).trim().split('\n');
    if (!/^BEGIN:VCARD$/i.test(lines[0]) || !/^END:VCARD$/i.test(lines.at(-1)) || lines.length>120) return null;
    const fields={};
    for (const line of lines.slice(1,-1)){
      // Only copy allowlisted data; discard embedded URLs, photos, notes and other fields.
      const match=/^(?:[a-z0-9-]+\.)?(FN|N|TEL|EMAIL)(?:;[^:\r\n]*)?:(.+)$/i.exec(line);
      if (!match) continue;
      const name=match[1].toUpperCase();
      if (name==='N') fields.n??=splitCardFields(match[2],';').map(vUnescape);
      else if (name==='FN') fields.fn??=vUnescape(match[2]);
      else if (name==='TEL') fields.phone??=phoneTarget(vUnescape(match[2]),true)?.slice(4);
      else if (name==='EMAIL') fields.email??=emailAddress(vUnescape(match[2]));
    }
    if(!fields.fn&&fields.n) fields.fn=[fields.n[3],fields.n[1],fields.n[2],fields.n[0],fields.n[4]].filter(Boolean).join(' ');
    return fields;
  }

  function mecardValues(raw) {
    if (!raw.endsWith(';;') || controls.test(raw)) return null;
    const fields={};
    for (const field of splitCardFields(raw.slice(7),';')){
      const match=/^(N|TEL|EMAIL):(.+)$/i.exec(field);
      if (!match) continue;
      const value=vUnescape(match[2].replace(/\\:/g,':'));
      switch (match[1].toUpperCase()){
        case 'N': {
          const name=splitCardFields(match[2],',').map(part=>vUnescape(part.replace(/\\:/g,':')));
          fields.fn??=name.length===2?[name[1],name[0]].filter(Boolean).join(' '):value;
          break;
        }
        case 'TEL': fields.phone??=phoneTarget(value,true)?.slice(4); break;
        case 'EMAIL': fields.email??=emailAddress(value); break;
      }
    }
    return fields;
  }

  function foldCardLine(line) {
    let result='', size=0;
    for(const c of line){
      const code=c.codePointAt(0);
      const width=code<0x80?1:code<0x800?2:code<0x10000?3:4;
      if(size+width>75){result+='\r\n ';size=1;}
      result+=c;size+=width;
    }
    return result;
  }

  function contactDownload(raw) {
    if(raw.length>16384) return undefined;
    const fields=/^MECARD:/i.test(raw)?mecardValues(raw):vcardValues(raw);
    if(!fields) return undefined;
    const {phone,email}=fields;
    const name=fields.fn||phone||email;
    if(!name||controls.test(name)||name.length>180) return undefined;
    const full=vEscape(name);
    const lines=['BEGIN:VCARD','VERSION:3.0','N:;'+full+';;;','FN:'+full];
    if(phone) lines.push('TEL:'+vEscape(phone));
    if(email) lines.push('EMAIL:'+vEscape(email));
    lines.push('END:VCARD');
    return {filename:'contact.vcf',mime:'text/vcard;charset=utf-8',text:lines.map(foldCardLine).join('\r\n')+'\r\n'};
  }

  function websiteIsSensitive(href) {
    try {
      const url=new URL(href);
      // Query strings and fragments routinely carry reset tokens, addresses and account IDs.
      return Boolean(url.search||url.hash||url.username||url.password)
        || /(?:^|\/)(?:oauth|sso|reset(?:-password)?|recover(?:y)?|verify|confirm|magic-link|invite|token)(?:[\/_-]|$)/i.test(url.pathname)
        || secretLike.test(decodeURIComponent(url.pathname));
    } catch { return true; }
  }

  function describe(rawValue, websiteTarget) {
    const raw=typeof rawValue==='string'?rawValue:'';
    const value=raw.trim();
    const base={type:'text',label:'',shareText:raw,sensitive:secretLike.test(value)};
    if (/^WIFI:/i.test(value)) return {...base,type:'wifi',sensitive:true};
    if (/^(?:BEGIN:VCARD(?:\r?\n|\r|$)|MECARD:)/i.test(value)) {
      const download=contactDownload(value);
      return {...base,type:'contact',label:download?'Save contact':'',sensitive:true,download};
    }
    if (/^(mailto|sms|smsto):/i.test(value)) {
      const isMail=/^mailto:/i.test(value);
      const data=payload?.draft(value);
      return {...base,type:isMail?'email':'sms',sensitive:true,...(data||{}),
        label:data?(isMail?'Open email draft':'Open SMS draft'):''};
    }
    const phone=phoneTarget(value);
    if (phone || /^tel:/i.test(value)) return {...base,type:'phone',label:phone?'Call':'',sensitive:true,href:phone||undefined};
    const map=mapTarget(value);
    if (map || /^geo:/i.test(value)) return {...base,type:'location',label:map?'Open map':'',sensitive:true,href:map||undefined};
    const href=typeof websiteTarget==='function'?websiteTarget(raw):null;
    if (href) return {...base,type:'website',label:'Open link',href,sensitive:websiteIsSensitive(href)};
    // URL-shaped strings rejected by the validated parser can still hold credentials.
    return {...base,sensitive:base.sensitive || /^(?:https?:\/\/|ftp:\/\/)/i.test(value)};
  }

  async function share(value,navigatorInstance,fallback) {
    const data={text:String(value??'')};
    if(typeof navigatorInstance?.share==='function'){
      try{
        if(typeof navigatorInstance.canShare!=='function'||navigatorInstance.canShare(data)){
          await navigatorInstance.share(data);
          return 'shared';
        }
      } catch(error) {
        if(error?.name==='AbortError') return 'cancelled';
      }
    }
    if(typeof fallback==='function'){
      try { return (await fallback())===false?'unavailable':'copied'; } catch {}
    }
    return 'unavailable';
  }

  const api={describe,share};
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.signalResultActions=api;
})(globalThis);
