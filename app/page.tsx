'use client';

import { ArrowRight, Check, ChevronDown, FlaskConical, ScanLine, Search, ShieldCheck, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Bills, Modal, PayFlow, Receipt, Receive, type PaymentResult } from './flows';
import { DEMO_ID, DEMO_NAME, paymentDay, recentMatch, seedTransactions, START_BALANCE, STORAGE_KEY, type Person, type Transaction } from './model';
import { Scanner } from './qr';
import { ThemeSwitch } from './theme-switch';
import { Activity, Dashboard, Help, navigation, ProfileAvatar, WalletView, type Action, type Filter, type Page } from './views';

type Sheet = { kind: Action | 'receipt'; person?: Person; paise?: number; category?: Transaction['category']; receipt?: Transaction; scanned?: boolean };
type WalletState = { hidden: boolean; payments: Transaction[]; startedOn?: string; name?: string };
type Notice = { message: string; success: boolean; copyText?: string };

const storeEvent = 'ward:storage';
const serverSnapshot = '';
const starter: WalletState = { hidden: false, payments: [] };
let volatileSnapshot: string | undefined;

function readSnapshot() {
  if (volatileSnapshot !== undefined) return volatileSnapshot;
  try { return localStorage.getItem(STORAGE_KEY) ?? ''; } catch { return ''; }
}

function getWallet(raw: string): WalletState {
  try {
    const state: WalletState = JSON.parse(raw);
    return typeof state.hidden === 'boolean' && Array.isArray(state.payments) ? state : starter;
  } catch { return starter; }
}

function saveWallet(wallet: WalletState) {
  const value = JSON.stringify(wallet);
  try { localStorage.setItem(STORAGE_KEY, value); volatileSnapshot = undefined; } catch { volatileSnapshot = value; }
  window.dispatchEvent(new Event(storeEvent));
}

function subscribeToWallet(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(storeEvent, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(storeEvent, callback);
  };
}

function readPage(): Page {
  const hash = window.location.hash.slice(1);
  return navigation.find(item => item.page === hash)?.page ?? 'home';
}

