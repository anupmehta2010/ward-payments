import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Copy, Download, Landmark, Phone, Search, ShieldCheck, Wifi, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { downloadText } from './exports';
import { amountInPaise, billers, DEMO_ID, money, people, recentMatch, type Person, type Transaction } from './model';
import { PaymentQR } from './payment-qr';
import { Avatar } from './views';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      element?.close();
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => heading.current?.focus(), [title]);
  return <dialog ref={dialog} className="dialog" aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-content"><header className="dialog-head"><h2 id="dialog-title" tabIndex={-1} ref={heading}>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21} /></button></header>{children}</div>
  </dialog>;
}

type PayOptions = { person?: Person; paise?: number; category?: Transaction['category']; scanned?: boolean };
type Copy = (text: string, success: string) => void;
export type PaymentResult = { kind: 'paid' | 'duplicate'; item: Transaction } | { kind: 'insufficient' };

const paySteps = [
  { key: 'recipient', label: 'Recipient' },
  { key: 'amount', label: 'Amount' },
  { key: 'review', label: 'Review' },
] as const;

function PaymentSteps({ current }: { current: string }) {
  return <ol className="payment-steps" aria-label="Payment steps">{paySteps.map(({ key, label }, index) =>
    <li key={key} aria-current={key === current ? 'step' : undefined}><span aria-hidden="true">{index + 1}. </span>{label}</li>
  )}</ol>;
}

