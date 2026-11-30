/**
 * Komponen UI kecil yang meniru tampilan dashboard asli JudolGuard
 * (warna badge, label, tombol) untuk dipakai berulang di simulasi landing page.
 */
import * as React from 'react';

import type { DemoComment, DemoKeyword, DemoVideo, Zone } from './demo-data';
import { CHAT_SUGGESTIONS, DEMO_VIDEOS, fmtNum, fmtScore } from './demo-data';
import { useReduced } from './hooks';
import { Icon } from './primitives';

/* ───────────────────────── Hooks ───────────────────────── */

export type SimStatus = 'idle' | 'running' | 'done';

/** Simulasi job latar belakang (scan / ekstraksi) dengan progress 0–100. */
// eslint-disable-next-line react-refresh/only-export-components
export function useSimJob(durationMs = 2600) {
  const reduced = useReduced();
  const [status, setStatus] = React.useState<SimStatus>('idle');
  const [progress, setProgress] = React.useState(0);
  const timer = React.useRef(0);

  const stop = React.useCallback(() => window.clearInterval(timer.current), []);

  const start = React.useCallback(() => {
    stop();
    if (reduced) {
      setProgress(100);
      setStatus('done');
      return;
    }
    setStatus('running');
    setProgress(0);
    const began = performance.now();
    timer.current = window.setInterval(() => {
      const p = Math.min(100, Math.round(((performance.now() - began) / durationMs) * 100));
      setProgress(p);
      if (p >= 100) {
        stop();
        setStatus('done');
      }
    }, 80);
  }, [durationMs, reduced, stop]);

  const reset = React.useCallback(() => {
    stop();
    setStatus('idle');
    setProgress(0);
  }, [stop]);

  const finish = React.useCallback(() => {
    stop();
    setStatus('done');
    setProgress(100);
  }, [stop]);

  React.useEffect(() => stop, [stop]);
  return { status, progress, start, reset, finish };
}

/** Salin teks dengan umpan balik per item. */
// eslint-disable-next-line react-refresh/only-export-components
export function useCopyKey() {
  const [copied, setCopied] = React.useState<string | null>(null);
  const timer = React.useRef(0);
  const copy = React.useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1600);
  }, []);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  return { copied, copy };
}

/* ───────────────────────── Atoms ───────────────────────── */

const ZONE_LABEL: Record<Zone, string> = { judol: 'Judol', review: 'Perlu review', bukan: 'Bukan judol' };

export function ZoneBadge({ zone }: { zone: Zone }) {
  return <span className={`jg-badge jg-zone-${zone}`}>{ZONE_LABEL[zone]}</span>;
}

