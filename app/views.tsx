import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChevronRight, CircleHelp, Clock3, Coffee, Copy, CreditCard, Download, Eye, EyeOff, History, House, Landmark, Plus, QrCode, ReceiptText, ScanLine, Search, ShieldCheck, ShoppingBag, UserRound, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { downloadActivity } from './exports';
import { DEMO_ID, money, people, shortDate, weekSpending, type Person, type Transaction } from './model';
import { PaymentQR } from './payment-qr';

export type Page = 'home' | 'activity' | 'wallet' | 'help';
export type Action = 'scan' | 'send' | 'receive' | 'bills';

export const navigation = [
  { page: 'home', label: 'Overview', phone: 'Home', icon: House },
  { page: 'activity', label: 'Activity', phone: 'Activity', icon: History },
  { page: 'wallet', label: 'Account', phone: 'Account', icon: UserRound },
  { page: 'help', label: 'Help & safety', phone: 'Help', icon: CircleHelp },
] as const;

const actions = [
  { key: 'scan', label: 'Scan & pay', icon: ScanLine, colour: 'primary' },
  { key: 'send', label: 'Send money', icon: ArrowUpRight, colour: 'mint' },
  { key: 'receive', label: 'Receive', icon: ArrowDownLeft, colour: 'lavender' },
  { key: 'bills', label: 'Pay bills', icon: ReceiptText, colour: 'sand' },
] as const;

export function Avatar({ person, children }: { person: Pick<Person, 'initials' | 'colour'>; children?: ReactNode }) {
  return <span className={`avatar ${person.colour}`} aria-hidden="true">{children ?? person.initials}</span>;
}

export function ProfileAvatar({ name }: { name: string }) {
  const initials = name.split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase();
  return <Avatar person={{ initials, colour: 'mint' }} />;
}

export function TransactionList({ items, today, onReceipt }: { items: Transaction[]; today: string; onReceipt: (item: Transaction) => void }) {
  return <ul className="transactions">
    {items.map(item => {
      const Icon = { 'Food & drink': Coffee, 'Bill payment': Zap, Shopping: ShoppingBag, Transfer: null }[item.category];
      const received = item.direction === 'received';
      return <li key={item.id}>
        <button className="transaction" onClick={() => onReceipt(item)}>
          <Avatar person={item.person}>{Icon ? <Icon size={19} /> : undefined}</Avatar>
          <span className="transaction-name"><strong>{item.person.name}</strong><small><span className="transaction-note">{item.note || item.category}</span><span aria-hidden="true">·</span><time dateTime={item.date}>{shortDate(item.date, today)}</time></small></span>
          <span className={`transaction-value ${received && item.status === 'Completed' ? 'incoming' : ''}`}>
            <strong>{item.status === 'Completed' ? (received ? '+' : '−') : ''}{money(item.paise)}</strong>
            <small className={`status ${item.status.toLowerCase()}`}>{item.status}</small>
          </span>
          <ChevronRight className="transaction-arrow" size={16} aria-hidden="true" />
        </button>
      </li>;
    })}
  </ul>;
}

export function Balance({ balance, hidden, onToggle, onWallet }: { balance: number; hidden: boolean; onToggle: () => void; onWallet: () => void }) {
  const [whole, decimal] = money(balance).split('.');
  return <section className="balance-card" aria-label="Demo balance">
    <div className="balance-content">
      <span className="balance-caption"><span className="balance-dot" /> Available balance</span>
      <div className="balance-value">
        <span>{hidden ? '₹ •••••' : <>{whole}<small>.{decimal}</small></>}</span>
        <button className="balance-eye" onClick={onToggle} aria-label={hidden ? 'Show balance' : 'Hide balance'}>{hidden ? <EyeOff size={19} /> : <Eye size={19} />}</button>
      </div>
      <button className="bank-chip" onClick={onWallet}><Landmark size={16} /> Demo savings <span>•• 4821</span><ArrowUpRight size={15} /></button>
    </div>
    <div className="balance-art" aria-hidden="true" />
  </section>;
}

