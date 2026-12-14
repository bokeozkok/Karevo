'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const actions=require('../dist/result-actions.js');
const websiteTarget=require('../dist/link-target.js');
const payloads=require('../dist/qr-payload.js');
const describe=value=>actions.describe(value,websiteTarget);

test('validated website destination with no effect until the UI chooses to use it',()=>{
  assert.deepEqual(describe('dnzworks.com'),{type:'website',label:'Open link',href:'https://dnzworks.com/',shareText:'dnzworks.com',sensitive:false});
  for(const value of ['javascript:alert(1)','file:///etc/test','https://user:pass@example.com/','https://example.com/line\nbreak','https://example.com\\@other.com/']){
    assert.equal(describe(value).href,undefined,value);
  }
});

test('website data in queries and fragments, sign-in paths and unvalidated credential URLs is not logged by default',()=>{
  for(const value of ['https://example.com/login?token=93','example.com/#abc','https://example.com/reset-password/123','https://user:pass@example.com/','https://example.com/path%20password%3Aabc','https://example.com/a%zz']){
    assert.equal(describe(value).sensitive,true,value);
  }
});

test('dialer receives strictly cleaned phone digits or extension, never supplementary service codes',()=>{
  assert.equal(describe('TEL:+90 (555) 555-0100;ext=109').href,'tel:+905555550100;ext=109');
  assert.equal(describe('+44 20 1234 5678').href,'tel:+442012345678');
  assert.equal(describe('4006381333931').type,'text');
  for(const value of ['tel:*#06#','tel:%2A%2306%23','tel:555,123','tel:555%0A123','tel:555;phone-context=example.com','tel:555;ext=11;phone-context=global','tel:555?foo=bar']){
    assert.equal(describe(value).href,undefined,value);
    assert.equal(describe(value).sensitive,true,value);
  }
});

test('map actions use a fixed HTTPS destination and valid lat/lon',()=>{
  const d=describe('geo:38.4237,27.1428;u=5');
  assert.equal(d.type,'location');
  assert.equal(d.href,'https://www.google.com/maps/search/?api=1&query=38.4237%2C27.1428');
  assert.equal(d.sensitive,true);
  assert.equal(describe('38.4237, 27.1428').href,d.href);
  for(const value of ['geo:91,27','geo:0,180.1','geo:0,0?x=javascript:','geo:1,2\n&url=https://example.com','geo:1,2;crs=evil','1,2']){
    assert.equal(describe(value).href,undefined,value);
  }
});

test('downloadable contact round trip strips arbitrary fields and vCard properties',()=>{
  const generated=payloads.contact({name:'Böke Özkök, MD; MPH',phone:'+90 555 555 0100',email:'sample@example.com'});
  const card=describe(generated+'\n');
  assert.equal(card.type,'contact');
  assert.equal(card.label,'Save contact');
  assert.equal(card.sensitive,true);
  assert.equal(card.download.filename,'contact.vcf');
  assert.match(card.download.text,/FN:Böke Özkök\\, MD\\; MPH/);
  assert.match(card.download.text,/TEL:\+905555550100/);
  assert.match(card.download.text,/EMAIL:sample@example\.com/);
  const unsafe=describe('BEGIN:VCARD\nVERSION:4.0\nFN:Safe\\nURL:example.org\nPHOTO:https://example.org/tracker\nNOTE:sensitive\nitem1.TEL;VALUE=uri:tel:+905555550100\nEND:VCARD');
  assert.match(unsafe.download.text,/FN:Safe URL:example.org\r\nTEL:\+905555550100/);
  assert.doesNotMatch(unsafe.download.text,/\r\n(?:URL|PHOTO|NOTE):/);
  assert.equal(describe('BEGIN:VCARD\nURL:https://example.com\nEND:VCARD').download,undefined);
  assert.equal(describe('BEGIN:VCARD\nFN:Unfinished').download,undefined);
  assert.match(describe('BEGIN:VCARD\nN:Özkök;Böke;;;\nEND:VCARD').download.text,/FN:Böke Özkök/);
  const folded=describe('BEGIN:VCARD\nFN:'+'ö'.repeat(170)+'\nEND:VCARD').download.text;
  assert.ok(folded.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
  assert.match(folded.replace(/\r\n /g,''),/FN:ö{170}\r\n/);
});

test('MECARD contact names, escaped punctuation, email and phones are sanitized',()=>{
  const result=describe('MECARD:N:Özkök,Böke\\; Jr;TEL:+905555550100;EMAIL:safe@example.com;URL:https://example.com;;');
  assert.equal(result.label,'Save contact');
  assert.match(result.download.text,/FN:Böke\\; Jr Özkök/);
  assert.match(result.download.text,/EMAIL:safe@example\.com/);
  assert.doesNotMatch(result.download.text,/\r\nURL:/);
  assert.equal(describe('MECARD:N:Bad\r\nBEGIN:VCARD;;').download,undefined);
});

test('credentials, Wi-Fi, contact-like data and two-factor payloads remain sensitive',()=>{
  for(const value of ['WIFI:T:WPA;S:test;P:hunter2;;','wifi:','Password: hello','WIFI:T:nopass;S:test;;','otpauth://totp/service?secret=123','mailto:person@example.com','Şifre: çok-gizli','me@example.com','sk-1234567890123456','geo:broken','TEL:invalid','MECARD:incomplete']){
    assert.equal(describe(value).sensitive,true,value);
  }
  assert.equal(describe('normal inventory text').sensitive,false);
  assert.equal(describe('WIFI:T:WPA;S:test;P:hunter2;;').href,undefined);
});

test('native sharing, cancellation and copy fallbacks',async()=>{
  let sent='', copies=0;
  const fallback=()=>++copies;
  assert.equal(await actions.share('https://example.com',{canShare:()=>true,share:async ({text})=>{sent=text;}},fallback),'shared');
  assert.equal(sent,'https://example.com');
  assert.equal(copies,0);
  assert.equal(await actions.share('x',{share:async()=>{throw Object.assign(Error(),{name:'AbortError'});}},fallback),'cancelled');
  assert.equal(copies,0);
  assert.equal(await actions.share('x',{canShare:()=>false,share:async()=>{throw Error('not called');}},fallback),'copied');
  assert.equal(copies,1);
  assert.equal(await actions.share('x',{share:async()=>{throw Error('unsupported');}},fallback),'copied');
  assert.equal(copies,2);
  assert.equal(await actions.share('x',null,()=>false),'unavailable');
});