export function PayFlow({ options, balance, payments, onConfirm, onCopy, onDone }: { options: PayOptions; balance: number; payments: Transaction[]; onConfirm: (person: Person, amount: number, category: Transaction['category'], note: string, duplicateId?: string) => PaymentResult; onCopy: Copy; onDone: () => void }) {
  const [person, setPerson] = useState(options.person);
  const [step, setStep] = useState(options.person ? 'amount' : 'recipient');
  const [query, setQuery] = useState('');
  const [amount, setAmount] = useState(options.paise ? (options.paise / 100).toFixed(2) : '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [duplicate, setDuplicate] = useState<Transaction>();
  const [receipt, setReceipt] = useState<Transaction>();
  const focusTarget = useRef<HTMLElement | null>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (step !== previousStep.current || receipt) focusTarget.current?.focus();
    previousStep.current = step;
  }, [step, receipt]);
  const paise = amountInPaise(amount);
  const paymentType = options.category ?? 'Transfer';
  const search = query.trim().toLowerCase();
  const matches = people.filter(item => `${item.name} ${item.handle}`.toLowerCase().includes(search));
  const canUseHandle = /^[a-z0-9][a-z0-9._-]{1,63}@[a-z0-9][a-z0-9.-]{1,31}$|^[6-9]\d{9}$/.test(search);
  const presets = options.paise === undefined ? [10000, 25000, 50000].filter(value => value <= balance) : [];

  function changeRecipient() {
    setError('');
    setQuery('');
    setStep('recipient');
  }

  function changeAmount(value: string) {
    setAmount(value);
    setError('');
  }

  function choose(recipient: Person) {
    setPerson(recipient);
    setError('');
    setStep('amount');
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (paise < 1) return setError('Enter an amount greater than ₹0, with up to two decimal places.');
    if (paise > balance) return setError('This amount exceeds your demo balance.');
    setError('');
    setDuplicate(person ? recentMatch(payments, person, paise) : undefined);
    setStep('review');
  }

  if (receipt) return <div className="flow" ref={element => { focusTarget.current = element; }} tabIndex={-1} aria-label="Demo payment receipt"><Receipt item={receipt} fresh onCopy={onCopy} /><button className="primary-button full" onClick={onDone}>Done <Check size={17} /></button></div>;

  if (step === 'recipient') return <div className="flow">
    <PaymentSteps current={step} />
    <p className="flow-copy">Find a demo contact or enter a UPI ID or mobile number.</p>
    <label className="search-field"><Search size={18} /><input ref={element => { focusTarget.current = element; }} value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, UPI ID or mobile number" aria-label="Find recipient" maxLength={100} /></label>
    <div className="choices">{matches.map(recipient => <button key={recipient.handle} onClick={() => choose(recipient)}><Avatar person={recipient} /><span><strong>{recipient.name}</strong><small>{recipient.handle}</small></span><ChevronRight size={17} /></button>)}</div>
    {!matches.length && canUseHandle && <button className="primary-button full" onClick={() => choose({ name: 'Entered recipient', handle: search, initials: 'UP', colour: 'sky' })}>Use entered details <ArrowRight size={17} /></button>}
    {!matches.length && !canUseHandle && <p className="flow-copy">No contact found. Enter a complete UPI ID or 10-digit mobile number.</p>}
  </div>;

  if (!person) return null;
  const hasDemoIdentity = person.handle.endsWith('@ward-demo') && person.name !== 'Entered recipient';
  return <div className="flow">
    <PaymentSteps current={step} />
    <div className="identity"><Avatar person={person} /><div><strong>{person.name}</strong><small>{person.handle}</small></div>{options.scanned && <span className="neutral-pill">Demo merchant</span>}{step === 'amount' && options.person && options.paise === undefined && <button className="text-button change-recipient" aria-label="Change recipient" onClick={changeRecipient}>Change</button>}</div>
    {!hasDemoIdentity && <p className="demo-notice"><CircleHelp size={17} /> WARD can’t verify the name for this recipient. The payment is simulated.</p>}
    {step === 'amount' ? <form className="flow" onSubmit={review}>
      <label className="field payment-amount"><span>Amount</span><span className="amount-field"><span aria-hidden="true">₹</span><input ref={element => { focusTarget.current = element; }} aria-label="Amount" inputMode="decimal" value={amount} maxLength={11} placeholder="0.00" onChange={event => changeAmount(event.target.value)} aria-describedby={error ? 'pay-error' : undefined} /></span></label>
      {presets.length > 0 && <div className="amount-presets" role="group" aria-label="Quick amounts">{presets.map(value => <button key={value} type="button" aria-pressed={paise === value} onClick={() => changeAmount(String(value / 100))}>₹{value / 100}</button>)}</div>}
      <label className="field"><span>Note <small>optional</small></span><input value={note} onChange={event => setNote(event.target.value)} maxLength={80} placeholder="What’s it for?" /></label>
      {error && <p id="pay-error" className="error" role="alert">{error}</p>}
      <div className="flow-buttons">{!options.person && <button type="button" className="secondary-button" onClick={changeRecipient}><ChevronLeft size={17} /> Back</button>}<button className="primary-button" type="submit">Review payment <ArrowRight size={17} /></button></div>
    </form> : <>
      <div className="review-amount" tabIndex={-1} ref={element => { focusTarget.current = element; }}><span>Total to pay</span><strong>{money(paise)}</strong></div>
      <dl className="receipt-details"><div><dt>Pay from</dt><dd><Landmark size={17} /> Demo savings •• 4821</dd></div>{note.trim() && <div><dt>Note</dt><dd>{note.trim()}</dd></div>}</dl>
      <p className="demo-notice"><ShieldCheck size={18} /> Check the recipient and amount before confirming your demo payment.</p>
      {duplicate && <div className="payment-warning" role="status"><Clock3 size={18} /><div><strong>Possible duplicate payment</strong><p>A payment to this recipient for {money(duplicate.paise)} was recorded in the last 10 minutes. Check Activity if you meant to pay only once.</p></div></div>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="flow-buttons"><button className="secondary-button" onClick={() => { setError(''); setStep('amount'); }}><ChevronLeft size={17} /> Edit</button><button className="primary-button" onClick={() => {
        const result = onConfirm(person, paise, paymentType, note.trim(), duplicate?.id);
        if (result.kind === 'paid') setReceipt(result.item);
        else if (result.kind === 'duplicate') { setError(''); setDuplicate(result.item); }
        else setError('Your demo balance is too low. Edit the amount to try again.');
      }}>{duplicate ? 'Confirm another payment' : 'Confirm demo payment'} <Check size={17} /></button></div>
    </>}
  </div>;
}

