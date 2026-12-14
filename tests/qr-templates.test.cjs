'use strict';
const {test}=require('node:test'), a=require('node:assert/strict');
const p=require('../dist/qr-payload.js'), r=require('../dist/result-actions.js');
test('email escapes Turkish text, query delimiters and line breaks, and reads as a private draft',()=>{
 const href=p.email({address:'go+test@example.com',subject:'İzmir & test',body:'Bir\niki'});
 a.equal(href,'mailto:go%2Btest@example.com?subject=%C4%B0zmir%20%26%20test&body=Bir%0D%0Aiki');
 const x=r.describe(href);a.equal(x.type,'email');a.equal(x.href,href);a(x.sensitive);a.match(x.display,/go\+test@example\.com/);
});
test('SMS is a single-recipient draft, preserves message and supports recipient-only handoff',()=>{
 const href=p.sms({number:'+90 (555) 123 45 67',body:'Merhaba & nasılsın?'});
 const x=r.describe(href);a.equal(x.type,'sms');a.equal(x.href,href);a.equal(x.recipientHref,'sms:+905551234567');
 a.equal(x.body,'Merhaba & nasılsın?');a(x.sensitive);
 a.equal(r.describe('SMSTO:+905551234567:Merhaba%20B%C3%B6ke').body,'Merhaba Böke');
});
test('drafts reject other recipients or headers, duplicate or malformed fields and injected line breaks',()=>{
 for(const value of ['mailto:a@example.com,b@example.com','mailto:a@example.com?bcc=b@example.com','mailto:a@example.com?subject=x%0Ay','mailto:a@example.com?subject=a&Subject=b','sms:+90555?body=%ZZ','sms:+90*55','sms:+90555?body=x&foo=y','sms:+90555?body=x%00y']){
  const x=r.describe(value);a(!x.href,value);a(x.sensitive,value);
 }
});
test('phone and geo templates validate input, including Turkish decimal commas',()=>{
 a.equal(p.phone({number:'+90 (555) 123 45 67'}),'tel:+905551234567');
 a.throws(()=>p.phone({number:'*123#'}));
 const loc=p.location({latitude:'38,4237',longitude:'27.1428'});
 a.equal(loc,'geo:38.4237,27.1428');a.equal(r.describe(loc).type,'location');
 a.match(r.describe(loc).href,/query=38.4237%2C27.1428$/);
 for(const value of ['', '90.01','x','4e1'])a.throws(()=>p.location({latitude:value,longitude:'1'}));
});
