import { useCallback, useEffect, useRef, useState } from 'react';

// Slideshow autoplay for the presentation player: a timed advance that can be paused, narration of each
// slide's speaker notes with the browser's built-in voices, and optional background music (a generated
// ambient pad or the presenter's own audio file). Nothing is downloaded and nothing leaves the browser.

export type MusicSource = 'off' | 'ambient' | 'file';
export interface ShowSettings {
  seconds: number;          // time on each slide
  narrate: boolean;         // read the speaker notes aloud
  waitForVoice: boolean;    // stay on a slide until its narration ends, even past the timer
  voice: string;            // SpeechSynthesisVoice.name ('' = browser default)
  rate: number;             // 0.7 – 1.4
  music: MusicSource;
  volume: number;           // 0 – 1, music only
  loop: boolean;            // restart from slide 1 after the last slide
}

export const DEFAULT_SHOW: ShowSettings = { seconds: 30, narrate: false, waitForVoice: true, voice: '', rate: 1, music: 'off', volume: 0.35, loop: false };
const KEY = 'g30.slideshow';
export const SECOND_CHOICES = [10, 15, 20, 30, 45, 60, 90, 120];

const load = (): ShowSettings => {
  try { return { ...DEFAULT_SHOW, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return DEFAULT_SHOW; }
};

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

export const useVoices = () => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!speechSupported()) return;
    const read = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en')));
    read();
    window.speechSynthesis.addEventListener?.('voiceschanged', read);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', read);
  }, []);
  return voices;
};

// ---- Background music: a soft four-chord pad made with the Web Audio API (no audio files needed) ----
class AmbientPad {
  private ctx: AudioContext;
  private master: GainNode;
  private timer = 0;
  private step = 0;
  private static CHORDS = [[220, 277.18, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [196, 246.94, 329.63]];
  constructor(volume: number) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = volume * 0.18;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    this.master.connect(filter).connect(this.ctx.destination);
    this.chord();
    this.timer = window.setInterval(() => this.chord(), 6000);
  }
  private chord() {
    const t = this.ctx.currentTime;
    for (const f of AmbientPad.CHORDS[this.step++ % 4]) {
      for (const detune of [-4, 4]) {
        const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f; o.detune.value = detune;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 2); g.gain.linearRampToValueAtTime(0, t + 7.5);
        o.connect(g).connect(this.master); o.start(t); o.stop(t + 7.6);
      }
    }
  }
  setVolume(v: number) { this.master.gain.setTargetAtTime(v * 0.18, this.ctx.currentTime, 0.2); }
  pause() { void this.ctx.suspend(); }
  resume() { void this.ctx.resume(); }
  stop() { window.clearInterval(this.timer); void this.ctx.close(); }
}

/**
 * Drives the slideshow. `go(n)` moves to slide n; `index` is the current slide (0-based).
 * Returns the controls and the fraction of the current slide's time that has passed (for the countdown bar).
 */