export function Bills({ onBiller }: { onBiller: (biller: typeof billers[number]) => void }) {
  const icons = [Zap, Phone, Wifi];
  return <div className="flow"><p className="flow-copy">Choose a sample bill to review and pay.</p><div className="choices">
    {billers.map((biller, index) => {
      const Icon = icons[index];
      return <button key={biller.handle} onClick={() => onBiller(biller)}><Avatar person={biller}><Icon size={19} /></Avatar><span><strong>{biller.type}</strong><small>{biller.name}</small></span><strong>{money(biller.amount)}</strong><ChevronRight size={16} /></button>;
    })}
  </div></div>;
}

export function Receive({ name, onCopy }: { name: string; onCopy: Copy }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  return <div className="flow receive-flow">
    <div className="receive-large"><PaymentQR value={`WARD-DEMO:${DEMO_ID}`} /></div>
    <div className="receive-name"><strong>{name}</strong><small>{DEMO_ID}</small></div>
    <p className="flow-copy center">Share these details with someone who needs to pay you. This QR contains demo data.</p>
    <button className="secondary-button full" onClick={() => onCopy(DEMO_ID, 'Demo UPI ID copied')}><Copy size={17} /> Copy demo UPI ID</button>
    <form className="flow request-form" onSubmit={event => {
      event.preventDefault();
      const value = amountInPaise(amount);
      if (value < 1) return setError('Enter a valid amount greater than ₹0.');
      onCopy(`WARD demo request for ${money(value)} from ${name} (${DEMO_ID}).`, 'Demo request copied');
    }}><label className="field"><span>Request amount</span><input aria-label="Request amount" inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); setError(''); }} placeholder="₹ 0.00" maxLength={11} /></label>{error && <p className="error" role="alert">{error}</p>}<button className="primary-button full" type="submit">Copy request message <Copy size={16} /></button></form>
  </div>;
}

export function Receipt({ item, fresh = false, onCopy, onRepeat }: { item: Transaction; fresh?: boolean; onCopy: Copy; onRepeat?: () => void }) {
  const received = item.direction === 'received';
  const dateLabel = new Date(item.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
  const Icon = item.status === 'Completed' ? Check : item.status === 'Pending' ? CircleHelp : X;
  const statusText = fresh ? 'Demo payment complete' : `${item.status} · Demo`;
  return <div className="flow">
    <div className="receipt-top"><span className={`receipt-state ${item.status.toLowerCase()}`}><Icon size={26} /></span><strong>{money(item.paise)}</strong><span role={fresh ? 'status' : undefined}>{statusText}</span></div>
    <div className="identity"><Avatar person={item.person} /><div><small>{received ? 'From' : 'To'}</small><strong>{item.person.name}</strong><small>{item.person.handle}</small></div>{received ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</div>
    <dl className="receipt-details"><div><dt>Date</dt><dd>{dateLabel}</dd></div><div><dt>Category</dt><dd>{item.category}</dd></div><div><dt>Reference</dt><dd>{item.id}</dd></div>{item.note && <div><dt>Note</dt><dd>{item.note}</dd></div>}</dl>
    {item.status === 'Pending' && <div className="payment-warning"><Clock3 size={18} /><div><strong>Wait for a final status</strong><p>This sample represents a pending payment. Open the existing payment to check its status before sending money again.</p></div></div>}
    {item.status === 'Failed' && <div className="payment-warning"><X size={18} /><div><strong>Payment did not go through</strong><p>Your demo balance was not debited. Check the details before starting another payment.</p></div></div>}
    <div className="receipt-actions"><button className="secondary-button" onClick={() => onCopy(item.id, 'Reference copied')}><Copy size={16} /> Copy reference</button><button className="secondary-button" onClick={() => downloadText(`${item.id}.txt`, `WARD DEMO PAYMENT RECORD\n${item.status}\n${received ? 'From' : 'To'} ${item.person.name} (${item.person.handle})\n${money(item.paise)}\n${dateLabel}\n${item.id}${item.note ? `\nNote: ${item.note}` : ''}\nSimulated transaction.`, 'text/plain;charset=utf-8')}><Download size={17} /> {item.status === 'Completed' ? 'Download receipt' : 'Download details'}</button></div>
    {onRepeat && item.direction === 'sent' && item.status !== 'Pending' && <button className="primary-button full" onClick={onRepeat}>{item.status === 'Failed' ? 'Review a new payment' : 'Pay again'} <ArrowRight size={17} /></button>}
  </div>;
}
