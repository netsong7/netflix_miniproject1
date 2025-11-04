const { useEffect, useMemo, useState, useCallback, useRef } = React;

type MediaItem = {
  title: string;
  thumb: string;
  video: string;
};

type HeaderProps = { scrolled: boolean };
type HeroProps = { onPlay: () => void };
type RowProps = { title: string; items: MediaItem[]; onPlay: (item: MediaItem) => void };
type VideoModalProps = { open: boolean; src: string; onClose: () => void };

function Header({ scrolled }: HeaderProps) {
  return (
    <header className={"nav" + (scrolled ? " scrolled" : "") }>
      <div className="nav-left">
        <div className="brand">N</div>
        <nav className="nav-links">
          <a href="#">홈</a>
          <a href="#">시리즈</a>
          <a href="#">영화</a>
          <a href="#">내가 찜한 콘텐츠</a>
        </nav>
      </div>
      <div className="nav-actions">
        <button className="icon-btn" title="Search"><i className="fas fa-search" /></button>
        <button className="icon-btn" title="알림"><i className="fas fa-bell" /></button>
        <img src="./thumbnail2.png" alt="프로필" style={{width:32, height:32, borderRadius:'50%', objectFit:'cover', border:'1px solid rgba(255,255,255,.2)'}} />
      </div>
    </header>
  );
}

function Hero({ onPlay }: HeroProps) {
  const heroImage = "./thumbnail2.png";
  return (
    <section
      className="hero"
      style={{ backgroundImage: `url(${heroImage})` }}
      aria-label="Featured title"
    >
      <div className="hero-content">
        <h1 className="hero-title">당신이 찾던 영화와 시리즈</h1>
        <p className="hero-desc">
          최신 인기 콘텐츠부터 숨겨진 명작까지. 지금 즐겨보세요.
        </p>
        <div className="hero-cta">
          <button className="btn" onClick={onPlay}><i className="fas fa-play" style={{marginRight: 8}}/>재생</button>
          <button className="btn-outline"><i className="fas fa-info-circle" style={{marginRight: 8}}/>상세 정보</button>
        </div>
      </div>
    </section>
  );
}

function Row({ title, items, onPlay }: RowProps) {
  return (
    <section className="row">
      <h3 className="row-title">{title}</h3>
      <div className="card-strip">
        {items.map((item, idx) => (
          <article
            key={idx}
            className="card"
            role="button"
            tabIndex={0}
            onClick={() => onPlay(item)}
            onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => (e.key === 'Enter') && onPlay(item)}
          >
            <img src={item.thumb} alt={`${title} ${idx+1}`}
                 loading="lazy" />
            <div className="card-shadow" />
            <div className="play-overlay"><div className="play-button"><i className="fas fa-play" /></div></div>
          </article>
        ))}
      </div>
    </section>
  );
}