export const useSlideshow = ({ index, count, notes, go }: { index: number; count: number; notes: string[]; go: (n: number) => void }) => {
  const [settings, setSettings] = useState<ShowSettings>(load);
  const [playing, setPlaying] = useState(false);
  // Time spent on a slide, tagged with that slide so a new slide never inherits the old slide's time.
  const [clock, setClock] = useState({ slide: index, ms: 0 });
  const elapsed = clock.slide === index ? clock.ms : 0;
  const indexRef = useRef(index);
  indexRef.current = index;
  const setElapsed = (ms: number) => setClock({ slide: indexRef.current, ms });
  const [speaking, setSpeaking] = useState(false);
  const [musicFile, setMusicFile] = useState<{ name: string; url: string } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const padRef = useRef<AmbientPad | null>(null);
  const spokenFor = useRef(-1);

  const update = useCallback((p: Partial<ShowSettings>) => setSettings((s) => {
    const next = { ...s, ...p };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage may be unavailable */ }
    return next;
  }), []);

  const stopVoice = useCallback(() => { if (speechSupported()) window.speechSynthesis.cancel(); setSpeaking(false); }, []);

  const speak = useCallback((i: number) => {
    if (!speechSupported() || !notes[i]) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(notes[i]);
    const v = window.speechSynthesis.getVoices().find((x) => x.name === settings.voice);
    if (v) u.voice = v;
    u.rate = settings.rate;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    spokenFor.current = i;
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  }, [notes, settings.voice, settings.rate]);

  // New slide: restart the clock and, if narrating, read its notes.
  useEffect(() => {
    setElapsed(0);
    if (playing && settings.narrate) speak(index); else stopVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Start / pause.
  useEffect(() => {
    if (playing) {
      if (settings.narrate && spokenFor.current !== index) speak(index);
      else if (settings.narrate && speechSupported() && window.speechSynthesis.paused) window.speechSynthesis.resume();
    } else if (speechSupported() && window.speechSynthesis.speaking) {
      // Chrome cannot reliably resume a paused utterance, so pausing stops it and resuming reads the slide again.
      stopVoice(); spokenFor.current = -1;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  // Narration switched on or off while playing.
  useEffect(() => {
    if (!playing) return;
    if (settings.narrate) speak(index); else { stopVoice(); spokenFor.current = -1; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.narrate]);

  // The clock.
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setClock((c) => (c.slide === indexRef.current ? { slide: c.slide, ms: c.ms + 200 } : { slide: indexRef.current, ms: 200 })), 200);
    return () => window.clearInterval(t);
  }, [playing]);

  // Advance when the time is up (and the narration has finished, if asked to wait for it).
  useEffect(() => {
    if (!playing) return;
    const timeUp = elapsed >= settings.seconds * 1000;
    const voiceBusy = settings.narrate && settings.waitForVoice && speaking;
    if (!timeUp || voiceBusy) return;
    if (index < count - 1) go(index + 1);
    else if (settings.loop) go(0);
    else { setPlaying(false); setElapsed(0); }
  }, [elapsed, playing, speaking, settings, index, count, go]);

  // Background music follows play / pause.
  useEffect(() => {
    if (settings.music === 'ambient') {
      if (playing) {
        if (!padRef.current) { try { padRef.current = new AmbientPad(settings.volume); } catch { padRef.current = null; } }
        else padRef.current.resume();
      } else padRef.current?.pause();
    } else { padRef.current?.stop(); padRef.current = null; }
    const a = audioRef.current;
    if (a) {
      if (settings.music === 'file' && musicFile && playing) { a.volume = settings.volume; void a.play().catch(() => undefined); } else a.pause();
    }
  }, [playing, settings.music, musicFile, settings.volume]);
  useEffect(() => { padRef.current?.setVolume(settings.volume); if (audioRef.current) audioRef.current.volume = settings.volume; }, [settings.volume]);

  const chooseFile = useCallback((f: File | null) => {
    setMusicFile((old) => { if (old) URL.revokeObjectURL(old.url); return f ? { name: f.name, url: URL.createObjectURL(f) } : null; });
    if (f) update({ music: 'file' });
  }, [update]);

  // Clean up when the player closes.
  useEffect(() => () => { if (speechSupported()) window.speechSynthesis.cancel(); padRef.current?.stop(); }, []);

  const toggle = useCallback(() => {
    if (!playing && index === count - 1 && !settings.loop) go(0); // starting on the last slide restarts the deck
    setPlaying(!playing);
  }, [playing, index, count, settings.loop, go]);

  const remaining = Math.max(0, settings.seconds * 1000 - elapsed);
  return {
    settings, update, playing, setPlaying, toggle, speaking, remaining,
    progress: Math.min(1, elapsed / (settings.seconds * 1000)),
    waitingForVoice: playing && remaining === 0 && speaking,
    totalSeconds: settings.seconds * count,
    musicFile, chooseFile, audioRef,
  };
};
