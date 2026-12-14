'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {detect,text,localizer}=require('../dist/i18n.js');
test('Automatic mode interprets device locale and Türkiye time zone without location access',()=>{
  assert.equal(detect(['en-US'],'Europe/Istanbul'),'tr');
  assert.equal(detect(['tr-TR'],'UTC'),'tr');
  assert.equal(detect(['en-TR'],'UTC'),'tr');
  assert.equal(detect(['tr'],'UTC'),'tr');
  assert.equal(detect(['tr-DE'],'Europe/Berlin'),'en');
  assert.equal(detect(['en-GB'],'Europe/London'),'en');
  assert.equal(detect([],''),'en');
});
test('Turkish and English copy provide complete placeholder substitution',()=>{
  assert.equal(text('tr','Karevo | QR & Barcode'),'Karevo | QR ve Barkod');
  assert.equal(text('tr','Scan multiple'),'Çoklu tarama');
  assert.equal(text('tr','Current batch'),'Çoklu tarama listesi');
  assert.equal(text('tr','End batch'),'Çoklu taramayı bitir');
  assert.equal(text('en','Scan multiple'),'Scan multiple');
  assert.equal(text('tr','Invalid check digit. The last digit should be {digit}.',{digit:3}),'Kontrol hanesi geçersiz. Son rakam 3 olmalı.');
  assert.equal(text('en','{count} bytes',{count:0}),'0 bytes');
  assert.equal(text('tr','{count} scans',{count:12}),'12 kod');
});
test('language preferences survive a new localizer and automatic can be restored',()=>{
  const storage=new Map(), adapter={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const doc={documentElement:{},createTreeWalker:()=>({nextNode:()=>null}),querySelectorAll:()=>[]};
  const loc=localizer(doc,{languages:['en-TR']},adapter);
  loc.apply();assert.equal(doc.documentElement.lang,'tr');
  assert.equal(loc.set('en'),true);assert.equal(doc.documentElement.lang,'en');
  assert.equal(localizer(doc,{languages:['en-TR']},adapter).lang(),'en');
  assert.equal(loc.set('auto'),true);assert.equal(doc.documentElement.lang,'tr');
});
