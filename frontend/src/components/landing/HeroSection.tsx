import * as React from 'react';

import { LandingCtx, type PaletteName } from './ctx';
import { HeroDemo } from './HeroDemo';
import { Meadow } from './meadow-canvas';
import { Avatar, Button, Icon, Mark, Title } from './primitives';

const NAV_ITEMS = [
  {
    label: 'Fitur Utama',
    items: [
      {
        label: 'Scan Komentar Terbaru',
        href: '#ways',
        text: 'Periksa komentar terbaru pada video yang Anda pilih',
      },
      {
        label: 'Deteksi Samaran Huruf & Situs Baru',
        href: '#features',
        text: 'Kenali huruf bergaya, singkatan angka, dan promosi terselubung',
      },
      {
        label: 'Salin Kata Kunci ke YouTube Studio',
        href: '#features',
        text: 'Kumpulkan daftar nama situs spam siap tempel ke Blocked words',
      },
      {
        label: 'Chatbot Analisis Pelaku Spam',
        href: '#platform',
        text: 'Temukan akun paling sering nyepam & jam serangan ramai',
      },
      {
        label: 'Monitoring Sentinel Telegram',
        href: '#platform',
        text: 'Dapatkan kabar dari video pilihan tanpa membuka web terus-menerus',
      },
    ],
  },
  { label: 'Cara Kerja', href: '#ways' },
  { label: 'Tur Aplikasi', href: '#platform' },
  { label: 'Keamanan', href: '#security' },
  { label: 'FAQ', href: '#faq' },
];

const PALETTE_LABELS: { id: PaletteName; label: string }[] = [
  { id: 'meadow', label: 'Indigo' },
  { id: 'lavender', label: 'Studio' },
  { id: 'harvest', label: 'Emerald' },
];

