import * as React from 'react';

import { LandingCtx } from './ctx';
import { FAQ_ITEMS, PLATFORM_TABS, SECURITY_ITEMS } from './data';
import { useReduced } from './hooks';
import { Meadow, useInView, type MspScene } from './meadow-canvas';
import { Button, Eyebrow, Icon, Mark, Title } from './primitives';
import { StoryDemo, TourDemo, WayDemo, type StoryKind } from './SectionDemos';

/* =====================================================================
   1. TIGA TAHAP KERJA (#ways)
   ===================================================================== */

interface WayDef {
  scene: MspScene;
  kind: 'batch' | 'prepare' | 'human';
  title: string;
  text: string;
}

const WAY_DEFS: WayDef[] = [
  {
    scene: 'learn',
    kind: 'batch',
    title: '1. Pilih Video & Scan Terbaru',
    text: 'Pilih video dari daftar channel Anda lalu jalankan Scan komentar terbaru. Jika masih ada histori komentar, lanjutkan dengan Scan komentar lama.',
  },
  {
    scene: 'resolve',
    kind: 'prepare',
    title: '2. AI Mengenali Samaran Teks Spammer',
    text: 'Komentar yang diambil langsung dikelompokkan ke Judol, Perlu review, dan Bukan judol agar pola spam terpisah dari komentar penonton asli.',
  },
  {
    scene: 'escalate',
    kind: 'human',
    title: '3. Tinjau & Ambil Keputusan',
    text: 'Tinjau hasil klasifikasi, pilih komentar yang ingin ditindak, lalu lakukan reject setelah melihat estimasi kuota dan mengonfirmasi pilihan.',
  },
];

function WayCard({ way }: { way: WayDef }) {
  const ref = React.useRef<HTMLElement | null>(null);
  const view = useInView(ref, '0px 0px -15% 0px');
  const [play, setPlay] = React.useState(0);

  React.useEffect(() => {
    if (view.seen) setPlay((p) => p || 1);
  }, [view.seen]);

  return (
    <article ref={ref} className="msp-way msp-rise">
      <div className="msp-way-art msp-way-art-demo">
        <Meadow scene={way.scene} />
        <WayDemo kind={way.kind} play={play} />
      </div>
      <h3>{way.title}</h3>
      <p>{way.text}</p>
    </article>
  );
}