function QuickActions({ onAction }: { onAction: (action: Action) => void }) {
  return <section className="panel quick-panel">
    <div className="section-head"><h2>Move money</h2></div>
    <div className="actions-grid">{actions.map(({ key, label, icon: Icon, colour }) => (
      <button className={`action ${key === 'scan' ? 'action-main' : ''}`} key={key} onClick={() => onAction(key)}>
        <span className={`action-icon ${colour}`}><Icon size={21} /></span><span className="action-title"><strong>{label}</strong>{key === 'scan' && <small aria-hidden="true">Use a merchant QR</small>}</span>{key === 'scan' && <ArrowUpRight className="action-arrow" size={19} aria-hidden="true" />}
      </button>
    ))}</div>
  </section>;
}

function People({ onPay, onNew }: { onPay: (person: Person) => void; onNew: () => void }) {
  return <section className="panel people-panel">
    <div className="section-head"><h2>People</h2><button className="text-button" onClick={onNew}>New payment <ArrowUpRight size={15} /></button></div>
    <div className="people-grid">
      {people.map(person => <button className="person" key={person.handle} onClick={() => onPay(person)} aria-label={`Pay ${person.name}`}><Avatar person={person} /><span>{person.name.split(' ')[0]}</span></button>)}
      <button className="person" onClick={onNew}><span className="avatar add-avatar"><Plus size={23} /></span><span>New</span></button>
    </div>
  </section>;
}

function ReceiveCard({ onReceive, onCopy }: { onReceive: () => void; onCopy: () => void }) {
  return <section className="panel receive-card">
    <div className="section-head"><h2>Receive money</h2><span className="receive-mark"><QrCode size={18} /></span></div>
    <div className="receive-body">
      <button className="qr-button" aria-label="Open my QR code" onClick={onReceive}><PaymentQR value={`WARD-DEMO:${DEMO_ID}`} /></button>
      <div><span className="muted small">Your demo UPI ID</span><strong>{DEMO_ID}</strong><button className="text-button" onClick={onCopy}><Copy size={14} /> Copy ID</button></div>
    </div>
  </section>;
}

function Spending({ transactions, today }: { transactions: Transaction[]; today: string }) {
  const [selected, selectDay] = useState(6);
  const days = weekSpending(transactions, today);
  const max = Math.max(1, ...days.map(day => day.amount));
  const total = days.reduce((sum, day) => sum + day.amount, 0);
  return <section className="panel spending-panel">
    <div className="section-head"><h2>Spending</h2><span className="neutral-pill">Last 7 days</span></div>
    <p className="spending-total">{money(total)}</p>
    <div className="chart" role="group" aria-label="Spending by day">
      {days.map((day, index) => <button className="chart-column" key={day.label} aria-label={`${day.label}, ${money(day.amount)}`} aria-pressed={index === selected} onClick={() => selectDay(index)}><span className="chart-track"><span className={index === selected ? 'today-bar' : ''} style={{ height: `${day.amount / max * 100}%` }} /></span><small>{day.label}</small></button>)}
    </div>
    <p className="chart-detail" aria-live="polite"><span>{selected === 6 ? 'Today' : days[selected].label}</span><strong>{money(days[selected].amount)}</strong></p>
  </section>;
}

function PaymentFollowUp({ item, onReceipt }: { item?: Transaction; onReceipt: (item: Transaction) => void }) {
  return <section className={`panel follow-up-panel${item ? ' has-follow-up' : ''}`} aria-labelledby="follow-up-title"><div className="section-head"><h2 id="follow-up-title">Payment follow-up</h2>{item && <span className="follow-up-indicator" aria-hidden="true" />}</div>
    {item ? <button className="follow-up" onClick={() => onReceipt(item)}><span className="action-icon sand"><Clock3 size={21} /></span><span><strong>{item.person.name}</strong><small>{item.status} · {money(item.paise)}</small></span><ChevronRight size={17} /></button> : <p className="muted small">Your payments are up to date.</p>}
  </section>;
}

