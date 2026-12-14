'use strict';
((root) => {
  // Generation is a separate feature. This list is the reader's explicit allowlist.
  const labels = Object.freeze({
    QR_CODE: 'QR code',
    DATA_MATRIX: 'Data Matrix',
    AZTEC: 'Aztec',
    CODE_39: 'Code 39',
    CODE_128: 'Code 128',
    EAN_13: 'EAN-13',
    UPC_A: 'UPC-A'
  });
  function createReader(Z) {
    if (!Z?.MultiFormatReader) throw new Error('The scanner did not load. Reload this page and try again.');
    const reader = new Z.MultiFormatReader();
    reader.setHints(new Map([
      [Z.DecodeHintType.POSSIBLE_FORMATS, Object.keys(labels).map(kind => Z.BarcodeFormat[kind])],
      [Z.DecodeHintType.TRY_HARDER, true]
    ]));
    return reader;
  }
  function decodeLuminance(Z, reader, luminance, width, height, allowPureQR=false) {
    try {
      const bitmap = new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(luminance, width, height)));
      try {
        const result = reader.decodeWithState(bitmap);
        const kind = Z.BarcodeFormat[result.getBarcodeFormat()];
        if(Object.hasOwn(labels,kind))return {kind,value:result.getText()};
      } catch {}
      // A gallery image may be an exact export whose finder pattern the general detector misses.
      if(allowPureQR) {
        const result=new Z.QRCodeReader().decode(bitmap,new Map([[Z.DecodeHintType.PURE_BARCODE,true]]));
        return {kind:'QR_CODE',value:result.getText()};
      }
    } catch {}
    return null;
  }
  // Phone and TV screens can present bright modules on a dark background.
  // Try ordinary QR/barcodes first; limit the extra pass to QR and skip pure mode.
  const invertedHints = new WeakMap();
  function decodeCameraLuminance(Z, reader, luminance, width, height) {
    const result = decodeLuminance(Z, reader, luminance, width, height);
    if (result) return result;
    try {
      const source = new Z.RGBLuminanceSource(luminance, width, height).invert();
      const bitmap = new Z.BinaryBitmap(new Z.HybridBinarizer(source));
      if (!invertedHints.has(Z)) invertedHints.set(Z, new Map([[Z.DecodeHintType.TRY_HARDER, true]]));
      const qr = new Z.QRCodeReader().decode(bitmap, invertedHints.get(Z));
      return {kind:'QR_CODE',value:qr.getText()};
    } catch { return null; }
  }
  const api = {labels, createReader, decodeLuminance, decodeCameraLuminance};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.signalScanFormats = api;
})(globalThis);