export function Spinner({ size = 14 }: { size?: number }) {
  return <span className="jg-spin" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function Thumb({ video, className }: { video: Pick<DemoVideo, 'hue'>; className?: string }) {
  return (
    <span
      className={'jg-thumb' + (className ? ' ' + className : '')}
      style={{
        background: `linear-gradient(135deg, hsl(${video.hue} 70% 62%), hsl(${(video.hue + 40) % 360} 62% 42%))`,
      }}
      aria-hidden="true"
    >
      <Icon d="play" size={14} />
    </span>
  );
}

export function AppLogo({ size = 24 }: { size?: number }) {
  return (
    <span className="jg-logo" style={{ width: size, height: size }} aria-hidden="true">
      <Icon d="shield" size={Math.round(size * 0.62)} stroke={1.9} />
    </span>
  );
}

/** Kotak progress — meniru ScanProgress & ExtractionProgress di dashboard. */
export function JobProgress({
  status,
  progress,
  runningLabel,
  doneLabel,
  detail,
}: {
  status: SimStatus;
  progress: number;
  runningLabel: string;
  doneLabel: string;
  detail: string;
}) {
  if (status === 'idle') return null;
  const done = status === 'done';
  return (
    <div className={`jg-progress${done ? ' jg-progress-done' : ''}`} role="status" aria-live="polite">
      <div className="jg-progress-head">
        <span>
          {done ? <Icon d="check" size={14} stroke={2.2} /> : <Spinner size={13} />}
          <b>{done ? doneLabel : runningLabel}</b>
        </span>
        <strong>{progress}%</strong>
      </div>
      <div className="jg-progress-track">
        <i style={{ width: `${progress}%` }} />
      </div>
      <p>{detail}</p>
    </div>
  );
}

/* ───────────────────────── Komentar ───────────────────────── */

export function CommentItem({
  comment,
  selected,
  rejected,
  onToggle,
  compact = false,
}: {
  comment: DemoComment;
  selected: boolean;
  rejected: boolean;
  onToggle: () => void;
  compact?: boolean;
}) {
  return (
    <article className={`jg-comment${rejected ? ' jg-comment-rejected' : ''}${selected ? ' jg-comment-selected' : ''}${compact ? ' jg-comment-compact' : ''}`}>
      <div className="jg-comment-top">
        <label className="jg-comment-who">
          <input
            type="checkbox"
            checked={selected}
            disabled={rejected}
            onChange={onToggle}
            aria-label={`Pilih komentar dari ${comment.author}`}
          />
          <span>
            <b>{comment.author}</b>
            <em>{comment.date}</em>
          </span>
        </label>
        <div className="jg-comment-badges">
          {!compact && (
            <span className={`jg-badge ${rejected ? 'jg-zone-judol' : 'jg-zone-bukan'}`}>
              {rejected ? 'Sudah direject' : 'Belum direject'}
            </span>
          )}
          {compact && rejected ? <span className="jg-badge jg-zone-judol">Sudah direject</span> : <ZoneBadge zone={comment.zone} />}
          <span className="jg-score">skor {fmtScore(comment.score)}</span>
        </div>
      </div>
      <p className="jg-comment-text">{comment.text}</p>
      {!compact && (
        <div className="jg-comment-foot">
          <span>
            <Icon d="heart" size={12} /> {fmtNum(comment.likes)} like
          </span>
          {comment.ruleHit && <span className="jg-rule">Terkena aturan iklan</span>}
          {rejected ? (
            <span className="jg-text-rose">Komentar disembunyikan dari publik YouTube</span>
          ) : (
            <span className="jg-text-emerald">Siap dimoderasi</span>
          )}
        </div>
      )}
    </article>
  );
}

/** Dialog konfirmasi reject — meniru RejectDialog (50 ID per batch, 50 unit kuota per batch). */
export function RejectDialog({
  count,
  onCancel,
  onConfirm,
}: {
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [pending, setPending] = React.useState(false);
  const batches = Math.max(1, Math.ceil(count / 50));
  const quota = batches * 50;
  const confirm = () => {
    setPending(true);
    window.setTimeout(onConfirm, 700);
  };
  return (
    <div className="jg-dialog-backdrop" role="dialog" aria-modal="true" aria-label="Konfirmasi reject komentar">
      <div className="jg-dialog">
        <div className="jg-dialog-head">
          <span>
            <em>Konfirmasi moderasi</em>
            <b>Reject komentar?</b>
          </span>
          <button type="button" onClick={onCancel} aria-label="Tutup dialog">
            <Icon d="close" size={15} />
          </button>
        </div>
        <p>Komentar akan disembunyikan dari publik YouTube. Aksi ini tidak dapat dibatalkan dari JudolGuard.</p>
        <dl>
          <div><dt>Komentar dipilih</dt><dd>{fmtNum(count)}</dd></div>
          <div><dt>Jumlah batch</dt><dd>{batches} × maksimal 50 ID</dd></div>
          <div><dt>Estimasi kuota</dt><dd className="jg-text-rose">±{fmtNum(quota)} unit</dd></div>
          <div><dt>Kuota tersisa</dt><dd>{fmtNum(9450)} unit</dd></div>
        </dl>
        <div className="jg-dialog-actions">
          <button type="button" className="jg-btn jg-btn-line" onClick={onCancel}>Batal</button>
          <button type="button" className="jg-btn jg-btn-rose" onClick={confirm} disabled={pending}>
            {pending && <Spinner size={12} />}
            {pending ? 'Memproses…' : 'Konfirmasi Reject'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Keyword ───────────────────────── */

export function KeywordCards({ keywords, columns = 2 }: { keywords: DemoKeyword[]; columns?: 2 | 3 }) {
  const { copied, copy } = useCopyKey();
  return (
    <div className={`jg-kw-grid jg-kw-cols-${columns}`}>
      {keywords.map((item) => (
        <article key={item.keyword} className="jg-kw-card">
          <div>
            <b>{item.keyword}</b>
            <button
              type="button"
              onClick={() => void copy(item.keyword, item.keyword)}
              aria-label={`Salin keyword ${item.keyword}`}
              title="Salin"
            >
              <Icon d={copied === item.keyword ? 'check' : 'copy'} size={13} />
            </button>
          </div>
          <span>
            <i className={item.type === 'situs' ? 'jg-badge jg-zone-judol' : 'jg-badge jg-badge-indigo'}>
              {item.type === 'situs' ? 'Situs' : 'Kata kunci'}
            </i>
            <em>{fmtNum(item.frequency)} komentar</em>
          </span>
        </article>
      ))}
    </div>
  );
}

export function KeywordToolbar({
  filter,
  setFilter,
  shown,
  allText,
}: {
  filter: 'all' | 'situs' | 'kata_kunci';
  setFilter: (f: 'all' | 'situs' | 'kata_kunci') => void;
  shown: number;
  allText: string;
}) {
  const { copied, copy } = useCopyKey();
  return (
    <div className="jg-kw-toolbar">
      <div className="jg-seg" role="radiogroup" aria-label="Filter tipe keyword">
        {(
          [
            ['all', 'Semua tipe'],
            ['situs', 'Situs'],
            ['kata_kunci', 'Kata kunci'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="radio" aria-checked={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      <em className="jg-muted">{shown} ditampilkan</em>
      <button type="button" className="jg-btn jg-btn-line jg-btn-sm" onClick={() => void copy(allText, 'all')}>
        <Icon d={copied === 'all' ? 'check' : 'copy'} size={13} />
        {copied === 'all' ? 'Tersalin' : 'Salin semua'}
      </button>
    </div>
  );
}

/* ───────────────────────── Chatbot ───────────────────────── */

export function ChatDemo({ initial = 0, compact = false }: { initial?: number; compact?: boolean }) {
  const reduced = useReduced();
  const [active, setActive] = React.useState(initial);
  const [typing, setTyping] = React.useState(false);
  const [custom, setCustom] = React.useState('');
  const [customQ, setCustomQ] = React.useState<string | null>(null);
  const timer = React.useRef(0);
  const ask = (i: number) => {
    setActive(i);
    setCustomQ(null);
    if (reduced) return;
    setTyping(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTyping(false), 750);
  };
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = custom.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    const match = /akun|spammer|pelaku/.test(lower)
      ? 0
      : /jam|waktu|kapan/.test(lower)
        ? 3
        : /keyword|situs|kata/.test(lower)
          ? 2
          : 1;
    ask(match);
    setCustomQ(q);
    setCustom('');
  };
  const cur = CHAT_SUGGESTIONS[active];
  return (
    <div className={`jg-chat${compact ? ' jg-chat-compact' : ''}`}>
      <div className="jg-chat-suggest" role="group" aria-label="Pertanyaan cepat">
        {CHAT_SUGGESTIONS.map((s, i) => (
          <button key={s.q} type="button" aria-pressed={active === i && !customQ} onClick={() => ask(i)}>
            {s.q}
          </button>
        ))}
      </div>
      <div className="jg-chat-thread">
        <div className="jg-msg jg-msg-user">{customQ ?? cur.q}</div>
        <div className="jg-msg jg-msg-bot">
          <AppLogo size={24} />
          <div>
            <b>JudolGuard</b>
            {typing ? (
              <span className="jg-typing" aria-label="Sedang mengetik"><i /><i /><i /></span>
            ) : (
              <div className="jg-answer" key={`${active}-${customQ ?? ''}`}>
                <p>{cur.intro}</p>
                <ul>
                  {cur.rows.map((r) => (
                    <li key={r.label}><span>{r.label}</span><em>{r.value}</em></li>
                  ))}
                </ul>
                {!compact && <p className="jg-muted">{cur.note}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
      <form className="jg-chat-input" onSubmit={submit}>
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Tulis pertanyaan tentang komentar channel Anda…"
          aria-label="Tulis pertanyaan"
        />
        <button type="submit" aria-label="Kirim pertanyaan">
          <Icon d="arrow" size={14} />
        </button>
      </form>
    </div>
  );
}

/* ───────────────────────── Telegram Sentinel ───────────────────────── */

/**
 * Simulasi percakapan bot Telegram Sentinel: /pantau → pilih video → notifikasi
 * "Temuan komentar baru" dengan format yang sama seperti pesan asli bot.
 */
export function TelegramDemo({
  play = 1,
  monitored: controlledMonitored,
  onToggle,
}: {
  play?: number;
  monitored?: string[];
  onToggle?: (id: string) => void;
}) {
  const reduced = useReduced();
  const [internalMonitored, setInternalMonitored] = React.useState<string[]>(['v1']);
  const monitored = controlledMonitored ?? internalMonitored;
  const [stage, setStage] = React.useState(reduced ? 3 : 0);
  const threadRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (reduced) {
      setStage(3);
      return;
    }
    setStage(0);
    const ids = [600, 1300, 2200].map((ms, i) => window.setTimeout(() => setStage(i + 1), ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [play, reduced]);

  React.useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [stage, monitored, reduced]);

  const toggle = (id: string) => {
    if (onToggle) {
      onToggle(id);
      return;
    }
    setInternalMonitored((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };
  const v1 = DEMO_VIDEOS[0];
  const alertVideo = DEMO_VIDEOS.find((v) => monitored.includes(v.id)) ?? null;
  const examples = alertVideo ? alertVideo.comments.filter((c) => c.zone !== 'bukan').slice(0, 2) : [];

  return (
    <div className="jg-tg">
      <div className="jg-tg-head">
        <span className="jg-tg-avatar"><Icon d="shield" size={15} stroke={2} /></span>
        <span>
          <b>JudolGuard Sentinel</b>
          <em>bot</em>
        </span>
      </div>
      <div className="jg-tg-thread" ref={threadRef}>
        <div className="jg-tg-msg jg-tg-out">/pantau</div>
        {stage >= 1 && (
          <div className="jg-tg-msg jg-tg-in">
            <p>Pilih video yang ingin dipantau Sentinel:</p>
            <div className="jg-tg-keys">
              {DEMO_VIDEOS.map((v) => (
                <button key={v.id} type="button" onClick={() => toggle(v.id)} aria-pressed={monitored.includes(v.id)}>
                  {monitored.includes(v.id) ? '✅ ' : '➕ '}
                  {v.shortTitle}
                </button>
              ))}
            </div>
          </div>
        )}
        {stage >= 2 && (
          <div className="jg-tg-msg jg-tg-in">
            <p>
              {monitored.length
                ? `Sentinel memantau ${monitored.length} video. Komentar baru diperiksa berkala.`
                : 'Belum ada video yang dipantau. Ketuk salah satu video di atas.'}
            </p>
          </div>
        )}
        {stage >= 3 && alertVideo && (
          <div className="jg-tg-msg jg-tg-in jg-tg-alert" key={alertVideo.id}>
            <p>🚨 <b>Temuan komentar baru</b></p>
            <p><b>Video:</b> {alertVideo.id === v1.id ? v1.title : alertVideo.title}</p>
            <p>🔴 Judol: <b>{alertVideo.id === 'v1' ? 3 : 2}</b></p>
            <p>🟡 Perlu review: <b>1</b></p>
            <p className="jg-tg-gap"><b>Contoh komentar:</b></p>
            {examples.map((c) => (
              <p key={c.id} className="jg-tg-example">• {c.text}</p>
            ))}
            <span className="jg-tg-button">Tinjau di web ↗</span>
          </div>
        )}
      </div>
    </div>
  );
}