const recentFilters = ['All', 'Sent', 'Received'] as const;

function RecentActivity({ items, today, onMore, onReceipt }: { items: Transaction[]; today: string; onMore: () => void; onReceipt: (item: Transaction) => void }) {
  const [direction, setDirection] = useState<typeof recentFilters[number]>('All');
  const entries = items.filter(item => direction === 'All' || item.direction === direction.toLowerCase()).slice(0, 5);
  return <section className="panel activity-panel" aria-labelledby="recent-title">
    <div className="section-head"><h2 id="recent-title">Recent activity</h2><button className="text-button" onClick={onMore}>View all <ArrowUpRight size={15} /></button></div>
    <div className="recent-filters" role="group" aria-label="Filter recent activity">
      {recentFilters.map(value => <button key={value} aria-pressed={value === direction} onClick={() => setDirection(value)}>{value}</button>)}
    </div>
    {entries.length ? <TransactionList items={entries} today={today} onReceipt={onReceipt} /> : <p className="recent-empty">No {direction.toLowerCase()} payments yet.</p>}
  </section>;
}

export function Dashboard({ balance, hidden, name, transactions, today, onToggle, onPage, onAction, onPay, onReceipt, onCopy }: {
  balance: number; hidden: boolean; name: string; transactions: Transaction[]; today: string; onToggle: () => void; onPage: (page: Page) => void;
  onAction: (action: Action) => void; onPay: (person: Person) => void; onReceipt: (item: Transaction) => void; onCopy: () => void;
}) {
  const followUp = transactions.find(item => item.status === 'Pending') ?? transactions.find(item => item.status === 'Failed');
  const date = new Date(`${today}T12:00:00Z`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return <>
    <header className="page-intro dashboard-intro"><div><h1>Hello, {name.split(' ')[0]}<span>.</span></h1></div><time dateTime={today}>{date}</time></header>
    <div className="dashboard home-grid">
      <Balance balance={balance} hidden={hidden} onToggle={onToggle} onWallet={() => onPage('wallet')} />
      <QuickActions onAction={onAction} />
      <People onPay={onPay} onNew={() => onAction('send')} />
      <PaymentFollowUp item={followUp} onReceipt={onReceipt} />
      <RecentActivity items={transactions} today={today} onMore={() => onPage('activity')} onReceipt={onReceipt} />
      <Spending transactions={transactions} today={today} />
      <ReceiveCard onReceive={() => onAction('receive')} onCopy={onCopy} />
    </div>
  </>;
}

export const filters = ['All', 'Sent', 'Received', 'Pending', 'Failed'] as const;
export type Filter = typeof filters[number];

export function Activity({ items, today, filter, query, onFilter, onQuery, onReceipt, searchRequested, onSearchHandled }: { items: Transaction[]; today: string; filter: Filter; query: string; onFilter: (filter: Filter) => void; onQuery: (value: string) => void; onReceipt: (item: Transaction) => void; searchRequested: boolean; onSearchHandled: (requested: boolean) => void }) {
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!searchRequested) return;
    searchInput.current?.focus();
    onSearchHandled(false);
  }, [searchRequested, onSearchHandled]);
  const search = query.trim().toLowerCase();
  const visible = items.filter(item => {
    const matchesFilter = filter === 'All' || item.direction === filter.toLowerCase() || item.status === filter;
    const matchesSearch = [item.person.name, item.person.handle, item.category, item.id, item.note, item.date.slice(0, 10), shortDate(item.date, today), money(item.paise), (item.paise / 100).toString()].some(value => value?.toLowerCase().includes(search));
    return matchesFilter && matchesSearch;
  });
  return <>
    <header className="page-intro"><div><h1>Activity<span>.</span></h1><p>Find a payment, check its status, or save a receipt.</p></div></header>
    <section className="panel full-activity">
      <label className="search-field"><Search size={19} /><input ref={searchInput} value={query} onChange={event => onQuery(event.target.value)} placeholder="Search payments" aria-label="Search payments" type="search" /></label>
      <div className="filters" aria-label="Filter payments">{filters.map(value => <button key={value} aria-pressed={filter === value} onClick={() => onFilter(value)}>{value}</button>)}</div>
      {visible.length > 0 && <div className="activity-tools"><span className="muted small">{visible.length} {visible.length === 1 ? 'payment' : 'payments'}</span><button className="text-button" onClick={() => downloadActivity(visible)}><Download size={16} /> Export CSV</button></div>}
      {visible.length ? <TransactionList items={visible} today={today} onReceipt={onReceipt} /> : <div className="empty"><Search /><h2>No matching payments</h2><button className="text-button" onClick={() => { onQuery(''); onFilter('All'); }}>Clear filters <ArrowRight size={15} /></button></div>}
    </section>
  </>;
}

