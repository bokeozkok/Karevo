'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {join} = require('node:path');
const Z = require('../dist/vendor/zxing.js');
const formats = require('../dist/scan-formats.js');
const reader = formats.createReader(Z);

const vendorWindow = {};
runInNewContext(readFileSync(join(__dirname, '../dist/vendor/jsbarcode.js'), 'utf8'), {window: vendorWindow});
const {JsBarcode} = vendorWindow;

function raster(width, height, isBlack, scale = 1, pad = 16) {
  const w = width * scale + pad * 2;
  const h = height * scale + pad * 2;
  const image = new Uint8ClampedArray(w * h).fill(255);
  for (let y = pad; y < h - pad; y++) {
    for (let x = pad; x < w - pad; x++) {
      if (isBlack(Math.floor((x - pad) / scale), Math.floor((y - pad) / scale))) image[y * w + x] = 0;
    }
  }
  return {w, h, image};
}

function encode2D(writer, type, value) {
  const matrix = new Z[writer]().encode(value, Z.BarcodeFormat[type], 0, 0, new Map());
  return raster(matrix.getWidth(), matrix.getHeight(), (x,y) => matrix.get(x,y), 6);
}

function encodeLinear(writer, value) {
  const generated = {};
  JsBarcode(generated, value, {format: writer, displayValue: false});
  const bits = Array.from(generated.encodings, record => record.data).join('');
  return raster(bits.length, 26, x => bits[x] === '1', 4);
}

test('the bundled decoder reads actual symbols of all seven supported formats', () => {
  const cases = [
    ['QR_CODE', 'https://example.com/signal-studio', encode2D, 'QRCodeWriter'],
    ['DATA_MATRIX', 'SIGNAL DATA MATRIX 01', encode2D, 'DataMatrixWriter'],
    ['AZTEC', 'Signal Studio Aztec QA', encode2D, 'AztecCodeWriter'],
    ['CODE_39', 'SIGNAL39', encodeLinear, 'CODE39'],
    ['CODE_128', 'SIGNAL-123456', encodeLinear, 'CODE128'],
    ['EAN_13', '4006381333931', encodeLinear, 'EAN13'],
    ['UPC_A', '036000291452', encodeLinear, 'UPC']
  ];
  assert.equal(cases.length, Object.keys(formats.labels).length);
  for (const [kind, value, encode, writer] of cases) {
    const {w, h, image} = writer.endsWith('Writer') ? encode(writer, kind, value) : encode(writer, value);
    const decoded = formats.decodeLuminance(Z, reader, image, w, h);
    if (kind === 'UPC_A' && decoded?.kind === 'EAN_13') {
      // ZXing may represent the UPC-A symbol as the equivalent EAN-13.
      assert.deepEqual(decoded, {kind: 'EAN_13', value: '0' + value});
    } else {
      assert.deepEqual(decoded, {kind, value});
    }
  }
});

test('blank inputs and symbols outside the allowlist do not produce results', () => {
  const blank = new Uint8ClampedArray(145 * 15).fill(255);
  assert.equal(formats.decodeLuminance(Z, reader, blank, 145, 15), null);
  const {w, h, image} = encodeLinear('CODE93', 'NOT-SUPPORTED');
  assert.equal(formats.decodeLuminance(Z, reader, image, w, h), null);
});

test('gallery reads the QR generator’s valid SMS matrix when finder detection misses it',()=>{
  const v={};
  runInNewContext(readFileSync(join(__dirname,'../dist/vendor/qrcode.js'),'utf8'),v);
  const value=require('../dist/qr-payload.js').sms({number:'+90 555 123 45 67',body:'Merhaba & nasılsın?'});
  const qr=v.qrcode(0,'M');qr.addData(value,'Byte');qr.make();const n=qr.getModuleCount();
  const {w,h,image}=raster(n,n,(x,y)=>qr.isDark(y,x),16,64);
  assert.deepEqual(formats.decodeLuminance(Z,reader,image,w,h,true),{kind:'QR_CODE',value});
  assert.equal(formats.decodeLuminance(Z,reader,new Uint8ClampedArray(w*h).fill(255),w,h,true),null);
});

test('camera fallback reads bright QR modules on dark backgrounds without breaking normal scans', () => {
  const value = 'https://example.com/tv-screen-demo';
  const {w,h,image} = encode2D('QRCodeWriter', 'QR_CODE', value);
  const dark = image.map(v => v === 0 ? 225 : 24);
  const expected = {kind:'QR_CODE',value};
  assert.equal(formats.decodeLuminance(Z,reader,dark,w,h),null);
  assert.deepEqual(formats.decodeCameraLuminance(Z,reader,dark,w,h),expected);
  assert.deepEqual(formats.decodeCameraLuminance(Z,reader,image,w,h),expected);
  assert.equal(formats.decodeCameraLuminance(Z,reader,new Uint8ClampedArray(w*h).fill(20),w,h),null);
  const linear = encodeLinear('CODE128', 'KAREVO-CAMERA-01');
  assert.deepEqual(formats.decodeCameraLuminance(Z,reader,linear.image,linear.w,linear.h),{kind:'CODE_128',value:'KAREVO-CAMERA-01'});
});