export function WaysSection() {
  return (
    <section className="msp-section" data-sec="ways" aria-labelledby="msp-ways-title">
      <div className="msp-wrap">
        <Eyebrow>Cara Kerja</Eyebrow>
        <Title
          text={'Tiga langkah praktis membersihkan\nkolom komentar channel Anda.'}
          className="msp-rise"
          id="msp-ways-title"
        />
        <div className="msp-ways">
          {WAY_DEFS.map((w) => (
            <WayCard key={w.kind} way={w} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   2. STICKY SCROLL FEATURE STORY (#features - 4 Keunggulan + Sentinel)
   ===================================================================== */

const STORY_STEPS: {
  scene: MspScene;
  kind: StoryKind;
  title: string;
  text: string;
}[] = [
  {
    scene: 'smarter',
    kind: 'disguise',
    title: 'Tetap mengenali spam meski pelaku terus berganti nama situs.',
    text: 'Huruf bergaya, spasi berjarak, hingga angka pengganti huruf tetap terbaca dan dikelompokkan ke 3 zona—tanpa mengganggu komentar penonton asli.',
  },
  {
    scene: 'voice',
    kind: 'keywords',
    title: 'Kumpulkan nama situs spam untuk diblokir di YouTube Studio.',
    text: 'Setelah scan selesai, JudolGuard merangkum nama situs dan kata promosi dari komentar zona Judol, siap disalin ke Blocked words YouTube Studio.',
  },
  {
    scene: 'overnight',
    kind: 'chatbot',
    title: 'Tanyakan siapa akun penyebar spam paling aktif di channel Anda.',
    text: 'Asisten Analisis Spam menjawab pertanyaan Anda berdasarkan data komentar yang sudah tersimpan di channel—lengkap dengan pertanyaan cepat.',
  },
  {
    scene: 'story',
    kind: 'sentinel',
    title: 'Notifikasi otomatis di Telegram berdasarkan video pilihan Anda.',
    text: 'Aktifkan Sentinel lewat perintah /pantau hanya untuk video yang ingin dijaga. Saat komentar judol atau perlu review baru muncul, bot Telegram langsung mengirim ringkasan beserta tautan tinjau ke web.',
  },
];

export function FeatureStorySection() {
  const { user, login } = React.useContext(LandingCtx);
  const [active, setActive] = React.useState(0);
  const steps = React.useRef<(HTMLElement | null)[]>([]);

  React.useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: '-42% 0px -42% 0px' },
    );
    steps.current.forEach((s) => s && io.observe(s));
    return () => io.disconnect();
  }, []);

  const onCta = () => {
    if (user) window.location.href = '/videos';
    else login('/videos');
  };

  return (
    <section className="msp-section" data-sec="features" aria-labelledby="msp-features-title">
      <div className="msp-wrap">
        <Eyebrow>Keunggulan JudolGuard</Eyebrow>
        <Title
          text={'Moderasi lebih cerdas,\ntanpa ribet urusan teknis.'}
          className="msp-rise"
          id="msp-features-title"
        />

        <div className="msp-story">
          <div className="msp-story-stage">
            {STORY_STEPS.map((f, i) => (
              <div
                key={f.kind}
                className="msp-stage-layer"
                data-on={active === i ? '' : undefined}
                aria-hidden={active !== i}
              >
                <Meadow scene={f.scene} active={active === i} />
                <div className="msp-stage-card msp-stage-card-demo">
                  <StoryDemo kind={f.kind} active={active === i} />
                </div>
              </div>
            ))}
            <div className="msp-stage-dots" role="tablist" aria-label="Pilih keunggulan">
              {STORY_STEPS.map((f, i) => (
                <button
                  key={f.kind}
                  type="button"
                  role="tab"
                  aria-selected={active === i}
                  aria-label={`Keunggulan ${i + 1}`}
                  className="msp-stage-dot"
                  data-on={active === i ? '' : undefined}
                  onClick={() => {
                    setActive(i);
                    steps.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                />
              ))}
            </div>
          </div>

          <div className="msp-story-steps">
            {STORY_STEPS.map((f, i) => (
              <article
                key={f.kind}
                className="msp-step"
                data-i={i}
                data-on={active === i ? '' : undefined}
                ref={(el) => {
                  steps.current[i] = el;
                }}
              >
                <div className="msp-step-media msp-step-media-demo">
                  <Meadow scene={f.scene} />
                  <div className="msp-stage-card msp-stage-card-demo">
                    <StoryDemo kind={f.kind} active={active === i} />
                  </div>
                </div>
                <div className="msp-step-copy">
                  <span className="msp-step-n">{`0${i + 1}`}</span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                  <Button variant="solid" onClick={onCta} arrow>
                    {user ? `Buka Video Channel` : 'Hubungkan Channel YouTube'}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   3. TUR LAYAR APLIKASI (#platform - 6 Tab Interaktif)
   ===================================================================== */

export function PlatformTourSection() {
  const { user, login } = React.useContext(LandingCtx);
  const reduced = useReduced();
  const [tab, setTab] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  const [manual, setManual] = React.useState(false);
  const ref = React.useRef<HTMLDivElement | null>(null);
  const view = useInView(ref);

  const auto = !manual && !held && !reduced && view.now;
  const cur = PLATFORM_TABS[tab];

  const pick = (i: number) => {
    setManual(true);
    setTab(i);
  };

  const onCta = () => {
    if (user) window.location.href = '/videos';
    else login('/videos');
  };

  return (
    <section className="msp-section" data-sec="platform" aria-labelledby="msp-platform-title">
      <div className="msp-wrap">
        <Eyebrow>Tur Tampilan Aplikasi</Eyebrow>
        <Title
          text={'Satu dashboard rapi untuk memindai,\nmeninjau, dan membantu memblokir spam.'}
          className="msp-rise"
          id="msp-platform-title"
        />

        <div
          className="msp-tour msp-rise"
          ref={ref}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocusCapture={() => setHeld(true)}
          onBlurCapture={() => setHeld(false)}
        >
          <div className="msp-tabs" role="tablist" aria-label="Layar aplikasi JudolGuard">
            {PLATFORM_TABS.map((t, i) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                id={`msp-tab-${i}`}
                aria-selected={tab === i}
                aria-controls="msp-tabpanel"
                tabIndex={tab === i ? 0 : -1}
                className="msp-tab"
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + PLATFORM_TABS.length) % PLATFORM_TABS.length;
                    pick(n);
                    document.getElementById(`msp-tab-${n}`)?.focus();
                  }
                }}
              >
                <Icon d={t.icon} size={15} />
                {t.label}
                {tab === i && (
                  <span
                    className="msp-tab-progress"
                    data-run={auto ? '' : undefined}
                    onAnimationEnd={() => auto && setTab((tab + 1) % PLATFORM_TABS.length)}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="msp-tour-body" role="tabpanel" id="msp-tabpanel" aria-labelledby={`msp-tab-${tab}`}>
            <div className="msp-tour-copy" key={`c-${tab}`}>
              <h3>{cur.title}</h3>
              <ul>
                {cur.points.map((p) => (
                  <li key={p.title}>
                    <span className="msp-tick">
                      <Icon d="check" size={13} stroke={2} />
                    </span>
                    <span>
                      <b>{p.title}</b>
                      {p.text}
                    </span>
                  </li>
                ))}
              </ul>
              <Button onClick={onCta} className="msp-wide" arrow>
                {user ? `Lanjutkan sebagai ${user.channel_title}` : 'Masuk dengan Akun YouTube'}
              </Button>
            </div>

            <div className="msp-tour-art msp-tour-art-demo">
              <Meadow scene="platform" />
              <div className="msp-tour-stage" key={cur.kind}>
                <TourDemo kind={cur.kind} onJumpTab={pick} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   4. KEAMANAN & PRIVASI KREATOR (#security)
   ===================================================================== */

export function SecuritySection() {
  return (
    <section className="msp-section msp-band" data-sec="security" aria-labelledby="msp-security-title">
      <div className="msp-wrap msp-center">
        <Eyebrow>Keamanan &amp; Kendali Kreator</Eyebrow>
        <Title
          text={'Aman untuk channel Anda,\npenuh di bawah kendali Anda.'}
          className="msp-rise"
          id="msp-security-title"
        />
        <p className="msp-sub msp-rise">
          JudolGuard dibangun mengikuti pedoman resmi YouTube agar Anda dapat memoderasi komentar dengan tenang tanpa
          risiko salah hapus.
        </p>

        <div className="msp-sec-grid">
          {SECURITY_ITEMS.map((s) => (
            <article key={s.title} className="msp-sec msp-rise">
              <span className="msp-sec-icon">
                <Icon d={s.icon} size={18} />
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   5. PERTANYAAN UMUM / FAQ (#faq)
   ===================================================================== */

export function FaqSection() {
  const [open, setOpen] = React.useState(0);
  const half = Math.ceil(FAQ_ITEMS.length / 2);
  const cols = [FAQ_ITEMS.slice(0, half), FAQ_ITEMS.slice(half)];
  const uid = React.useId().replace(/:/g, '');

  return (
    <section className="msp-section msp-cta-sec" data-sec="faq" aria-labelledby="msp-faq-title">
      <div className="msp-wrap">
        <Eyebrow>Pertanyaan Umum</Eyebrow>
        <Title
          text={'Hal yang sering ditanyakan\noleh pemilik channel YouTube.'}
          className="msp-rise"
          id="msp-faq-title"
        />
        <div className="msp-faq">
          {cols.map((col, c) => (
            <div key={c} className="msp-faq-col msp-rise">
              {col.map((f, k) => {
                const i = c * half + k;
                const on = open === i;
                return (
                  <div key={f.q} className="msp-qa" data-open={on ? '' : undefined}>
                    <button
                      type="button"
                      aria-expanded={on}
                      aria-controls={`${uid}-a${i}`}
                      id={`${uid}-q${i}`}
                      onClick={() => setOpen(on ? -1 : i)}
                    >
                      {f.q}
                      <span className="msp-qa-icon" aria-hidden="true">
                        <Icon d="plus" size={16} />
                      </span>
                    </button>
                    <div className="msp-qa-a" id={`${uid}-a${i}`} role="region" aria-labelledby={`${uid}-q${i}`}>
                      <div>
                        <p>{f.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   6. FOOTER
   ===================================================================== */

const FOOTER_COLUMNS = [
  {
    title: 'Fitur Utama',
    links: [
      { label: 'Scan Komentar Video', href: '#ways' },
      { label: 'Deteksi Samaran Huruf', href: '#features' },
      { label: 'Review 3 Zona & Reject', href: '#platform' },
      { label: 'Daftar Kata Kunci Blokir', href: '#features' },
    ],
  },
  {
    title: 'Analisis & Monitoring',
    links: [
      { label: 'Asisten Analisis Spam', href: '#features' },
      { label: 'Akun Spammer Terbanyak', href: '#platform' },
      { label: 'Pola Jam Serangan Spam', href: '#platform' },
      { label: 'Monitoring Sentinel Telegram', href: '#features' },
    ],
  },
  {
    title: 'Keamanan & Privasi',
    links: [
      { label: 'Login Resmi YouTube', href: '#security' },
      { label: 'Tanpa Reject Otomatis', href: '#security' },
      { label: 'Pembersihan Data 30 Hari', href: '#security' },
    ],
  },
  {
    title: 'Bantuan',
    links: [
      { label: 'Pertanyaan Umum (FAQ)', href: '#faq' },
      { label: 'Kembali ke Atas', href: '#top' },
    ],
  },
];

export function FooterSection() {
  const { go } = React.useContext(LandingCtx);

  const onLink = (href: string) => (e: React.MouseEvent) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      go(href.slice(1));
    }
  };

  return (
    <footer className="msp-footer">
      <div className="msp-wrap">
        <div className="msp-foot-top">
          <div className="msp-foot-brand">
            <a href="#top" className="msp-brand" onClick={onLink('#top')}>
              <Mark />
              <span>JudolGuard</span>
            </a>
            <p>
              Asisten cerdas moderasi komentar judi online untuk pemilik channel YouTube. AI memberi rekomendasi,
              manusia yang memutuskan.
            </p>
          </div>
          {FOOTER_COLUMNS.map((c) => (
            <nav key={c.title} className="msp-foot-col" aria-label={c.title}>
              <p>{c.title}</p>
              {c.links.map((l) => (
                <a key={l.label} href={l.href} onClick={onLink(l.href)}>
                  {l.label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <div className="msp-foot-bottom">
          <p>© 2026 JudolGuard · Moderasi Komentar YouTube Berbasis AI.</p>
          <p className="msp-status">
            <i />
            Siap melindungi kolom komentar channel Anda
          </p>
        </div>
      </div>
    </footer>
  );
}