function subscribeToPage(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function getBalance(wallet: WalletState) {
  return wallet.payments.reduce((sum, item) => item.status === 'Completed' ? sum + (item.direction === 'sent' ? -item.paise : item.paise) : sum, START_BALANCE);
}

const titles = { send: 'Send money', scan: 'Scan & pay', receive: 'Receive money', bills: 'Pay bills', receipt: 'Payment details' };
const subscribeToDay = () => () => {};
const buildDay = '2026-12-16';

function NoticeBox({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  return <div className="notice-box">
    <div role="status">{notice.success && <Check size={17} />} <span>{notice.message}</span></div>
    {notice.copyText && <><input className="manual-copy" aria-label="Text to copy manually" value={notice.copyText} readOnly onFocus={event => event.currentTarget.select()} /><button className="notice-dismiss" aria-label="Dismiss message" onClick={onDismiss}><X size={17} /></button></>}
  </div>;
}

export default function Ward() {
  const snapshot = useSyncExternalStore(subscribeToWallet, readSnapshot, () => serverSnapshot);
  const page = useSyncExternalStore(subscribeToPage, readPage, () => 'home' as Page);
  const today = useSyncExternalStore(subscribeToDay, () => paymentDay(), () => buildDay);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [filter, setFilter] = useState<Filter>('All');
  const [query, setQuery] = useState('');
  const [searchRequested, setSearchRequested] = useState(false);
  const [toast, setToast] = useState<Notice>();
  const wallet = useMemo(() => getWallet(snapshot), [snapshot]);
  const startedOn = wallet.startedOn ?? today;
  const sample = useMemo(() => seedTransactions(startedOn), [startedOn]);
  const transactions = [...wallet.payments, ...sample];
  const balance = getBalance(wallet);
  const name = typeof wallet.name === 'string' && wallet.name.trim() ? wallet.name : DEMO_NAME;

  useEffect(() => {
    if (!toast || toast.copyText) return;
    const timer = window.setTimeout(() => setToast(undefined), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function goTo(target: Page) {
    window.location.hash = target;
    window.scrollTo({ top: 0 });
  }

  function toggleBalance() {
    const current = getWallet(readSnapshot());
    saveWallet({ ...current, startedOn, hidden: !current.hidden });
  }

  function rename(value: string) {
    const displayName = value.trim().replace(/\s+/g, ' ').slice(0, 36);
    if (!displayName) { setToast({ message: 'Enter a display name.', success: false }); return; }
    saveWallet({ ...getWallet(readSnapshot()), startedOn, name: displayName });
    setToast({ message: 'Display name saved', success: true });
  }

  async function copy(value: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      setToast({ message, success: true });
    } catch {
      setToast({ message: 'Select the text to copy it.', success: false, copyText: value });
    }
  }

  function confirmPayment(person: Person, paise: number, category: Transaction['category'], note: string, duplicateId?: string): PaymentResult {
    const current = getWallet(readSnapshot());
    if (paise < 1 || paise > getBalance(current)) return { kind: 'insufficient' };
    const duplicate = recentMatch(current.payments, person, paise);
    if (duplicate && duplicate.id !== duplicateId) return { kind: 'duplicate', item: duplicate };
    const item: Transaction = {
      id: `WARD-DEMO-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`,
      person, paise, category, note, direction: 'sent', status: 'Completed', date: new Date().toISOString(),
    };
    saveWallet({ ...current, startedOn, payments: [item, ...current.payments] });
    return { kind: 'paid', item };
  }

  const open = (kind: Action) => setSheet({ kind });
  const closeSheet = () => { setSheet(null); setToast(undefined); };
  const onReceipt = (receipt: Transaction) => setSheet({ kind: 'receipt', receipt });
  const copyId = () => void copy(DEMO_ID, 'Demo UPI ID copied');
  function startSearch() {
    setSearchRequested(true);
    goTo('activity');
  }

  return <div className="app-shell">
    <a className="skip-link" href="#ward-content" onClick={event => { event.preventDefault(); document.getElementById('ward-content')?.focus(); }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#home" onClick={() => goTo('home')} aria-label="WARD home"><Image src="/mark.svg" alt="" width={42} height={42} /><span>WARD</span></a>
      <nav className="side-nav" aria-label="Main navigation">{navigation.map(({ page: target, label, icon: Icon }) => <a href={`#${target}`} key={target} className={page === target ? 'selected' : ''} aria-current={page === target ? 'page' : undefined} onClick={() => goTo(target)}><Icon size={20} />{label}</a>)}</nav>
      <div className="sidebar-bottom">
        <a className="safety-link" href="#help" onClick={() => goTo('help')}><span className="safety-icon"><ShieldCheck size={20} /></span><span><strong>Pay with care</strong><small>Payment safety tips</small></span><ArrowRight size={15} /></a>
        <button className="sidebar-profile" onClick={() => goTo('wallet')}><ProfileAvatar name={name} /><span><strong>{name}</strong><small>Personal account</small></span></button>
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="topbar-inner">
        <a className="brand mobile-brand" href="#home" onClick={() => goTo('home')} aria-label="WARD home"><Image src="/mark.svg" alt="" width={34} height={34} /><span>WARD</span></a>
        <button className="topbar-search" aria-label="Find a payment" onClick={startSearch}><Search size={18} /><span>Find a payment</span></button>
        <div className="topbar-right"><span className="demo-tag"><FlaskConical size={14} /> Demo mode</span><ThemeSwitch /><button className="profile-button" aria-label="Open account" onClick={() => goTo('wallet')}><ProfileAvatar name={name} /><ChevronDown size={15} /></button></div>
      </div></header>
      <main id="ward-content" className="content" tabIndex={-1}>
        {page === 'home' && <Dashboard balance={balance} hidden={wallet.hidden} name={name} transactions={transactions} today={today} onToggle={toggleBalance} onPage={goTo} onAction={open} onPay={person => setSheet({ kind: 'send', person })} onReceipt={onReceipt} onCopy={copyId} />}
        {page === 'activity' && <Activity items={transactions} today={today} filter={filter} query={query} onFilter={setFilter} onQuery={setQuery} onReceipt={onReceipt} searchRequested={searchRequested} onSearchHandled={setSearchRequested} />}
        {page === 'wallet' && <WalletView balance={balance} hidden={wallet.hidden} name={name} onRename={rename} onToggle={toggleBalance} onReceive={() => open('receive')} onCopy={copyId} />}
        {page === 'help' && <Help />}
        <footer className="footer"><span>WARD · Wallet, Activity, Receive, Details</span><span>Simulated payments</span></footer>
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.slice(0, 2).map(({ page: target, phone, icon: Icon }) => <a href={`#${target}`} key={target} aria-current={page === target ? 'page' : undefined} onClick={() => goTo(target)}><Icon size={21} /><span>{phone}</span></a>)}<button className="mobile-scan" onClick={() => open('scan')}><span><ScanLine size={23} /></span>Scan</button>{navigation.slice(2).map(({ page: target, phone, icon: Icon }) => <a href={`#${target}`} key={target} aria-current={page === target ? 'page' : undefined} onClick={() => goTo(target)}><Icon size={21} /><span>{phone}</span></a>)}</nav>
    {!sheet && toast && <div className="toast"><NoticeBox notice={toast} onDismiss={() => setToast(undefined)} /></div>}
    {sheet && <Modal title={titles[sheet.kind]} onClose={closeSheet}>
      {sheet.kind === 'send' && <PayFlow options={sheet} balance={balance} payments={wallet.payments} onConfirm={confirmPayment} onCopy={copy} onDone={closeSheet} />}
      {sheet.kind === 'scan' && <Scanner onScan={merchant => setSheet({ kind: 'send', person: merchant.person, category: merchant.category, paise: merchant.paise, scanned: true })} />}
      {sheet.kind === 'receive' && <Receive name={name} onCopy={copy} />}
      {sheet.kind === 'bills' && <Bills onBiller={biller => setSheet({ kind: 'send', person: biller, paise: biller.amount, category: 'Bill payment' })} />}
      {sheet.kind === 'receipt' && sheet.receipt && <Receipt item={sheet.receipt} onCopy={copy} onRepeat={() => {
        const item = sheet.receipt;
        if (item) setSheet({ kind: 'send', person: item.person, paise: item.paise, category: item.category });
      }} />}
      {toast && <div className="dialog-toast"><NoticeBox notice={toast} onDismiss={() => setToast(undefined)} /></div>}
    </Modal>}
  </div>;
}
