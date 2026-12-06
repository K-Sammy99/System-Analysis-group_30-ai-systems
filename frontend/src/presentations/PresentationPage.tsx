import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  LuChevronLeft, LuChevronRight, LuMaximize, LuMinimize, LuNotebookPen, LuLayoutGrid, LuTimer, LuPause, LuPlay,
  LuRotateCcw, LuPrinter, LuFileDown, LuArrowLeft, LuX, LuSettings2, LuVolume2, LuVolumeX, LuMusic, LuCirclePlay, LuCirclePause,
} from 'react-icons/lu';
import { SECOND_CHOICES, speechSupported, useSlideshow, useVoices, type MusicSource } from './autoplay';
import { findSystem, systemCode } from '../data/systems';
import { useFullSystem } from '../systems/registry';
import { href, navigate } from '../core/router';
import { useToast } from '../core/toast';
import { buildSlides, type Slide } from './slides';
import { LoadingSkeleton, LoadError } from '../pages/SystemRoute';
import { PresentationCentre } from '../pages/Pages';

// Presentation player: 1280×720 slides scaled to the stage, keyboard control, thumbnails,
// timer, speaker notes, full screen, print/PDF, PowerPoint export and the demo round trip.

const BASE_W = 1280, BASE_H = 720;

const ScaledSlide = ({ slide, width, accent }: { slide: Slide; width: number; accent: string }) => (
  <div className="slide-scale" style={{ width, height: (width * BASE_H) / BASE_W }}>
    <div className="slide" style={{ transform: `scale(${width / BASE_W})`, ['--accent' as string]: accent }} data-theme="dark">
      {slide.body}
    </div>
  </div>
);

const useStageWidth = (ref: React.RefObject<HTMLDivElement | null>, deps: unknown[]) => {
  const [w, setW] = useState(() => Math.min(960, Math.max(280, window.innerWidth - 40)));
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setW(Math.max(280, Math.min(r.width, (r.height * BASE_W) / BASE_H)));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return w;
};

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const PresentationRoute = ({ num, query }: { num?: string; query: URLSearchParams }) => {
  const s = num ? findSystem(num) : undefined;
  const full = useFullSystem(s?.num ?? '');
  if (!num || !s) return <PresentationCentre />;
  if (full.status === 'missing') return <PresentationCentre num={num} />;
  if (full.status === 'error') return <LoadError />;
  if (full.status !== 'ready' || !full.data) return <LoadingSkeleton label="Loading presentation" />;
  return <Player key={s.num} sNum={s.num} startSlide={Number(query.get('slide') ?? 1)} defData={full.data.def} />;
};