export function WalletView({ balance, hidden, name, onRename, onToggle, onReceive, onCopy }: { balance: number; hidden: boolean; name: string; onRename: (name: string) => void; onToggle: () => void; onReceive: () => void; onCopy: () => void }) {
  return <><header className="page-intro"><div><h1>Account<span>.</span></h1><p>Manage how you appear and what’s visible in WARD.</p></div></header>
    <div className="dashboard wallet-grid">
      <section className="panel account-panel">
        <div className="section-head"><h2>Demo savings</h2><span className="neutral-pill">Primary</span></div>
        <div className="account-line"><span className="action-icon mint"><CreditCard size={21} /></span><div><strong>WARD demo account</strong><small>Savings account ending in 4821</small></div></div>
        <div className="account-line account-balance"><div><small>Available balance</small><strong>{hidden ? '₹ •••••' : money(balance)}</strong></div></div>
      </section>
      <ReceiveCard onReceive={onReceive} onCopy={onCopy} />
      <section className="panel account-profile"><div className="section-head"><h2>Profile</h2><ProfileAvatar name={name} /></div>
        <form className="profile-form" key={name} onSubmit={event => { event.preventDefault(); onRename(String(new FormData(event.currentTarget).get('displayName') ?? '')); }}>
          <label className="field"><span>Display name</span><input name="displayName" defaultValue={name} required maxLength={36} /></label>
          <button className="primary-button" type="submit">Save name</button>
        </form><p className="muted small">Saved in this browser.</p></section>
      <section className="panel account-privacy"><h2>Privacy</h2><button className="privacy-toggle" role="switch" aria-checked={hidden} aria-label="Hide balance" onClick={onToggle}><span>{hidden ? <EyeOff size={19} /> : <Eye size={19} />} Hide balance</span><span className="switch-track" /></button><p className="muted small">Hide the available balance on Overview and Account.</p></section>
    </div>
  </>;
}

export function Help() {
  return <><header className="page-intro"><div><h1>Help & safety<span>.</span></h1><p>Know what to check at each step of a payment.</p></div></header>
    <section className="panel help-panel"><div className="section-head"><h2>Payment questions</h2><ShieldCheck size={22} /></div>
      <details open><summary>Does WARD move real money?</summary><p>WARD is a frontend demo. Payments, balances, billers and receipts are simulated and stay in this browser.</p></details>
      <details><summary>What should I check before paying?</summary><p>Review the recipient name, UPI ID and amount before confirming. Use WARD’s sample contacts or merchant QR to try the flow.</p></details>
      <details><summary>How do I receive money?</summary><p>Share your demo QR or copy your ID from Receive money. In a real UPI app, the sender authorises the payment.</p></details>
      <details><summary>Where can I find a payment or receipt?</summary><p>Open Activity, search by name or reference, then select the payment. Its receipt shows the amount, status and reference.</p></details>
      <details><summary>What should I do when a payment is pending?</summary><p>Open the existing payment and wait for a final status before paying again. The demo pending payment is a sample so you can see how WARD presents it.</p></details>
    </section>
  </>;
}