function VideoModal({ open, src, onClose }: VideoModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleClose = useCallback(async (e?: Event | React.SyntheticEvent) => {
    if (e && 'stopPropagation' in e && typeof (e as any).stopPropagation === 'function') {
      (e as any).stopPropagation();
    }
    if (e && 'preventDefault' in e && typeof (e as any).preventDefault === 'function') {
      (e as any).preventDefault();
    }
    if ((e as any)?.nativeEvent && typeof (e as any).nativeEvent.stopImmediatePropagation === 'function') {
      (e as any).nativeEvent.stopImmediatePropagation();
    }
    const v = videoRef.current;
    try {
      if (v) v.pause();
      if (v) {
        v.currentTime = 0;
        v.removeAttribute('src');
        v.load();
      }
    } catch {}
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (open) document.body.classList.add('modal-open');
    else document.body.classList.remove('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(e); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose]);

  // On open, ensure playback starts (no OS fullscreen)
  useEffect(() => {
    if (!open) return;
    const v = videoRef.current;
    if (!v) return;

    const playNow = async () => {
      try { await v.play().catch(() => {}); } catch {}
    };

    if (v.readyState >= 2) {
      playNow();
    } else {
      const once = () => playNow();
      v.addEventListener('loadedmetadata', once, { once: true } as AddEventListenerOptions);
      v.addEventListener('canplay', once, { once: true } as AddEventListenerOptions);
      return () => {
        v.removeEventListener('loadedmetadata', once as any);
        v.removeEventListener('canplay', once as any);
      };
    }
  }, [open, src]);

  if (!open) return null;
  return (
    <>
      <div className="modal-backdrop" onPointerDown={(e) => handleClose(e as any)} />
      <div className="modal" role="dialog" aria-modal="true" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <button aria-label="닫기" className="modal-close" onPointerDown={(e) => handleClose(e as any)}><i className="fas fa-times" /></button>
          <video ref={videoRef} src={src} controls autoPlay playsInline onEnded={(e) => handleClose(e as any)} />
        </div>
      </div>
    </>
  );
}

function App() {
  const [scrolled, setScrolled] = useState<boolean>(false);
  const [player, setPlayer] = useState<{ open: boolean; src: string }>({ open: false, src: '' });
  const suppressNextClickRef = useRef<boolean>(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true } as AddEventListenerOptions);
    return () => window.removeEventListener('scroll', onScroll as any);
  }, []);

  // Prevent accidental re-open from underlying click after closing modal
  useEffect(() => {
    const handler = (e: Event) => {
      if (suppressNextClickRef.current) {
        (e as any).preventDefault?.();
        (e as any).stopPropagation?.();
        suppressNextClickRef.current = false;
      }
    };
    window.addEventListener('click', handler as any, true);
    return () => window.removeEventListener('click', handler as any, true);
  }, []);

  const rows = useMemo<{ title: string; items: MediaItem[] }[]>(() => {
    const makeList = (count = 16): MediaItem[] => Array.from({ length: count }, () => ({
      title: '샘플',
      thumb: './thumbnail2.png',
      video: './sample.mp4',
    }));
    return [
      { title: '지금 뜨는 콘텐츠', items: makeList(14) },
      { title: '인기 콘텐츠', items: makeList(16) },
      { title: 'SF & 판타지', items: makeList(12) },
      { title: '코미디', items: makeList(10) },
      { title: '스릴러', items: makeList(10) },
    ];
  }, []);

  const openVideo = useCallback((item?: Partial<MediaItem>) => {
    try { window.history.pushState({ modal: true }, '', '#play'); } catch {}
    setPlayer({ open: true, src: item?.video || './sample.mp4' });
  }, []);
  const closeVideo = useCallback(() => setPlayer({ open: false, src: '' }), []);
  const closeVideoSafely = useCallback(() => {
    suppressNextClickRef.current = true;
    closeVideo();
    // In case some browsers queue events, keep suppression for a tick
    setTimeout(() => { suppressNextClickRef.current = false; }, 0);
  }, [closeVideo]);

  const closeVideoViaUI = useCallback((): void => {
    // If we have a history entry for the modal, navigate back to enable browser back behavior
    if ((window.history.state && (window.history.state as any).modal) || window.location.hash === '#play') {
      try { window.history.back(); return; } catch {}
    }
    closeVideoSafely();
  }, [closeVideoSafely]);

  // Close modal when navigating back
  useEffect(() => {
    const onPop = () => {
      if (player.open) {
        closeVideoSafely();
      }
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, [player.open, closeVideoSafely]);

  return (
    <>
      <Header scrolled={scrolled} />
      <main>
        <Hero onPlay={() => openVideo({ video: './sample.mp4' })} />
        <div className="rows">
          {rows.map((row, i) => (
            <Row key={i} title={row.title} items={row.items} onPlay={openVideo} />
          ))}
        </div>
        <div className="spacer" />
      </main>
      <VideoModal open={player.open} src={player.src} onClose={closeVideoViaUI} />
    </>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(<App />);