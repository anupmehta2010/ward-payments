import { ArrowRight, Camera, ImageUp, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { merchantCode, merchants, money, type Merchant } from './model';
import { PaymentQR } from './payment-qr';

async function imagePixels(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return context.getImageData(0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Scanner({ onScan }: { onScan: (merchant: Merchant) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const guide = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const capture = useRef<HTMLInputElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const requestingCamera = useRef(false);
  const interval = useRef<number | undefined>(undefined);
  const run = useRef(0);
  const [camera, setCamera] = useState<'off' | 'starting' | 'active'>('off');
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const liveAvailable = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  const sample = merchants[0];

  function releaseCamera() {
    ++run.current;
    requestingCamera.current = false;
    window.clearInterval(interval.current);
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }

  useEffect(() => {
    function stopWhenHidden() {
      if (document.hidden && (stream.current || requestingCamera.current)) {
        releaseCamera();
        setCamera('off');
        setMessage('');
      }
    }
    document.addEventListener('visibilitychange', stopWhenHidden);
    return () => {
      document.removeEventListener('visibilitychange', stopWhenHidden);
      releaseCamera();
    };
  }, []);

  function handleCode(code: string) {
    releaseCamera();
    setCamera('off');
    setReading(false);
    const merchant = merchants.find(item => merchantCode(item) === code);
    if (merchant) onScan(merchant);
    else setMessage('This isn’t a WARD merchant QR. Scan a code from the demo merchant counter.');
  }

  async function startCamera() {
    const current = ++run.current;
    requestingCamera.current = true;
    setMessage('');
    setCamera('starting');
    try {
      const { default: decode } = await import('jsqr');
      if (current !== run.current) return;
      if (document.hidden) {
        releaseCamera();
        setCamera('off');
        return;
      }
      const feed = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 } }, audio: false });
      if (current !== run.current || !video.current || document.hidden) {
        feed.getTracks().forEach(track => track.stop());
        if (current === run.current) {
          releaseCamera();
          setCamera('off');
        }
        return;
      }
      requestingCamera.current = false;
      stream.current = feed;
      video.current.srcObject = feed;
      setCamera('active');
      await video.current.play();
      if (current !== run.current) return;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Canvas unavailable');
      interval.current = window.setInterval(() => {
        const frame = video.current;
        const target = guide.current;
        if (!target || !frame?.videoWidth || !frame.clientWidth || frame.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
        const coverScale = Math.max(frame.clientWidth / frame.videoWidth, frame.clientHeight / frame.videoHeight);
        const cropWidth = Math.min(frame.videoWidth, target.clientWidth / coverScale);
        const cropHeight = Math.min(frame.videoHeight, target.clientHeight / coverScale);
        const scale = Math.min(1, 900 / Math.max(cropWidth, cropHeight));
        const width = Math.round(cropWidth * scale);
        const height = Math.round(cropHeight * scale);
        if (!width || !height) return;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        context.drawImage(frame, (frame.videoWidth - cropWidth) / 2, (frame.videoHeight - cropHeight) / 2, cropWidth, cropHeight, 0, 0, width, height);
        const { data } = context.getImageData(0, 0, width, height);
        const result = decode(data, width, height);
        if (result) handleCode(result.data);
      }, 240);
    } catch {
      if (current !== run.current) return;
      releaseCamera();
      setCamera('off');
      setMessage('Couldn’t start live scanning. Allow camera access, take a QR photo, or upload an image.');
    }
  }

  async function scanFile(file?: File) {
    if (!file) return;
    releaseCamera();
    const current = run.current;
    setCamera('off');
    setReading(true);
    setMessage('Reading QR image…');
    try {
      if (file.size > 20_000_000) throw new Error('Image too large');
      const [{ default: decode }, image] = await Promise.all([import('jsqr'), imagePixels(file)]);
      if (current !== run.current) return;
      const result = decode(image.data, image.width, image.height);
      if (result) handleCode(result.data);
      else setMessage('No QR found. Try a clear, well-lit image or use the sample QR.');
    } catch {
      if (current === run.current) setMessage('Couldn’t read this image. Try a photo, PNG or JPEG under 20 MB.');
    } finally {
      if (current === run.current) setReading(false);
    }
  }

  return <div className="flow scan-flow">
    <div className="scan-window" aria-busy={reading}>
      <video ref={video} className={camera === 'active' ? 'visible' : ''} muted playsInline aria-label="Camera preview" />
      <div className="scan-frame" ref={guide}>{camera !== 'active' && <ScanLine size={38} />}</div>
      {camera === 'active' && <span className="scan-live-label">Camera on</span>}
    </div>
    <p className="flow-copy scan-instruction">{liveAvailable ? 'Centre a WARD merchant QR in the frame.' : 'Photograph one WARD merchant QR to fill in the merchant and amount.'}</p>
    <div className="scan-buttons"><button className="primary-button" disabled={reading} onClick={() => {
      if (!liveAvailable) { capture.current?.click(); return; }
      if (camera !== 'off') { releaseCamera(); setCamera('off'); } else void startCamera();
    }}><Camera size={19} />{reading ? 'Reading QR…' : !liveAvailable ? 'Take QR photo' : camera === 'active' ? 'Stop camera' : camera === 'starting' ? 'Cancel camera' : 'Start live camera'}</button><button className="secondary-button" disabled={reading} onClick={() => input.current?.click()}><ImageUp size={17} /> Upload image</button></div>
    {liveAvailable && camera === 'off' && !reading && <button className="text-button photo-action" onClick={() => capture.current?.click()}>Take QR photo <Camera size={15} /></button>}
    <input type="file" ref={capture} accept="image/*" capture="environment" hidden onChange={event => { void scanFile(event.target.files?.[0]); event.target.value = ''; }} />
    <input type="file" ref={input} accept="image/*" hidden onChange={event => { void scanFile(event.target.files?.[0]); event.target.value = ''; }} />
    {message && <p className="scan-message" role="status">{message}</p>}
    <div className="sample-code"><PaymentQR value={merchantCode(sample)} /><div><strong>{sample.person.name}</strong><small>Sample merchant · {money(sample.paise)}</small></div><button className="text-button" disabled={reading} onClick={() => onScan(sample)}>Try sample <ArrowRight size={15} /></button></div>
    <a className="text-button merchant-qr-link" href="/merchant/" target="_blank" rel="noreferrer">Open merchant QR codes <ArrowRight size={15} /></a>
  </div>;
}
