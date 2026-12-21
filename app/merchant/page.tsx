import Link from 'next/link';
import Image from 'next/image';
import { merchantCode, merchants, money } from '../model';
import { PaymentQR } from '../payment-qr';
import { ThemeSwitch } from '../theme-switch';

export default function MerchantPage() {
  return <main className="merchant-page">
    <header className="merchant-nav"><Link className="brand" aria-label="Back to WARD" href="/"><Image src="/mark.svg" alt="" width={39} height={39} /><span>WARD</span></Link><ThemeSwitch /></header>
    <header className="page-intro"><div><h1>Demo merchant counter<span>.</span></h1><p>On your phone, open Scan &amp; pay, tap Take QR photo, and capture either code.</p></div></header>
    <div className="merchant-grid">{merchants.map(merchant => <section className="panel merchant-card" key={merchant.person.handle}>
      <div className="merchant-code"><PaymentQR value={merchantCode(merchant)} /></div>
      <h2>{merchant.person.name}</h2><p>{merchant.item}</p><strong>{money(merchant.paise)}</strong>
    </section>)}</div>
  </main>;
}
