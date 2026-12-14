'use strict';
((root) => {
  const wifiEscape = s => String(s).replace(/[\\;,:"]/g, m => '\\' + m);
  const vcardEscape = s => String(s).replace(/\\/g, '\\\\').replace(/\r?\n|\r/g, '\\n').replace(/[;,]/g, m => '\\' + m);
  function wifi({ssid='', password='', encryption='WPA', hidden=false}) {
    if (!ssid.trim()) throw new Error('Enter the Wi-Fi network name.');
    if (!['WPA','WEP','nopass'].includes(encryption)) throw new Error('Choose a supported Wi-Fi security option.');
    if (encryption!=='nopass'&&!password) throw new Error('Enter the Wi-Fi password or select Open network.');
    return 'WIFI:T:'+encryption+';S:'+wifiEscape(ssid)+';'+(encryption==='nopass'?'':'P:'+wifiEscape(password)+';')+(hidden?'H:true;':'')+';';
  }
  function contact({name='', phone='', email=''}) {
    const full = name.trim();
    if (!full) throw new Error('Enter the contact name.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Enter a valid email address or leave it blank.');
    return ['BEGIN:VCARD','VERSION:3.0','N:;'+vcardEscape(full)+';;;','FN:'+vcardEscape(full),phone.trim()&&'TEL:'+vcardEscape(phone.trim()),email.trim()&&'EMAIL:'+vcardEscape(email.trim()),'END:VCARD'].filter(Boolean).join('\r\n');
  }
  const control=/[\x00-\x1f\x7f-\x9f]/u;
  const unsafeBody=/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/u;
  const encode=value=>encodeURIComponent(value).replace(/[!'()*]/g,ch=>'%'+ch.charCodeAt(0).toString(16).toUpperCase());
  function number(raw){
    const value=String(raw??'').trim();
    if(!/^\+?[\d ()\.\-]{3,32}$/.test(value))return '';
    const digits=value.replace(/[ ().\-]/g,'');
    return /^\+?\d{3,15}$/.test(digits)?digits:'';
  }
  function bodyText(raw){
    if(unsafeBody.test(raw))throw new Error('Remove unsupported characters from the message.');
    return raw.replace(/\r\n?|\n/g,'\r\n');
  }
  function email({address='', subject='', body=''}){
    const to=address.trim();
    if(to.length>254||!/^([a-z\d_+%-]+(?:\.[a-z\d_+%-]+)*)@(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(to))throw new Error('Enter one valid email address.');
    if(control.test(subject))throw new Error('Keep the subject on one line.');
    const query=[subject&&'subject='+encode(subject),body&&'body='+encode(bodyText(body))].filter(Boolean).join('&');
    return 'mailto:'+encode(to).replace('%40','@')+(query?'?'+query:'');
  }
  function phone({number:raw=''}){
    const digits=number(raw);
    if(!digits)throw new Error('Enter a valid phone number.');
    return 'tel:'+digits;
  }
  function sms({number:raw='',body=''}){
    return 'sms:'+phone({number:raw}).slice(4)+(body?'?body='+encode(bodyText(body)):'');
  }
  function coordinate(value,limit){
    const v=String(value??'').trim().replace(',','.');
    if(!/^[+-]?\d{1,3}(?:\.\d{1,12})?$/.test(v)||Math.abs(Number(v))>limit)return null;
    return Number(v);
  }
  function location({latitude='',longitude=''}){
    const lat=coordinate(latitude,90),lon=coordinate(longitude,180);
    if(lat===null||lon===null)throw new Error('Enter valid latitude and longitude.');
    return 'geo:'+lat+','+lon;
  }
  function draft(raw){
    if(raw.length>4000||control.test(raw)||raw.includes('#'))return null;
    const match=/^(mailto|sms|smsto):([^?]+)(?:\?(.*))?$/i.exec(raw);
    if(!match)return null;
    try{
      const scheme=match[1].toLowerCase(),isMail=scheme==='mailto';
      let destination=decodeURIComponent(match[2]), subject='', body='';
      if(scheme==='smsto'&&destination.includes(':')){
        if(match[3]!==undefined)return null;
        const sep=destination.indexOf(':');body=destination.slice(sep+1);destination=destination.slice(0,sep);
      }
      const seen=new Set();
      if(match[3])for(const pair of match[3].split('&')){
        const at=pair.indexOf('=');
        if(at<0)return null;
        const key=decodeURIComponent(pair.slice(0,at)).toLowerCase();
        if(seen.has(key)||!(key==='body'||(isMail&&key==='subject')))return null;
        seen.add(key);
        const val=decodeURIComponent(pair.slice(at+1));
        if(key==='body')body=val;else subject=val;
      }
      const href=isMail?email({address:destination,subject,body}):sms({number:destination,body});
      return {type:isMail?'email':'sms',href,recipientHref:isMail?href:'sms:'+number(destination),display:[isMail?destination:number(destination),subject,body].filter(Boolean).join('\n\n'),body};
    }catch{return null;}
  }
  function kind(value) {
    if (/^WIFI:/i.test(value)) return 'Wi-Fi';
    if (/^mailto:/i.test(value)) return 'Email';
    if (/^sms(?:to)?:/i.test(value)) return 'SMS';
    if (/^tel:/i.test(value)) return 'Phone';
    if (/^geo:/i.test(value)) return 'Location';
    if (/^BEGIN:VCARD(?:\r?\n|\r)/i.test(value)) return 'Contact';
    return '';
  }
  const api={wifi,contact,email,phone,sms,location,draft,kind};
  if (typeof module==='object'&&module.exports) module.exports=api;
  else root.signalQrPayload=api;
})(globalThis);