const Player = ({ sNum, startSlide, defData }: { sNum: string; startSlide: number; defData: Parameters<typeof buildSlides>[1] }) => {
  const s = findSystem(sNum)!;
  const slides = useMemo(() => buildSlides(s, defData), [s, defData]);
  const [i, setI] = useState(Math.min(Math.max(1, startSlide || 1), 13) - 1);
  const [dir, setDir] = useState(1);
  const [notes, setNotes] = useState(true);
  const [thumbs, setThumbs] = useState(true);
  const [fs, setFs] = useState(false);
  const [running, setRunning] = useState(false);
  const [secs, setSecs] = useState(0);
  const [exporting, setExporting] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  const print = () => { flushSync(() => setPrinting(true)); window.setTimeout(() => window.print(), 250); };
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const width = useStageWidth(stageRef, [notes, thumbs, fs]);
  const { notify } = useToast();

  // Follow ?slide= when the address changes (e.g. returning from the live demo).
  useEffect(() => { if (startSlide >= 1 && startSlide <= 13) setI(startSlide - 1); }, [startSlide]);

  const go = useCallback((n: number) => {
    const next = Math.min(Math.max(0, n), slides.length - 1);
    setI((cur) => { setDir(next >= cur ? 1 : -1); return next; });
    history.replaceState(null, '', `#/present/${sNum}?slide=${next + 1}`);
  }, [slides.length, sNum]);
  const notesList = useMemo(() => slides.map((x) => x.notes), [slides]);
  const show = useSlideshow({ index: i, count: slides.length, notes: notesList, go });
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleFs = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (rootRef.current?.requestFullscreen) await rootRef.current.requestFullscreen();
      else setFs((f) => !f);
    } catch { setFs((f) => !f); }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.querySelector('.diagram-full')) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(i + 1); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(i - 1); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(slides.length - 1);
      else if (e.key.toLowerCase() === 'f') toggleFs();
      else if (e.key.toLowerCase() === 'n') setNotes((v) => !v);
      else if (e.key.toLowerCase() === 't') setThumbs((v) => !v);
      else if (e.key.toLowerCase() === 'p') show.toggle();
      else if (e.key.toLowerCase() === 'm') show.update({ narrate: !show.settings.narrate });
      else if (e.key === 'Escape' && showPanel) setShowPanel(false);
      else if (e.key.toLowerCase() === 'd' && i === 10) navigate(`/systems/${sNum}/demo?present=1&slide=11`);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, go, slides.length, sNum, show.toggle, show.update, show.settings.narrate, showPanel]);

  const pptx = async () => {
    setExporting('Preparing PowerPoint…');
    try {
      const { exportPptx } = await import('./pptx');
      await exportPptx(s, defData, setExporting);
      notify('success', 'PowerPoint downloaded', '13 slides with speaker notes; diagrams are embedded as images.');
    } catch (e) {
      console.error('PowerPoint export failed', e);
      notify('error', 'PowerPoint export failed', e instanceof Error ? e.message : 'Unknown error');
    } finally { setExporting(null); }
  };

  const slide = slides[i];
  return (
    <div ref={rootRef} className={`player${fs ? ' is-fullscreen' : ''}`} style={{ ['--accent' as string]: s.accent }}>
      <div className="player__bar">
        <a className="btn btn--ghost btn--sm" href={href('/present')}><LuArrowLeft aria-hidden="true" /> <span className="hide-sm">All decks</span></a>
        <div className="player__title"><strong>{systemCode(s)} · {s.short}</strong><span className="muted small">{slide.title}</span></div>
        <div className="player__timer" aria-label="Presentation timer">
          <LuTimer aria-hidden="true" /><span aria-live="off">{fmt(secs)}</span>
          <button className="icon-btn icon-btn--sm" onClick={() => setRunning((r) => !r)} aria-label={running ? 'Pause timer' : 'Start timer'}>{running ? <LuPause /> : <LuPlay />}</button>
          <button className="icon-btn icon-btn--sm" onClick={() => { setSecs(0); setRunning(false); }} aria-label="Reset timer"><LuRotateCcw /></button>
        </div>
        <div className={`player__show${show.playing ? ' is-playing' : ''}`} aria-label="Automatic slideshow">
          <button className="show-btn" onClick={show.toggle} aria-pressed={show.playing} data-autoplay
            aria-label={show.playing ? 'Pause slideshow (P)' : 'Play slideshow automatically (P)'}>
            {show.playing ? <LuCirclePause aria-hidden="true" /> : <LuCirclePlay aria-hidden="true" />}
            <span>{show.playing ? 'Pause' : 'Auto-play'}</span>
          </button>
          <span className="show-count" aria-live="off" data-countdown title="Time left on this slide">
            {show.waitingForVoice ? 'narrating…' : `${Math.ceil(show.remaining / 1000)}s`}
          </span>
          <button className={`icon-btn icon-btn--sm${show.settings.narrate ? ' is-on' : ''}`} onClick={() => show.update({ narrate: !show.settings.narrate })}
            aria-pressed={show.settings.narrate} aria-label="Read speaker notes aloud (M)" data-tip="Narration (M)" disabled={!speechSupported()} data-narrate>
            {show.settings.narrate ? <LuVolume2 /> : <LuVolumeX />}
          </button>
          <button className={`icon-btn icon-btn--sm${showPanel ? ' is-on' : ''}`} onClick={() => setShowPanel((v) => !v)} aria-expanded={showPanel} aria-controls="show-settings" aria-label="Slideshow settings" data-tip="Slideshow settings"><LuSettings2 /></button>
        </div>
        <div className="player__tools">
          <button className={`icon-btn icon-btn--sm${thumbs ? ' is-on' : ''}`} onClick={() => setThumbs((v) => !v)} aria-pressed={thumbs} aria-label="Slide thumbnails (T)" data-tip="Thumbnails (T)"><LuLayoutGrid /></button>
          <button className={`icon-btn icon-btn--sm${notes ? ' is-on' : ''}`} onClick={() => setNotes((v) => !v)} aria-pressed={notes} aria-label="Speaker notes (N)" data-tip="Notes (N)"><LuNotebookPen /></button>
          <button className="icon-btn icon-btn--sm" onClick={print} aria-label="Print or save as PDF" data-tip="Print / PDF"><LuPrinter /></button>
          <button className="icon-btn icon-btn--sm" onClick={pptx} disabled={!!exporting} aria-label="Download PowerPoint" data-tip="PowerPoint"><LuFileDown /></button>
          <button className="icon-btn icon-btn--sm" onClick={toggleFs} aria-label={fs ? 'Exit full screen (F)' : 'Full screen (F)'} data-tip="Full screen (F)">{fs ? <LuMinimize /> : <LuMaximize />}</button>
        </div>
      </div>
      <div className="player__progress" role="progressbar" aria-valuemin={1} aria-valuemax={13} aria-valuenow={i + 1} aria-label="Slide progress"><span style={{ width: `${((i + 1) / slides.length) * 100}%` }} /></div>
      {show.playing && <div className="player__countdown" aria-hidden="true"><span style={{ width: `${show.progress * 100}%` }} /></div>}
      {showPanel && <ShowSettingsPanel show={show} slides={slides.length} onClose={() => setShowPanel(false)} />}
      {show.musicFile && <audio ref={show.audioRef} src={show.musicFile.url} loop preload="auto" />}
      <div className="player__main">
        {thumbs && (
          <ol className="player__thumbs" aria-label="Slides">
            {slides.map((sl, k) => (
              <li key={sl.n}>
                <button className={k === i ? 'is-active' : undefined} onClick={() => go(k)} aria-current={k === i ? 'true' : undefined} aria-label={`Slide ${sl.n}: ${sl.title}`}>
                  <span className="player__thumb-n">{sl.n}</span>
                  <span className="player__thumb-t">{sl.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="player__center">
          <div className="player__stage" ref={stageRef}>
            <div key={i} className={`slide-anim slide-anim--${dir > 0 ? 'next' : 'prev'}`} aria-roledescription="slide" aria-label={`Slide ${i + 1} of 13: ${slide.title}`}>
              <ScaledSlide slide={slide} width={width} accent={s.accent} />
            </div>
          </div>
          <div className="player__nav">
            <button className="btn btn--ghost btn--sm" onClick={() => go(i - 1)} disabled={i === 0}><LuChevronLeft aria-hidden="true" /> Previous</button>
            <span className="player__count">{i + 1} / {slides.length}</span>
            <button className="btn btn--primary btn--sm" onClick={() => go(i + 1)} disabled={i === slides.length - 1}>Next <LuChevronRight aria-hidden="true" /></button>
          </div>
          {notes && (
            <section className="player__notes" aria-label="Speaker notes">
              <header><LuNotebookPen aria-hidden="true" /> <strong>Presenter script · slide {i + 1}</strong>{i === 10 && <span className="muted small">Press D or the button on the slide to open the live demo</span>}</header>
              <p>{slide.notes}</p>
            </section>
          )}
        </div>
      </div>
      {exporting && <div className="player__busy" role="status"><span className="spinner" aria-hidden="true" />{exporting}</div>}
      {/* Print version: every slide on its own landscape page */}
      {printing && <div className="print-deck" aria-hidden="true">
        {slides.map((sl) => (
          <div key={sl.n} className="print-page">
            <div className="slide" data-theme="dark" style={{ ['--accent' as string]: s.accent }}>{sl.body}</div>
            <p className="print-notes"><b>Notes:</b> {sl.notes}</p>
          </div>
        ))}
      </div>}
    </div>
  );
};

const fmtLong = (sec: number) => (sec >= 60 ? `${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} s` : ''}` : `${sec} s`);

const ShowSettingsPanel = ({ show, slides, onClose }: { show: ReturnType<typeof useSlideshow>; slides: number; onClose: () => void }) => {
  const { settings: st, update } = show;
  const voices = useVoices();
  const custom = !SECOND_CHOICES.includes(st.seconds);
  return (
    <section id="show-settings" className="show-panel" aria-label="Slideshow settings">
      <header><strong>Automatic slideshow</strong><button className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Close slideshow settings"><LuX /></button></header>
      <div className="show-panel__grid">
        <fieldset>
          <legend><LuTimer aria-hidden="true" /> Timing</legend>
          <label className="field">Time on each slide
            <select value={custom ? 'custom' : String(st.seconds)} data-seconds
              onChange={(e) => update({ seconds: e.target.value === 'custom' ? 25 : Number(e.target.value) })}>
              {SECOND_CHOICES.map((n) => <option key={n} value={n}>{fmtLong(n)}</option>)}
              <option value="custom">Custom…</option>
            </select>
          </label>
          {custom && <label className="field">Seconds per slide
            <input type="number" min={3} max={600} value={st.seconds} data-seconds-custom
              onChange={(e) => update({ seconds: Math.min(600, Math.max(3, Number(e.target.value) || 3)) })} /></label>}
          <p className="small muted">{slides} slides × {fmtLong(st.seconds)} ≈ <b>{fmtLong(slides * st.seconds)}</b> in total.</p>
          <label className="check"><input type="checkbox" checked={st.loop} onChange={(e) => update({ loop: e.target.checked })} /> Start again after the last slide</label>
        </fieldset>
        <fieldset disabled={!speechSupported()}>
          <legend><LuVolume2 aria-hidden="true" /> Narration</legend>
          <label className="check"><input type="checkbox" checked={st.narrate} onChange={(e) => update({ narrate: e.target.checked })} /> Read each slide’s speaker notes aloud</label>
          <label className="check"><input type="checkbox" checked={st.waitForVoice} onChange={(e) => update({ waitForVoice: e.target.checked })} /> Stay on a slide until its narration ends</label>
          <label className="field">Voice
            <select value={st.voice} onChange={(e) => update({ voice: e.target.value })}>
              <option value="">Browser default</option>
              {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
            </select>
          </label>
          <label className="field">Speed <span className="muted small">{st.rate.toFixed(1)}×</span>
            <input type="range" min={0.7} max={1.4} step={0.1} value={st.rate} onChange={(e) => update({ rate: Number(e.target.value) })} />
          </label>
          {!speechSupported() && <p className="small muted">This browser has no built-in voices.</p>}
        </fieldset>
        <fieldset>
          <legend><LuMusic aria-hidden="true" /> Background music</legend>
          {([['off', 'None'], ['ambient', 'Soft built-in music'], ['file', 'My own audio file']] as [MusicSource, string][]).map(([v, l]) => (
            <label key={v} className="check"><input type="radio" name="show-music" checked={st.music === v} onChange={() => update({ music: v })} /> {l}</label>
          ))}
          {st.music === 'file' && (
            <label className="field">Audio file (MP3, WAV, M4A, OGG)
              <input type="file" accept="audio/*" onChange={(e) => show.chooseFile(e.target.files?.[0] ?? null)} />
              {show.musicFile && <span className="small muted">Playing: {show.musicFile.name}</span>}
            </label>
          )}
          <label className="field">Music volume <span className="muted small">{Math.round(st.volume * 100)}%</span>
            <input type="range" min={0} max={1} step={0.05} value={st.volume} onChange={(e) => update({ volume: Number(e.target.value) })} />
          </label>
          <p className="small muted">Your file stays on this device; it is not uploaded.</p>
        </fieldset>
      </div>
      <p className="small muted show-panel__keys">Keys: <kbd>P</kbd> play or pause · <kbd>M</kbd> narration on or off · <kbd>→</kbd>/<kbd>←</kbd> move by hand at any time (the slide timer restarts).</p>
    </section>
  );
};

export const CloseIcon = LuX;
