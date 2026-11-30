/**
 * Komponen simulasi interaktif untuk 3 bagian landing page:
 * 1. Cara Kerja (WayDemo — 3 kartu ringkas tanpa overflow)
 * 2. Keunggulan JudolGuard (StoryDemo — 4 kartu sticky termasuk Sentinel Telegram)
 * 3. Tur Tampilan Aplikasi (TourDemo — 6 layar dashboard interaktif skala penuh)
 */
import * as React from 'react';

import {
  DEMO_VIDEOS,
  DISGUISE_SAMPLES,
  fmtNum,
  fmtScore,
  type DemoVideo,
  type Zone,
} from './demo-data';
import {
  AppLogo,
  ChatDemo,
  CommentItem,
  JobProgress,
  KeywordCards,
  KeywordToolbar,
  RejectDialog,
  Spinner,
  TelegramDemo,
  Thumb,
  ZoneBadge,
  useSimJob,
} from './demo-ui';
import { Icon } from './primitives';

const EXTRA_OLDER_VIDEOS: Pick<DemoVideo, 'id' | 'title' | 'shortTitle' | 'date' | 'commentCount' | 'hue'>[] = [
  {
    id: 'v4',
    title: 'Review Mic Kondensor 300 Ribuan untuk Podcast',
    shortTitle: 'Review Mic 300 Ribuan',
    date: '21 Okt 2026',
    commentCount: 412,
    hue: 278,
  },
  {
    id: 'v5',
    title: 'Setup Meja Kerja Minimalis Budget Pelajar',
    shortTitle: 'Setup Meja Minimalis',
    date: '11 Okt 2026',
    commentCount: 530,
    hue: 342,
  },
];

/* =====================================================================
   1. CARA KERJA (3 kartu ringkas — pas di rasio kartu tanpa terpotong)
   ===================================================================== */

export function WayDemo({ kind, play }: { kind: 'batch' | 'prepare' | 'human'; play: number }) {
  if (kind === 'batch') return <WaySelectScan key={play} />;
  if (kind === 'prepare') return <WayClassify key={play} />;
  return <WayReviewReject key={play} />;
}

