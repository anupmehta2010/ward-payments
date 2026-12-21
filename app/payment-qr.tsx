import { create } from 'qrcode';

export function PaymentQR({ value }: { value: string }) {
  const { size, data } = create(value).modules;
  const path: string[] = [];
  data.forEach((point, index) => {
    if (point) path.push(`M${index % size + 4} ${Math.floor(index / size) + 4}h1v1h-1z`);
  });
  return <svg className="payment-qr" viewBox={`0 0 ${size + 8} ${size + 8}`} role="img" aria-label="WARD demo QR code" shapeRendering="crispEdges"><rect width="100%" height="100%" fill="white" /><path d={path.join('')} fill="#16392e" /></svg>;
}
