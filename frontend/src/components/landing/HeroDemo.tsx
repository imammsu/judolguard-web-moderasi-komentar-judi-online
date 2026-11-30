/**
 * Simulasi interaktif di hero: pilih video → Scan komentar terbaru → tinjau hasil
 * klasifikasi 3 zona (pilih & reject dengan konfirmasi) + ringkasan ekstraksi keyword judol.
 * Semua label mengikuti halaman Detail Video di dashboard asli, dengan tinggi tetap
 * agar tidak memanjang atau overflow.
 */
import * as React from 'react';

import { DEMO_VIDEOS, fmtNum, type Zone } from './demo-data';
import {
  AppLogo,
  CommentItem,
  JobProgress,
  KeywordCards,
  KeywordToolbar,
  RejectDialog,
  Spinner,
  Thumb,
  useCopyKey,
  useSimJob,
} from './demo-ui';
import { useInView } from './meadow-canvas';
import { Icon } from './primitives';

type ZoneFilter = 'all' | Zone;
type KwFilter = 'all' | 'situs' | 'kata_kunci';

const ZONE_TABS: { id: ZoneFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'judol', label: 'Judol' },
  { id: 'review', label: 'Perlu review' },
  { id: 'bukan', label: 'Bukan judol' },
];

export function HeroDemo() {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const view = useInView(rootRef);
  const [videoIdx, setVideoIdx] = React.useState(0);
  const [tab, setTab] = React.useState<'klasifikasi' | 'keyword'>('klasifikasi');
  const [zone, setZone] = React.useState<ZoneFilter>('all');
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [rejected, setRejected] = React.useState<Set<string>>(new Set());
  const [dialog, setDialog] = React.useState<string[] | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [kwFilter, setKwFilter] = React.useState<KwFilter>('all');
  const { copied, copy } = useCopyKey();
  const scan = useSimJob(2200);
  const extract = useSimJob(1500);
  const autoStarted = React.useRef(false);

  const video = DEMO_VIDEOS[videoIdx];
  const sorted = React.useMemo(() => [...video.comments].sort((a, b) => b.score - a.score), [video]);

  // Mulai scan otomatis sekali saat simulasi pertama kali terlihat.
  React.useEffect(() => {
    if (view.seen && !autoStarted.current) {
      autoStarted.current = true;
      const id = window.setTimeout(scan.start, 350);
      return () => window.clearTimeout(id);
    }
  }, [view.seen, scan.start]);

  // Begitu scan selesai, siapkan hasil ekstraksi keyword agar langsung terlihat.
  const { status: extractStatus, finish: finishExtract } = extract;
  React.useEffect(() => {
    if (scan.status === 'done' && extractStatus === 'idle') {
      finishExtract();
    }
  }, [scan.status, extractStatus, finishExtract]);

  React.useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const pickVideo = (i: number) => {
    if (i === videoIdx) return;
    setVideoIdx(i);
    setTab('klasifikasi');
    setZone('all');
    setSelected(new Set());
    setRejected(new Set());
    setToast(null);
    scan.reset();
    extract.reset();
    window.setTimeout(scan.start, 120);
  };

  const runScan = () => {
    setSelected(new Set());
    setTab('klasifikasi');
    extract.reset();
    scan.start();
  };

  const revealed = scan.status === 'done' ? sorted.length : Math.ceil((scan.progress / 100) * sorted.length);
  const visible = sorted.slice(0, revealed).filter((c) => zone === 'all' || c.zone === zone);
  const processed = Math.round((scan.progress / 100) * video.commentCount);

  const rejectedJudol = sorted.filter((c) => rejected.has(c.id) && c.zone === 'judol').length;
  const rejectedReview = sorted.filter((c) => rejected.has(c.id) && c.zone === 'review').length;
  const counts: Record<ZoneFilter, number> = {
    judol: video.totals.judol - rejectedJudol,
    review: video.totals.review - rejectedReview,
    bukan: video.totals.bukan,
    all: video.commentCount - rejectedJudol - rejectedReview,
  };

  const toggle = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openReject = (ids: string[]) => ids.length && setDialog(ids);
  const confirmReject = () => {
    if (!dialog) return;
    setRejected((cur) => new Set([...cur, ...dialog]));
    setSelected(new Set());
    setToast(`${fmtNum(dialog.length)} komentar berhasil direject.`);
    setDialog(null);
  };

  const judolActive = sorted.filter((c) => c.zone === 'judol' && !rejected.has(c.id)).map((c) => c.id);
  const kwItems = kwFilter === 'all' ? video.keywords : video.keywords.filter((k) => k.type === kwFilter);
  const scanDone = scan.status === 'done';
  const running = scan.status === 'running';

  return (
    <div className="jg-win jg-hero-demo" ref={rootRef}>
      <div className="jg-win-bar">
        <span className="jg-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="jg-win-title"><AppLogo size={18} /> JudolGuard <em>· Detail video</em></span>
        <span className="jg-pill">Simulasi interaktif</span>
      </div>

      <div className="jg-hd-videos" role="radiogroup" aria-label="Pilih video untuk disimulasikan">
        {DEMO_VIDEOS.map((v, i) => (
          <button key={v.id} type="button" role="radio" aria-checked={videoIdx === i} onClick={() => pickVideo(i)} disabled={running}>
            <Thumb video={v} className="jg-thumb-xs" />
            <span>{v.shortTitle}</span>
          </button>
        ))}
      </div>

      <div className="jg-hd-head">
        <Thumb video={video} className="jg-thumb-md" />
        <div className="jg-hd-meta">
          <b title={video.title}>{video.title}</b>
          <span>
            {fmtNum(video.commentCount)} komentar · {scanDone ? 'Scan selesai' : running ? `Memindai ${scan.progress}%…` : 'Belum discan'}
          </span>
        </div>
        <button type="button" className="jg-btn jg-btn-indigo jg-btn-sm" onClick={runScan} disabled={running}>
          {running ? <Spinner size={12} /> : <Icon d="spark" size={13} />}
          {running ? 'Scan berjalan…' : scanDone ? 'Scan lagi' : 'Scan terbaru'}
        </button>
      </div>

      {running && (
        <div className="jg-hd-progress">
          <JobProgress
            status={scan.status}
            progress={scan.progress}
            runningLabel="Scan komentar terbaru berjalan…"
            doneLabel="Scan selesai"
            detail={`${fmtNum(processed)} dari ${fmtNum(video.commentCount)} komentar diproses.`}
          />
        </div>
      )}

      <div className="jg-hd-tabs" role="tablist" aria-label="Hasil scan">
        <button type="button" role="tab" aria-selected={tab === 'klasifikasi'} onClick={() => setTab('klasifikasi')}>
          <Icon d="shield" size={13} /> Klasifikasi 3 Zona
          {scanDone && <i className="jg-count jg-count-rose">{counts.judol} judol</i>}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'keyword'} onClick={() => setTab('keyword')}>
          <Icon d="key" size={13} /> Ekstraksi Keyword
          {extract.status === 'done' && <i className="jg-count">{video.keywords.length}</i>}
        </button>
      </div>

      <div className="jg-hd-body" role="tabpanel">
        {tab === 'klasifikasi' ? (
          scan.status === 'idle' ? (
            <div className="jg-empty">
              <Icon d="youtube" size={22} />
              <b>Belum discan</b>
              <span>Tekan <strong>Scan terbaru</strong> untuk mengelompokkan komentar video ini.</span>
            </div>
          ) : (
            <>
              <div className="jg-zone-tabs" role="radiogroup" aria-label="Filter zona">
                {ZONE_TABS.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    role="radio"
                    aria-checked={zone === z.id}
                    data-zone={z.id}
                    onClick={() => setZone(z.id)}
                  >
                    {z.label}
                    <em>{scanDone ? fmtNum(counts[z.id]) : '…'}</em>
                  </button>
                ))}
              </div>
              <div className="jg-hd-list">
                {visible.map((c) => (
                  <CommentItem
                    key={c.id}
                    comment={c}
                    compact
                    selected={selected.has(c.id)}
                    rejected={rejected.has(c.id)}
                    onToggle={() => toggle(c.id)}
                  />
                ))}
                {running && <div className="jg-skeleton" aria-hidden="true"><i /><i /></div>}
                {scanDone && !visible.length && <p className="jg-muted jg-center">Tidak ada komentar di zona ini.</p>}
              </div>

              {scanDone && extract.status === 'done' && (
                <div className="jg-hd-kw-strip">
                  <span className="jg-hd-kw-label">
                    <Icon d="key" size={12} /> Keyword diekstrak:
                  </span>
                  <div className="jg-hd-kw-chips">
                    {video.keywords.slice(0, 3).map((k) => (
                      <button
                        key={k.keyword}
                        type="button"
                        className={`jg-kw-pill ${k.type === 'situs' ? 'jg-kw-pill-rose' : 'jg-kw-pill-indigo'}`}
                        onClick={() => void copy(k.keyword, `strip-${k.keyword}`)}
                        title="Klik untuk menyalin keyword"
                      >
                        {k.keyword}
                        <Icon d={copied === `strip-${k.keyword}` ? 'check' : 'copy'} size={10} />
                      </button>
                    ))}
                    <button type="button" className="jg-kw-more" onClick={() => setTab('keyword')}>
                      +{Math.max(0, video.keywords.length - 3)} lainnya →
                    </button>
                  </div>
                </div>
              )}
            </>
          )
        ) : (
          <div className="jg-hd-kw">
            {!scanDone ? (
              <div className="jg-note jg-note-amber">
                {running ? 'Tunggu sampai Scan & Klasifikasi selesai.' : 'Jalankan Scan & Klasifikasi terlebih dahulu.'}
              </div>
            ) : extract.status === 'running' ? (
              <JobProgress
                status="running"
                progress={extract.progress}
                runningLabel="Ekstraksi keyword berjalan…"
                doneLabel="Ekstraksi selesai"
                detail={`${Math.min(3, Math.floor(extract.progress / 34) + 1)} dari 3 batch diproses.`}
              />
            ) : (
              <>
                <div className="jg-hd-kw-head">
                  <span>Hanya komentar zona judol yang dianalisis · siap tempel ke YouTube Studio</span>
                  <button type="button" className="jg-btn jg-btn-violet jg-btn-sm" onClick={extract.start}>
                    <Icon d="spark" size={12} /> Ekstrak ulang
                  </button>
                </div>
                <KeywordToolbar
                  filter={kwFilter}
                  setFilter={setKwFilter}
                  shown={kwItems.length}
                  allText={video.keywords.map((k) => k.keyword).join(', ')}
                />
                <div className="jg-hd-kw-scroll">
                  <KeywordCards keywords={kwItems} />
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {tab === 'klasifikasi' && scanDone && (
        <div className="jg-hd-foot">
          <span className="jg-muted">
            <Icon d="hand" size={13} /> Reject selalu butuh konfirmasi
          </span>
          <div>
            <button type="button" className="jg-btn jg-btn-rose-line jg-btn-sm" onClick={() => openReject(judolActive)} disabled={!judolActive.length}>
              Reject semua judol
            </button>
            <button type="button" className="jg-btn jg-btn-rose jg-btn-sm" onClick={() => openReject([...selected])} disabled={!selected.size}>
              Reject terpilih ({selected.size})
            </button>
          </div>
        </div>
      )}

      {toast && <div className="jg-toast" role="status">{toast}</div>}
      {dialog && <RejectDialog count={dialog.length} onCancel={() => setDialog(null)} onConfirm={confirmReject} />}
    </div>
  );
}