function WaySelectScan() {
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const scan = useSimJob(1600);
  const videos = DEMO_VIDEOS.slice(0, 2);

  return (
    <div className="jg-mini">
      <div className="jg-mini-bar">
        <span className="jg-win-title"><AppLogo size={16} /> Daftar video</span>
        <span className="jg-mini-tag">Pilih 1 video</span>
      </div>
      <div className="jg-mini-body">
        <div className="jg-mini-vlist">
          {videos.map((v, i) => {
            const active = selectedIdx === i;
            const doneHere = active && scan.status === 'done';
            return (
              <button
                key={v.id}
                type="button"
                className={`jg-mini-vrow${active ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedIdx(i);
                  scan.reset();
                }}
              >
                <Thumb video={v} className="jg-thumb-sm" />
                <span className="jg-mini-vinfo">
                  <b>{v.shortTitle}</b>
                  <em>{fmtNum(v.commentCount)} komentar · {v.date}</em>
                </span>
                <span className={`jg-badge ${doneHere ? 'jg-zone-bukan' : 'jg-badge-slate'}`}>
                  {doneHere ? 'Scan selesai' : 'Belum discan'}
                </span>
              </button>
            );
          })}
        </div>
        {scan.status === 'running' ? (
          <div className="jg-mini-prog">
            <div>
              <span><Spinner size={11} /> Memindai komentar terbaru…</span>
              <b>{scan.progress}%</b>
            </div>
            <span className="jg-progress-track"><i style={{ width: `${scan.progress}%` }} /></span>
          </div>
        ) : (
          <button
            type="button"
            className="jg-btn jg-btn-indigo jg-btn-sm jg-btn-block"
            onClick={scan.start}
          >
            <Icon d="spark" size={12} />
            {scan.status === 'done' ? 'Scan selesai · Ulangi scan' : 'Scan komentar terbaru'}
          </button>
        )}
      </div>
    </div>
  );
}

function WayClassify() {
  const [idx, setIdx] = React.useState(0);
  const samples = [
    DEMO_VIDEOS[0].comments[0], // judol
    DEMO_VIDEOS[0].comments[3], // review
    DEMO_VIDEOS[0].comments[1], // bukan
  ];
  const cur = samples[idx];

  return (
    <div className="jg-mini">
      <div className="jg-mini-bar">
        <span className="jg-win-title"><AppLogo size={16} /> Klasifikasi 3 Zona</span>
        <span className="jg-badge jg-zone-bukan">Selesai</span>
      </div>
      <div className="jg-mini-body">
        <div className="jg-mini-zones" role="radiogroup" aria-label="Pilih contoh zona">
          {(
            [
              [0, 'Judol', '42', 'judol'],
              [1, 'Review', '8', 'review'],
              [2, 'Bukan', '1.190', 'bukan'],
            ] as const
          ).map(([i, label, num, z]) => (
            <button
              key={z}
              type="button"
              role="radio"
              aria-checked={idx === i}
              className={`jg-mini-zpill jg-mini-z-${z}`}
              onClick={() => setIdx(i)}
            >
              <b>{num}</b>
              <em>{label}</em>
            </button>
          ))}
        </div>
        <div className="jg-mini-sample" key={cur.id}>
          <div className="jg-mini-sample-top">
            <b>{cur.author}</b>
            <ZoneBadge zone={cur.zone} />
          </div>
          <p>{cur.text}</p>
          <span className="jg-score">skor {fmtScore(cur.score)}{cur.ruleHit ? ' · Terkena aturan iklan' : ''}</span>
        </div>
      </div>
    </div>
  );
}

function WayReviewReject() {
  const items = [DEMO_VIDEOS[0].comments[0], DEMO_VIDEOS[0].comments[2]];
  const [checked, setChecked] = React.useState<string[]>([items[0].id, items[1].id]);
  const [step, setStep] = React.useState<'pick' | 'confirm' | 'done'>('pick');

  const toggle = (id: string) =>
    setChecked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div className="jg-mini">
      <div className="jg-mini-bar">
        <span className="jg-win-title"><AppLogo size={16} /> Moderasi manual</span>
        <span className="jg-mini-tag">Konfirmasi Anda</span>
      </div>
      <div className="jg-mini-body">
        {step === 'done' ? (
          <div className="jg-mini-done">
            <span className="jg-mini-done-ic"><Icon d="check" size={16} stroke={2.4} /></span>
            <b>{checked.length} komentar berhasil direject</b>
            <p>Disembunyikan dari publik YouTube setelah konfirmasi Anda.</p>
            <button type="button" className="jg-btn jg-btn-line jg-btn-sm" onClick={() => setStep('pick')}>
              Ulangi simulasi
            </button>
          </div>
        ) : step === 'confirm' ? (
          <div className="jg-mini-confirm">
            <b>Reject {checked.length} komentar terpilih?</b>
            <p>1 batch · estimasi ±50 unit kuota harian.</p>
            <div>
              <button type="button" className="jg-btn jg-btn-line jg-btn-sm" onClick={() => setStep('pick')}>
                Batal
              </button>
              <button type="button" className="jg-btn jg-btn-rose jg-btn-sm" onClick={() => setStep('done')}>
                Konfirmasi Reject
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="jg-mini-checks">
              {items.map((c) => (
                <label key={c.id} className={`jg-mini-check${checked.includes(c.id) ? ' is-checked' : ''}`}>
                  <input type="checkbox" checked={checked.includes(c.id)} onChange={() => toggle(c.id)} />
                  <span>
                    <b>{c.author}</b>
                    <em>{c.text}</em>
                  </span>
                </label>
              ))}
            </div>
            <button
              type="button"
              className="jg-btn jg-btn-rose jg-btn-sm jg-btn-block"
              disabled={!checked.length}
              onClick={() => setStep('confirm')}
            >
              <Icon d="hand" size={12} /> Reject terpilih ({checked.length})
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   2. KEUNGGULAN JUDOLGUARD (4 kartu interaktif di sticky stage)
   ===================================================================== */

export type StoryKind = 'disguise' | 'keywords' | 'chatbot' | 'sentinel';

export function StoryDemo({ kind, active }: { kind: StoryKind; active: boolean }) {
  if (kind === 'disguise') return <StoryDisguise />;
  if (kind === 'keywords') return <StoryKeywords />;
  if (kind === 'chatbot') return <StoryChatbot />;
  return <StorySentinel active={active} />;
}

function StoryDisguise() {
  const [selected, setSelected] = React.useState(0);
  const cur = DISGUISE_SAMPLES[selected];

  return (
    <div className="jg-win jg-story-card">
      <div className="jg-win-bar">
        <span className="jg-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="jg-win-title"><AppLogo size={17} /> Deteksi Samaran &amp; 3 Zona</span>
      </div>
      <div className="jg-story-body">
        <div className="jg-disguise-list" role="radiogroup" aria-label="Pilih contoh komentar">
          {DISGUISE_SAMPLES.map((s, i) => (
            <button
              key={s.original}
              type="button"
              role="radio"
              aria-checked={selected === i}
              className="jg-disguise-row"
              onClick={() => setSelected(i)}
            >
              <span>{s.original}</span>
              <ZoneBadge zone={s.zone} />
            </button>
          ))}
        </div>
        <div className="jg-disguise-inspect" key={selected}>
          <div className="jg-disguise-pair">
            <div>
              <em>Teks asli komentar</em>
              <b>{cur.original}</b>
            </div>
            <span className="jg-disguise-arrow" aria-hidden="true"><Icon d="arrow" size={14} /></span>
            <div>
              <em>Dibaca oleh JudolGuard</em>
              <b className="jg-mono">{cur.readAs}</b>
            </div>
          </div>
          <div className="jg-disguise-foot">
            <ZoneBadge zone={cur.zone} />
            <span className="jg-score">skor {fmtScore(cur.score)}</span>
            <span className="jg-muted">
              {cur.zone === 'judol'
                ? 'Terdeteksi promosi samaran'
                : cur.zone === 'review'
                  ? 'Dipisah untuk Anda cek dulu'
                  : 'Komentar penonton asli aman'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StoryKeywords() {
  const [filter, setFilter] = React.useState<'all' | 'situs' | 'kata_kunci'>('all');
  const extract = useSimJob(1300);
  const keywords = DEMO_VIDEOS[0].keywords;
  const shown = filter === 'all' ? keywords : keywords.filter((k) => k.type === filter);

  return (
    <div className="jg-win jg-story-card">
      <div className="jg-win-bar">
        <span className="jg-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="jg-win-title"><AppLogo size={17} /> Ekstraksi Keyword Judol</span>
        <button
          type="button"
          className="jg-btn jg-btn-violet jg-btn-xs"
          onClick={extract.start}
          disabled={extract.status === 'running'}
        >
          {extract.status === 'running' ? <Spinner size={11} /> : <Icon d="spark" size={11} />}
          {extract.status === 'running' ? 'Menyiapkan…' : 'Ekstrak ulang'}
        </button>
      </div>
      <div className="jg-story-body">
        {extract.status === 'running' ? (
          <JobProgress
            status="running"
            progress={extract.progress}
            runningLabel="Ekstraksi keyword berjalan…"
            doneLabel="Ekstraksi selesai"
            detail="Menganalisis komentar zona Judol untuk mencari nama situs & kata promosi."
          />
        ) : (
          <>
            <KeywordToolbar
              filter={filter}
              setFilter={setFilter}
              shown={shown.length}
              allText={keywords.map((k) => k.keyword).join(', ')}
            />
            <div className="jg-story-scroll">
              <KeywordCards keywords={shown} columns={2} />
            </div>
            <p className="jg-muted jg-story-foot">
              <Icon d="copy" size={12} /> Klik <b>Salin semua</b> lalu tempel ke <b>Blocked words</b> YouTube Studio.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function StoryChatbot() {
  return (
    <div className="jg-win jg-story-card">
      <div className="jg-win-bar">
        <span className="jg-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="jg-win-title"><AppLogo size={17} /> Chatbot Analisis Spam</span>
        <span className="jg-pill">Seluruh channel</span>
      </div>
      <div className="jg-story-body jg-story-body-flush">
        <ChatDemo compact />
      </div>
    </div>
  );
}

function StorySentinel({ active }: { active: boolean }) {
  const [play, setPlay] = React.useState(1);
  React.useEffect(() => {
    if (active) setPlay((p) => p + 1);
  }, [active]);

  return (
    <div className="jg-win jg-story-card">
      <div className="jg-win-bar">
        <span className="jg-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="jg-win-title"><AppLogo size={17} /> Sentinel Telegram</span>
        <span className="jg-badge jg-zone-bukan">Aktif</span>
      </div>
      <div className="jg-story-body jg-story-body-tg">
        <div className="jg-tg-status-strip">
          <Icon d="link" size={14} />
          <span><b>Telegram sudah terhubung</b> · Pilih video dengan ketuk tombol di bawah</span>
        </div>
        <TelegramDemo play={play} />
      </div>
    </div>
  );
}

/* =====================================================================
   3. TUR TAMPILAN APLIKASI (6 tab dashboard interaktif, bebas overflow)
   ===================================================================== */

export type TourKind = 'videos' | 'scan' | 'review' | 'keywords' | 'chatbot' | 'sentinel';

export function TourDemo({
  kind,
  onJumpTab,
}: {
  kind: TourKind;
  onJumpTab: (index: number) => void;
}) {
  if (kind === 'videos') return <TourVideos onOpenDetail={() => onJumpTab(1)} />;
  if (kind === 'scan') return <TourScan onGoReview={() => onJumpTab(2)} />;
  if (kind === 'review') return <TourReview />;
  if (kind === 'keywords') return <TourKeywords />;
  if (kind === 'chatbot') return <TourChatbot />;
  return <TourSentinel />;
}

function TourVideos({ onOpenDetail }: { onOpenDetail: () => void }) {
  const [loadedOlder, setLoadedOlder] = React.useState(false);
  const [loadingOlder, setLoadingOlder] = React.useState(false);
  const [refreshed, setRefreshed] = React.useState(false);

  const loadOlder = () => {
    setLoadingOlder(true);
    window.setTimeout(() => {
      setLoadingOlder(false);
      setLoadedOlder(true);
    }, 650);
  };

  const refresh = () => {
    setRefreshed(true);
    window.setTimeout(() => setRefreshed(false), 1500);
  };

  const list = loadedOlder ? [...DEMO_VIDEOS, ...EXTRA_OLDER_VIDEOS] : DEMO_VIDEOS;

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> JudolGuard <em>· Daftar video</em></span>
        <span className="jg-pill">Vlog Kuliner · Terhubung</span>
      </div>
      <div className="jg-tour-inner">
        <div className="jg-tour-heading">
          <div>
            <h4>Daftar video</h4>
            <p>Sinkronisasi awal memuat 500 video terbaru. Komentar belum diambil pada tahap ini.</p>
          </div>
          <div className="jg-btn-row">
            <button type="button" className="jg-btn jg-btn-line jg-btn-sm" onClick={refresh}>
              {refreshed ? <Icon d="check" size={12} /> : <Icon d="clock" size={12} />}
              {refreshed ? 'Diperbarui' : 'Perbarui'}
            </button>
            <button
              type="button"
              className="jg-btn jg-btn-indigo jg-btn-sm"
              onClick={loadOlder}
              disabled={loadedOlder || loadingOlder}
            >
              {loadingOlder && <Spinner size={11} />}
              {loadedOlder ? 'Video lama dimuat' : 'Muat video lama'}
            </button>
          </div>
        </div>

        <div className="jg-stat-row">
          <div><em>Total video</em><b>{loadedOlder ? '502' : '500'}</b></div>
          <div><em>Status sinkronisasi</em><b className="jg-text-emerald">Tersimpan di database</b></div>
          <div><em>Tahap berikutnya</em><b className="jg-text-indigo">Scan komentar per video</b></div>
        </div>

        <div className="jg-tour-scroll">
          <div className="jg-vgrid">
            {list.map((v, i) => {
              const scanned = i === 0 || i === 2;
              return (
                <button
                  key={v.id}
                  type="button"
                  className="jg-vcard"
                  onClick={onOpenDetail}
                  title="Klik untuk membuka Detail & Scan video ini"
                >
                  <Thumb video={v} className="jg-vcard-thumb" />
                  <div className="jg-vcard-body">
                    <b>{v.title}</b>
                    <span>{v.date} · {fmtNum(v.commentCount)} komentar</span>
                    <div className="jg-vcard-foot">
                      <em className={scanned ? 'jg-text-emerald' : 'jg-muted'}>
                        {scanned ? 'Scan selesai' : 'Belum discan'}
                      </em>
                      <span className="jg-vcard-link">Buka detail →</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function TourScan({ onGoReview }: { onGoReview: () => void }) {
  const [videoIdx, setVideoIdx] = React.useState(0);
  const [mode, setMode] = React.useState<'latest' | 'older'>('latest');
  const [olderLoaded, setOlderLoaded] = React.useState(false);
  const scan = useSimJob(1800);
  const video = DEMO_VIDEOS[videoIdx];

  const { finish: finishScan } = scan;
  React.useEffect(() => {
    finishScan();
  }, [finishScan]);

  const startScan = (nextMode: 'latest' | 'older') => {
    setMode(nextMode);
    if (nextMode === 'older') setOlderLoaded(true);
    scan.start();
  };

  const running = scan.status === 'running';
  const totalShown = olderLoaded ? video.commentCount + 420 : video.commentCount;
  const processed = Math.round((scan.progress / 100) * totalShown);

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> JudolGuard <em>· Detail &amp; Scan</em></span>
        <span className="jg-pill">Background job</span>
      </div>
      <div className="jg-tour-inner">
        <div className="jg-hd-videos jg-hd-videos-inline" role="radiogroup" aria-label="Pilih video">
          {DEMO_VIDEOS.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={videoIdx === i}
              disabled={running}
              onClick={() => {
                setVideoIdx(i);
                setOlderLoaded(false);
                scan.finish();
              }}
            >
              <Thumb video={v} className="jg-thumb-xs" />
              <span>{v.shortTitle}</span>
            </button>
          ))}
        </div>

        <div className="jg-scan-card">
          <Thumb video={video} className="jg-scan-thumb" />
          <div className="jg-scan-meta">
            <span className="jg-kicker">Detail video</span>
            <h4>{video.title}</h4>
            <p>{fmtNum(video.commentCount)} komentar di YouTube · Dipublikasikan {video.date}</p>
            <div className="jg-btn-row">
              <button
                type="button"
                className="jg-btn jg-btn-indigo jg-btn-sm"
                disabled={running}
                onClick={() => startScan('latest')}
              >
                {running && mode === 'latest' ? <Spinner size={12} /> : <Icon d="spark" size={13} />}
                {running && mode === 'latest' ? 'Scan berjalan…' : 'Scan komentar terbaru'}
              </button>
              <button
                type="button"
                className="jg-btn jg-btn-indigo-soft jg-btn-sm"
                disabled={running}
                onClick={() => startScan('older')}
              >
                {running && mode === 'older' ? <Spinner size={12} /> : <Icon d="clock" size={13} />}
                {running && mode === 'older' ? 'Scan komentar lama…' : 'Scan komentar lama'}
              </button>
            </div>
            <span className="jg-helper">
              Scan terbaru mengambil maksimal 2.000 komentar terbaru. Gunakan Scan komentar lama untuk histori berikutnya.
            </span>
          </div>
        </div>

        <JobProgress
          status={scan.status}
          progress={scan.progress}
          runningLabel={mode === 'older' ? 'Scan komentar lama berjalan…' : 'Scan komentar terbaru berjalan…'}
          doneLabel={mode === 'older' ? 'Scan komentar lama selesai' : 'Scan selesai'}
          detail={`${fmtNum(processed)} dari ${fmtNum(totalShown)} komentar diproses.`}
        />

        <div className="jg-tour-scan-foot">
          <div className="jg-mini-stat-strip">
            <span><b>{fmtNum(totalShown)}</b><em>Diproses</em></span>
            <span><b className="jg-text-rose">{video.totals.judol + (olderLoaded ? 14 : 0)}</b><em>Judol</em></span>
            <span><b className="jg-text-amber">{video.totals.review + (olderLoaded ? 3 : 0)}</b><em>Perlu review</em></span>
            <span><b className="jg-text-emerald">{fmtNum(video.totals.bukan + (olderLoaded ? 403 : 0))}</b><em>Bukan judol</em></span>
          </div>
          <button type="button" className="jg-btn jg-btn-line jg-btn-sm" onClick={onGoReview}>
            Tinjau komentar <Icon d="arrow" size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

function TourReview() {
  const video = DEMO_VIDEOS[0];
  const [zone, setZone] = React.useState<'all' | Zone>('all');
  const [modStatus, setModStatus] = React.useState<'active' | 'rejected' | 'all'>('active');
  const [sort, setSort] = React.useState<'score_desc' | 'score_asc'>('score_desc');
  const [query, setQuery] = React.useState('');
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set([video.comments[0].id]));
  const [rejected, setRejected] = React.useState<Set<string>>(new Set());
  const [dialog, setDialog] = React.useState<string[] | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...video.comments]
      .filter((c) => (zone === 'all' ? true : c.zone === zone))
      .filter((c) => {
        const isRej = rejected.has(c.id);
        if (modStatus === 'active') return !isRej;
        if (modStatus === 'rejected') return isRej;
        return true;
      })
      .filter((c) => !q || c.text.toLowerCase().includes(q) || c.author.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'score_desc' ? b.score - a.score : a.score - b.score));
  }, [video.comments, zone, modStatus, query, sort, rejected]);

  const selectable = filtered.filter((c) => !rejected.has(c.id)).map((c) => c.id);
  const allSelected = selectable.length > 0 && selectable.every((id) => selected.has(id));
  const judolActive = video.comments.filter((c) => c.zone === 'judol' && !rejected.has(c.id)).map((c) => c.id);

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (allSelected) selectable.forEach((id) => next.delete(id));
      else selectable.forEach((id) => next.add(id));
      return next;
    });

  const confirmReject = () => {
    if (!dialog) return;
    setRejected((cur) => new Set([...cur, ...dialog]));
    setSelected(new Set());
    setToast(`${fmtNum(dialog.length)} komentar berhasil direject.`);
    setDialog(null);
  };

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> Hasil klasifikasi <em>· {video.shortTitle}</em></span>
        <div className="jg-bar-counts">
          <span className="jg-badge jg-zone-judol">{video.totals.judol - rejected.size} Judol</span>
          <span className="jg-badge jg-zone-review">{video.totals.review} Review</span>
          <span className="jg-badge jg-zone-bukan">{fmtNum(video.totals.bukan)} Aman</span>
        </div>
      </div>

      <div className="jg-tour-inner jg-tour-inner-tight">
        <div className="jg-filter-row">
          <label className="jg-search-box">
            <Icon d="search" size={13} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari isi komentar…"
              aria-label="Cari isi komentar"
            />
          </label>
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value as 'all' | Zone)}
            aria-label="Filter zona komentar"
          >
            <option value="all">Semua zona</option>
            <option value="judol">Judol</option>
            <option value="review">Perlu review</option>
            <option value="bukan">Bukan judol</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'score_desc' | 'score_asc')}
            aria-label="Urutkan komentar"
          >
            <option value="score_desc">Skor tertinggi</option>
            <option value="score_asc">Skor terendah</option>
          </select>
          <select
            value={modStatus}
            onChange={(e) => {
              setModStatus(e.target.value as 'active' | 'rejected' | 'all');
              setSelected(new Set());
            }}
            aria-label="Filter status moderasi"
          >
            <option value="active">Komentar aktif</option>
            <option value="rejected">Sudah direject</option>
            <option value="all">Semua status</option>
          </select>
        </div>

        <div className="jg-sel-bar">
          <label>
            <input
              type="checkbox"
              checked={allSelected}
              disabled={!selectable.length}
              onChange={toggleAll}
            />
            Pilih semua di halaman
          </label>
          <div className="jg-btn-row">
            <button
              type="button"
              className="jg-btn jg-btn-rose jg-btn-sm"
              disabled={!selected.size}
              onClick={() => setDialog([...selected])}
            >
              <Icon d="hand" size={12} /> Reject terpilih ({selected.size})
            </button>
            <button
              type="button"
              className="jg-btn jg-btn-rose-line jg-btn-sm"
              disabled={!judolActive.length}
              onClick={() => setDialog(judolActive)}
            >
              Reject semua judol
            </button>
          </div>
        </div>

        <div className="jg-tour-scroll">
          {filtered.length ? (
            <div className="jg-comment-stack">
              {filtered.map((c) => (
                <CommentItem
                  key={c.id}
                  comment={c}
                  selected={selected.has(c.id)}
                  rejected={rejected.has(c.id)}
                  onToggle={() => toggle(c.id)}
                />
              ))}
            </div>
          ) : (
            <div className="jg-empty">
              <b>Tidak ada komentar yang sesuai filter</b>
              <span>Ubah filter zona, status moderasi, atau kata pencarian di atas.</span>
            </div>
          )}
        </div>
      </div>

      {toast && <div className="jg-toast" role="status">{toast}</div>}
      {dialog && <RejectDialog count={dialog.length} onCancel={() => setDialog(null)} onConfirm={confirmReject} />}
    </div>
  );
}

function TourKeywords() {
  const [filter, setFilter] = React.useState<'all' | 'situs' | 'kata_kunci'>('all');
  const extract = useSimJob(1500);
  const keywords = DEMO_VIDEOS[0].keywords;
  const shown = filter === 'all' ? keywords : keywords.filter((k) => k.type === filter);

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> JudolGuard <em>· Ekstraksi keyword</em></span>
        <span className="jg-badge jg-badge-indigo">Analisis NER</span>
      </div>
      <div className="jg-tour-inner">
        <div className="jg-tour-heading">
          <div>
            <h4>Ekstraksi keyword judol</h4>
            <p>Hanya komentar zona judol yang dianalisis. Siap disalin ke Blocked words YouTube Studio.</p>
          </div>
          <button
            type="button"
            className="jg-btn jg-btn-violet jg-btn-sm"
            onClick={extract.start}
            disabled={extract.status === 'running'}
          >
            {extract.status === 'running' ? <Spinner size={12} /> : <Icon d="spark" size={13} />}
            {extract.status === 'running' ? 'Menyiapkan…' : 'Ekstrak ulang'}
          </button>
        </div>

        {extract.status === 'running' && (
          <JobProgress
            status="running"
            progress={extract.progress}
            runningLabel="Ekstraksi keyword berjalan…"
            doneLabel="Ekstraksi selesai"
            detail={`${Math.min(3, Math.floor(extract.progress / 34) + 1)} dari 3 batch diproses.`}
          />
        )}

        <KeywordToolbar
          filter={filter}
          setFilter={setFilter}
          shown={shown.length}
          allText={keywords.map((k) => k.keyword).join(', ')}
        />

        <div className="jg-tour-scroll">
          <KeywordCards keywords={shown} columns={3} />
        </div>

        <div className="jg-tour-kw-foot">
          <span>{keywords.length} keyword tersimpan</span>
          <span>Format dipisah koma siap tempel ke YouTube Studio</span>
        </div>
      </div>
    </div>
  );
}

function TourChatbot() {
  const [scope, setScope] = React.useState<'channel' | 'video'>('channel');
  const [sessionKey, setSessionKey] = React.useState(0);

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> Asisten analisis spam</span>
        <div className="jg-btn-row">
          <div className="jg-seg" role="radiogroup" aria-label="Cakupan analisis">
            <button type="button" role="radio" aria-checked={scope === 'channel'} onClick={() => setScope('channel')}>
              Seluruh channel
            </button>
            <button type="button" role="radio" aria-checked={scope === 'video'} onClick={() => setScope('video')}>
              Satu video
            </button>
          </div>
          <button
            type="button"
            className="jg-btn jg-btn-line jg-btn-xs"
            onClick={() => setSessionKey((k) => k + 1)}
          >
            + Baru
          </button>
        </div>
      </div>
      <div className="jg-tour-inner jg-tour-inner-chat">
        <ChatDemo key={`${scope}-${sessionKey}`} initial={scope === 'video' ? 1 : 0} />
      </div>
    </div>
  );
}

function TourSentinel() {
  const [monitored, setMonitored] = React.useState<string[]>(['v1', 'v2']);
  const [paused, setPaused] = React.useState(false);

  const toggle = (id: string) =>
    setMonitored((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  return (
    <div className="jg-win jg-tour-frame">
      <div className="jg-win-bar">
        <span className="jg-win-title"><AppLogo size={18} /> JudolGuard <em>· Sentinel Telegram</em></span>
        <span className={`jg-badge ${paused ? 'jg-zone-review' : 'jg-zone-bukan'}`}>
          {paused ? 'Dijeda' : 'Aktif'}
        </span>
      </div>
      <div className="jg-tour-inner">
        <div className="jg-sentinel-split">
          <div className="jg-sentinel-col">
            <div className="jg-tg-card">
              <span className="jg-tg-card-ic"><Icon d="link" size={15} /></span>
              <div>
                <b>Telegram sudah terhubung</b>
                <span>Notifikasi dikirim untuk video yang dipilih.</span>
              </div>
              <button
                type="button"
                className="jg-btn jg-btn-line jg-btn-xs"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? 'Lanjutkan' : 'Jeda'}
              </button>
            </div>

            <div className="jg-sentinel-head">
              <b>Video dipantau ({monitored.length})</b>
              <span>Pilih video yang ingin dijaga Sentinel</span>
            </div>

            <div className="jg-sentinel-list">
              {DEMO_VIDEOS.map((v) => {
                const on = monitored.includes(v.id);
                return (
                  <div key={v.id} className={`jg-sentinel-row${on ? ' is-on' : ''}`}>
                    <Thumb video={v} className="jg-thumb-xs" />
                    <span>
                      <b>{v.shortTitle}</b>
                      <em className={on && !paused ? 'jg-text-emerald' : 'jg-muted'}>
                        {!on ? 'Tidak dipantau' : paused ? 'Dijeda sementara' : 'Monitoring aktif'}
                      </em>
                    </span>
                    <button
                      type="button"
                      className={`jg-btn jg-btn-xs ${on ? 'jg-btn-line' : 'jg-btn-indigo'}`}
                      onClick={() => toggle(v.id)}
                    >
                      {on ? 'Berhenti' : 'Pantau'}
                    </button>
                  </div>
                );
              })}
            </div>

            <p className="jg-helper">
              Perintah bot: <code>/pantau</code> · <code>/pantauan</code> · <code>/status</code> · <code>/pause</code>
            </p>
          </div>

          <div className="jg-sentinel-col jg-sentinel-col-tg">
            <TelegramDemo monitored={monitored} onToggle={toggle} />
          </div>
        </div>
      </div>
    </div>
  );
}