export function LandingNav() {
  const { user, login, logout, go, palette, setPalette, dark, toggleDark } = React.useContext(LandingCtx);
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(-1);
  const [sheet, setSheet] = React.useState(false);
  const ref = React.useRef<HTMLElement | null>(null);
  const closeT = React.useRef(0);

  React.useEffect(() => {
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    if (open < 0 && !sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(-1);
        setSheet(false);
      }
    };
    const onAway = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(-1);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onAway);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onAway);
    };
  }, [open, sheet]);

  const follow = (href?: string) => (e: React.MouseEvent) => {
    if (href && href.startsWith('#')) {
      e.preventDefault();
      setOpen(-1);
      setSheet(false);
      go(href.slice(1));
    } else if (!href) {
      e.preventDefault();
    }
  };

  const hold = (i: number) => {
    window.clearTimeout(closeT.current);
    setOpen(i);
  };
  const drop = () => {
    window.clearTimeout(closeT.current);
    closeT.current = window.setTimeout(() => setOpen(-1), 160);
  };

  return (
    <header ref={ref} className="msp-nav" data-scrolled={scrolled || sheet ? '' : undefined}>
      <div className="msp-wrap msp-nav-row">
        <a href="#top" className="msp-brand" onClick={follow('#top')} aria-label="JudolGuard, kembali ke atas">
          <Mark />
          <span>JudolGuard</span>
        </a>

        <nav className="msp-nav-links" aria-label="Navigasi utama">
          {NAV_ITEMS.map((it, i) =>
            it.items ? (
              <div
                key={it.label}
                className="msp-nav-item"
                onPointerEnter={(e) => e.pointerType === 'mouse' && hold(i)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && drop()}
              >
                <button
                  type="button"
                  className="msp-nav-link"
                  aria-expanded={open === i}
                  aria-haspopup="true"
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {it.label}
                  <Icon d="down" size={13} className="msp-chev" />
                </button>
                <div className="msp-menu" data-open={open === i ? '' : undefined} role="menu" aria-label={it.label}>
                  <div className="msp-menu-list">
                    {it.items.map((s) => (
                      <a
                        key={s.label}
                        role="menuitem"
                        href={s.href}
                        onClick={follow(s.href)}
                        className="msp-menu-link"
                        tabIndex={open === i ? 0 : -1}
                      >
                        <b>{s.label}</b>
                        <span>{s.text}</span>
                      </a>
                    ))}
                  </div>
                  <a href="#top" className="msp-menu-feature" onClick={follow('#top')} tabIndex={open === i ? 0 : -1}>
                    <span className="msp-menu-art">{open === i && <Meadow scene="resolve" />}</span>
                    <b>Simulasi Moderasi 3 Zona</b>
                    <span>Klik komentar di layar atas untuk melihat cara AI memisahkan spam dan komentar asli.</span>
                  </a>
                </div>
              </div>
            ) : (
              <a key={it.label} className="msp-nav-link" href={it.href} onClick={follow(it.href)}>
                {it.label}
              </a>
            ),
          )}
        </nav>

        <div className="msp-nav-actions">
          <div className="msp-seg msp-login" role="radiogroup" aria-label="Tema warna">
            {PALETTE_LABELS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={palette === p.id}
                onClick={() => setPalette(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="msp-nav-link"
            onClick={toggleDark}
            aria-label={dark ? 'Gunakan mode terang' : 'Gunakan mode gelap'}
            title={dark ? 'Mode terang' : 'Mode gelap'}
          >
            <Icon d={dark ? 'sun' : 'moon'} size={15} />
          </button>

          {user ? (
            <>
              <span className="msp-nav-link msp-login" title={user.email}>
                {user.thumbnail_url ? (
                  <img
                    src={user.thumbnail_url}
                    alt={user.channel_title}
                    width={22}
                    height={22}
                    style={{ borderRadius: '50%' }}
                  />
                ) : (
                  <Avatar name={user.channel_title} size={22} />
                )}
                <b>{user.channel_title}</b>
              </span>
              <Button variant="line" onClick={() => { window.location.href = '/videos'; }} className="msp-nav-cta">
                Buka Video Channel
              </Button>
              <Button variant="line" onClick={logout} className="msp-nav-cta">
                Keluar
              </Button>
            </>
          ) : (
            <Button onClick={() => login('/videos')} className="msp-nav-cta" arrow>
              Masuk dengan YouTube
            </Button>
          )}

          <button
            type="button"
            className="msp-burger"
            aria-label={sheet ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={sheet}
            onClick={() => setSheet(!sheet)}
          >
            <Icon d={sheet ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      <div className="msp-sheet" data-open={sheet ? '' : undefined} aria-hidden={!sheet}>
        <div className="msp-wrap">
          {NAV_ITEMS.map((it) => (
            <div key={it.label} className="msp-sheet-group">
              {it.items ? (
                <>
                  <p className="msp-sheet-head">{it.label}</p>
                  {it.items.map((s) => (
                    <a key={s.label} href={s.href} onClick={follow(s.href)} tabIndex={sheet ? 0 : -1}>
                      {s.label}
                    </a>
                  ))}
                </>
              ) : (
                <a href={it.href} onClick={follow(it.href)} tabIndex={sheet ? 0 : -1} className="msp-sheet-top">
                  {it.label}
                </a>
              )}
            </div>
          ))}
          <div className="msp-sheet-actions">
            <Button variant="line" onClick={toggleDark}>
              {dark ? 'Mode Terang' : 'Mode Gelap'}
            </Button>
            {user ? (
              <Button
                onClick={() => {
                  setSheet(false);
                  window.location.href = '/videos';
                }}
              >
                Buka Video Channel ({user.channel_title})
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setSheet(false);
                  login('/videos');
                }}
              >
                Masuk dengan YouTube
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function LandingHero() {
  const { user, login, go } = React.useContext(LandingCtx);

  return (
    <section
      className="msp-hero"
      data-sec="top"
      style={{ minHeight: 'calc(min(100svh, 820px) - 68px)' }}
      aria-labelledby="msp-hero-title"
    >
      <div className="msp-wrap msp-hero-grid">
        <div className="msp-hero-copy">
          <button type="button" className="msp-badge msp-rise" onClick={() => go('features')}>
            <b>Moderasi AI</b>
            Bantu meninjau komentar judi online YouTube
            <Icon d="arrow" size={13} />
          </button>

          <Title
            as="h1"
            text={'Bersihkan komentar judol,\nkeputusan tetap di tangan Anda.'}
            className="msp-h1 msp-rise"
            id="msp-hero-title"
          />

          <p className="msp-lede msp-rise">
             Pilih video dari channel YouTube Anda dan jalankan Scan komentar terbaru. JudolGuard membantu mengenali
             pola promosi yang disamarkan, lalu mengelompokkannya ke tiga zona untuk Anda tinjau. Jika masih ada
             histori komentar, Anda dapat melanjutkan dengan Scan komentar lama.
          </p>

          <div className="msp-hero-actions msp-rise">
            {user ? (
              <Button onClick={() => { window.location.href = '/videos'; }} arrow>
                Buka Video Channel: {user.channel_title}
              </Button>
            ) : (
              <Button onClick={() => login('/videos')} arrow>
                Hubungkan Channel YouTube
              </Button>
            )}
            <Button variant="ghost" onClick={() => go('ways')}>
              Lihat Cara Kerjanya
            </Button>
          </div>

          {/* <p className="msp-note msp-rise">
            Login resmi Google &amp; YouTube · Tanpa penghapusan otomatis · Dilengkapi daftar kata kunci blokir.
          </p> */}
        </div>

        <div className="msp-hero-art msp-hero-art-demo msp-rise">
          <Meadow scene="hero" label="Latar visual gelombang pelindung AI JudolGuard" />
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}
