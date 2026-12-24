import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { validBarcode } from './barcode.cjs';
import { Button, colors } from './ui';

export default function BarcodePhoto({ onCode, disabled }) {
  const input = useRef(null);
  const active = useRef(true);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function readPhoto(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setStatus('reading');
    const imageUrl = URL.createObjectURL(file);
    try {
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
        import('@zxing/browser'),
        import('@zxing/library'),
      ]);
      const formats = [BarcodeFormat.UPC_A, BarcodeFormat.EAN_8, BarcodeFormat.EAN_13, BarcodeFormat.ITF];
      const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, formats], [DecodeHintType.TRY_HARDER, true]]);
      const result = await new BrowserMultiFormatReader(hints).decodeFromImageUrl(imageUrl);
      if (active.current) {
        const code = result.getText();
        if (!validBarcode(code)) throw new Error('Unreadable UPC or EAN');
        setStatus('idle');
        onCode(code);
      }
    } catch {
      if (active.current) setStatus('error');
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  }

  return <>
    <input ref={input} type="file" accept="image/*" capture="environment" onChange={readPhoto} hidden aria-label="Barcode photo" />
    <Button label={status === 'reading' ? 'Reading photo…' : 'Scan from photo'} icon="camera-outline" variant="secondary"
      onPress={() => input.current.click()} disabled={disabled || status === 'reading'} />
    {status === 'error' && <Text accessibilityRole="alert" style={{ color: colors.tomato }}>
      The barcode wasn’t readable. Try a close-up with the full barcode in frame, or enter the digits below.
    </Text>}
  </>;
}
