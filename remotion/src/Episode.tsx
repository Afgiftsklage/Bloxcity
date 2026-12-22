import React, { useEffect, useMemo, useState } from 'react';
import { FREDOKA_BOLD } from './font';
import { AbsoluteFill, Audio, Img, Sequence, spring, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
import { createTikTokStyleCaptions, Caption } from '@remotion/captions';

export type EpisodeProps = { base: string; timeline: any; v?: string; wide?: boolean };

// caption font: big white rounded bold (Fredoka 700), thick black outline
const fontCss = `@font-face { font-family: 'Fredoka'; font-weight: 700; src: url(${FREDOKA_BOLD}) format('woff2'); }`;
const useCaptionFont = () => {
  const [handle] = useState(() => delayRender('caption font'));
  useEffect(() => { let done = false; const go = () => { if (!done) { done = true; continueRender(handle); } };
    document.fonts.load("700 100px 'Fredoka'").then(go, go); const t = setTimeout(go, 8000); return () => clearTimeout(t); }, [handle]);
};

export const MASTER = 0.89;        // -1 dB safety trim on every audio layer so the encoded true peak stays below 0 dBFS
export const CAPTION = { top: '68%', fontSize: 136, stroke: 28, maxHoldMs: 250 };
export const CAPTION_WIDE = { top: '86%', fontSize: 92, stroke: 19 };   // 16:9 version: a lower third, below the faces

const Word: React.FC<{ text: string; wide?: boolean }> = ({ text, wide }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), C = wide ? { ...CAPTION, ...CAPTION_WIDE } : CAPTION;
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 320, mass: 0.45 }, durationInFrames: 8 });
  const size = text.length > 14 && wide ? C.fontSize * 14 / text.length : !wide && text.length > 9 ? C.fontSize * 9.5 / text.length : C.fontSize;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: C.top, left: 0, width: '100%', textAlign: 'center', transform: `translateY(-50%) scale(${0.55 + 0.45 * pop})`,
        fontFamily: 'Fredoka', fontWeight: 700, fontSize: size, lineHeight: 1, color: '#fff', letterSpacing: 1,
        WebkitTextStroke: `${C.stroke}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${wide ? 7 : 10}px 0 rgba(0,0,0,0.45)` }}>
        {text}
      </div>
    </AbsoluteFill>
  );
};

// Optional premise card (script.json "hook": { text, seconds }): the title situation on screen from frame 0, so a muted viewer gets it at once (EP07+)
export const HOOK = { top: '8.5%', fontSize: 62, outFrames: 6 };
const Hook: React.FC<{ text: string; frames: number }> = ({ text, frames }) => {
  const frame = useCurrentFrame(), k = Math.min(1, Math.max(0, (frames - frame) / HOOK.outFrames));
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: HOOK.top, left: '7%', width: '86%', display: 'flex', justifyContent: 'center', opacity: k, transform: `scale(${0.9 + 0.1 * k})` }}>
        <div style={{ background: '#fff', color: '#111', borderRadius: 30, padding: '22px 36px', fontFamily: "Fredoka, 'Noto Color Emoji', sans-serif", fontWeight: 700,
          fontSize: HOOK.fontSize, lineHeight: 1.16, textAlign: 'center', boxShadow: '0 10px 0 rgba(0,0,0,0.35)' }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

// Optional series tag (script.json "series": { "name": "Sister Stories", "no": 14 }), Mads 2026-12-07: a small corner pill like an episode number,
// up for the whole video and never moving (text moves less than the picture). Top-left, below the app's top bar, clear of faces' usual spot.
export const SERIES = { top: '10.5%', left: '5%', fontSize: 38 };
const SeriesTag: React.FC<{ name: string; no?: number }> = ({ name, no }) => (
  <AbsoluteFill>
    <div style={{ position: 'absolute', top: SERIES.top, left: SERIES.left, display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(16,20,34,0.72)', color: '#fff',
      borderRadius: 999, padding: '10px 24px 10px 12px', border: '3px solid rgba(255,255,255,0.85)', fontFamily: FONT, fontWeight: 700, fontSize: SERIES.fontSize, lineHeight: 1 }}>
      {no != null ? <span style={{ background: '#ffcf3f', color: '#111', borderRadius: 999, padding: '6px 14px' }}>#{no}</span> : null}
      <span>{name}</span>
    </div>
  </AbsoluteFill>
);

// Text cards (voice-free gags, Dec 2026): a beat's `cards` in shots.js -> timeline.cards = [{ text, style, start, end, x, y, size, rot, tail }]
//   pop    = the spoken-caption look (big white Fredoka, black outline) for a word or a short phrase; "\n" breaks the line
//   label  = small dark pill for a fact on screen ("FLOOR: -40°")
//   bubble = white speech bubble for someone we cannot hear; tail: 'left' | 'right' | 'down' | 'up' points at the speaker
export const CARD = { pop: { y: 68, size: 136, min: 70 }, label: { y: 30, size: 54 }, bubble: { y: 30, size: 60 }, outFrames: 4 };
const FONT = "Fredoka, 'Noto Color Emoji', sans-serif";
const Card: React.FC<{ card: any; frames: number }> = ({ card, frames }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), style = card.style as 'pop' | 'label' | 'bubble', d = CARD[style] ?? CARD.pop;
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 320, mass: 0.45 }, durationInFrames: 8 }), out = Math.min(1, Math.max(0, (frames - frame) / CARD.outFrames));
  const lines: string[] = String(card.text).split('\n'), longest = Math.max(...lines.map(l => [...l].length));
  const size = card.size ?? (style === 'pop' ? Math.max(CARD.pop.min, longest > 9 ? CARD.pop.size * 9.5 / longest : CARD.pop.size) : d.size);
  const box: React.CSSProperties = { position: 'absolute', left: `${card.x ?? 50}%`, top: `${card.y ?? d.y}%`, opacity: out,
    transform: `translate(-50%, -50%) rotate(${card.rot ?? 0}deg) scale(${0.55 + 0.45 * pop})`, fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1.08, textAlign: 'center', whiteSpace: 'pre' };
  const body = lines.map((l, i) => <div key={i}>{l}</div>);
  if ((card.style as string) === 'live') {          // dec14: the picture is someone's livestream: red LIVE pill, viewer count (can count up), @handle, chat lines, optional emoji flood
    const sec = frame / fps, ui: React.CSSProperties = { fontFamily: FONT, fontWeight: 700, color: '#fff', lineHeight: 1 };
    const cu = card.count ?? 0, n = typeof cu === 'number' ? cu : Math.round(cu.from + (cu.to - cu.from) * Math.min(1, Math.max(0, (sec - (cu.at ?? 0)) / (cu.dur ?? 1))) ** 2);
    const jump = typeof cu === 'number' ? 0 : Math.max(0, 1 - Math.abs(sec - (cu.at ?? 0) - (cu.dur ?? 1)) * 4);
    const chat = (card.chat ?? []).filter((m: any) => sec >= m.at).slice(-4);
    const flood = card.flood ? Array.from({ length: 26 }, (_, i) => ({ i, t0: card.flood.at + i * (card.flood.dur ?? 1.2) / 26 })).filter(e => sec >= e.t0 && sec < e.t0 + 1.6) : [];
    return <AbsoluteFill style={{ opacity: Math.min(1, frame / 2) }}>
      <div style={{ position: 'absolute', top: '16.5%', left: '5%', display: 'flex', gap: 14, alignItems: 'center' }}>
        <div style={{ ...ui, background: '#ff2a4a', borderRadius: 12, padding: '10px 20px', fontSize: 44, letterSpacing: 2, boxShadow: '0 4px 0 rgba(0,0,0,0.35)' }}>LIVE</div>
        <div style={{ ...ui, background: 'rgba(16,20,34,0.72)', borderRadius: 12, padding: '10px 20px', fontSize: 44, transform: `scale(${1 + 0.25 * jump})`, transformOrigin: 'left center' }}>👁 {n.toLocaleString('en-US')}</div>
      </div>
      {card.handle ? <div style={{ ...ui, position: 'absolute', top: '16.9%', right: '5%', fontSize: 38, textShadow: '0 3px 8px rgba(0,0,0,0.7)' }}>{card.handle}</div> : null}
      <div style={{ position: 'absolute', left: '5%', top: '44%', width: '62%', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {chat.map((m: any) => <div key={m.at + m.text} style={{ ...ui, fontSize: 36, background: 'rgba(16,20,34,0.55)', borderRadius: 18, padding: '10px 18px', alignSelf: 'flex-start',
          opacity: Math.min(1, (sec - m.at) * 6), transform: `translateY(${Math.max(0, 1 - (sec - m.at) * 6) * 30}px)` }}><span style={{ color: m.color ?? '#ffcf3f' }}>{m.user ?? 'viewer'}</span> {m.text}</div>)}
      </div>
      {flood.map(e => { const k = (sec - e.t0) / 1.6, x = 4 + ((e.i * 37) % 88), s = 60 + (e.i * 13) % 40;
        return <div key={e.i} style={{ position: 'absolute', left: `${x}%`, top: `${62 - k * 46}%`, fontSize: s, fontFamily: FONT, opacity: Math.min(1, (1 - k) * 3), transform: `translateX(${Math.sin(k * 6 + e.i) * 30}px)` }}>{card.flood.emoji ?? '😂'}</div>; })}
    </AbsoluteFill>;
  }
  if ((card.style as string) === 'rec') {           // dec12: the picture is a phone recording playing back: corner brackets, blinking red REC dot, running timer, play bar
    const sec = (card.t0 ?? 0) + frame / fps, mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(Math.floor(sec % 60)).padStart(2, '0');
    const on = Math.floor(frame / (fps * 0.5)) % 2 === 0, br = (pos: React.CSSProperties): React.CSSProperties => ({ position: 'absolute', width: 120, height: 120, borderColor: 'rgba(255,255,255,0.92)', borderStyle: 'solid', borderWidth: 0, ...pos });
    const txt: React.CSSProperties = { position: 'absolute', top: 340, fontFamily: FONT, fontWeight: 700, fontSize: 58, color: '#fff', textShadow: '0 4px 10px rgba(0,0,0,0.6)', letterSpacing: 2 };
    return <AbsoluteFill style={{ opacity: Math.min(1, frame / 2) }}>
      <div style={br({ left: 60, top: 300, borderLeftWidth: 10, borderTopWidth: 10, borderTopLeftRadius: 28 })} /><div style={br({ right: 60, top: 300, borderRightWidth: 10, borderTopWidth: 10, borderTopRightRadius: 28 })} />
      <div style={br({ left: 60, bottom: 220, borderLeftWidth: 10, borderBottomWidth: 10, borderBottomLeftRadius: 28 })} /><div style={br({ right: 60, bottom: 220, borderRightWidth: 10, borderBottomWidth: 10, borderBottomRightRadius: 28 })} />
      <div style={{ ...txt, left: 110, display: 'flex', alignItems: 'center', gap: 18 }}><div style={{ width: 40, height: 40, borderRadius: 99, background: '#ff2a2a', opacity: on ? 1 : 0.25, boxShadow: '0 0 18px #ff2a2a' }} />{card.text || 'REC'}</div>
      <div style={{ ...txt, right: 110 }}>{mm}:{ss}</div>
    </AbsoluteFill>;
  }
  if (style === 'label') return <AbsoluteFill><div style={{ ...box, background: 'rgba(16,20,34,0.86)', color: '#fff', borderRadius: 999, padding: '16px 38px', border: '5px solid #fff', boxShadow: '0 8px 0 rgba(0,0,0,0.35)' }}>{body}</div></AbsoluteFill>;
  if (style === 'bubble') {
    const t = card.tail ?? 'left', tail: React.CSSProperties = { position: 'absolute', width: 44, height: 44, background: '#fff', borderRight: '6px solid #111', borderBottom: '6px solid #111',
      ...(t === 'down' ? { left: '50%', bottom: -27, transform: 'translateX(-50%) rotate(45deg)' } : t === 'up' ? { left: '50%', top: -27, transform: 'translateX(-50%) rotate(225deg)' }
        : t === 'left' ? { left: -27, top: '50%', transform: 'translateY(-50%) rotate(135deg)' } : { right: -27, top: '50%', transform: 'translateY(-50%) rotate(-45deg)' }) };
    return <AbsoluteFill><div style={{ ...box, background: '#fff', color: '#111', borderRadius: 38, padding: '22px 40px', border: '6px solid #111', boxShadow: '0 10px 0 rgba(0,0,0,0.35)' }}><div style={tail} /><div style={{ position: 'relative' }}>{body}</div></div></AbsoluteFill>;
  }
  return <AbsoluteFill><div style={{ ...box, width: '100%', color: card.color ?? '#fff', letterSpacing: 1, lineHeight: 1, WebkitTextStroke: `${Math.round(CAPTION.stroke * Math.max(0.6, size / CAPTION.fontSize))}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>{body}</div></AbsoluteFill>;
};

export const Episode: React.FC<EpisodeProps> = ({ base, timeline, v = '', wide = false }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  useCaptionFont();
  // word-by-word captions: one word per page
  const pages = useMemo(() => {
    const captions: Caption[] = timeline.captions.map((c: any) => ({ text: ' ' + c.text, startMs: c.startMs, endMs: c.endMs, timestampMs: (c.startMs + c.endMs) / 2, confidence: 1 }));
    return createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 0 }).pages;
  }, [timeline]);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <style>{fontCss}</style>
      <Img src={`${base}/frames${wide ? '_wide' : ''}/f_${String(frame).padStart(5, '0')}.png`} style={wide ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }} />
      {timeline.master ? <Audio src={`${base}/${timeline.master}?v=${v}`} /> : <>{/* the finished master from synth-audio; without one, the old separate layers */}
      <Audio src={`${base}/audio/bed.wav?v=${v}`} volume={MASTER} />
      {timeline.voices.map((c: any) => (
        <Sequence key={c.line} from={Math.round(c.start * fps)} durationInFrames={Math.ceil(c.dur * fps) + 3} layout="none">
          <Audio src={`${base}/${c.file}?v=${v}`} volume={MASTER} />
        </Sequence>
      ))}
      </>}
      {timeline.hook?.text ? <Sequence from={0} durationInFrames={Math.round((timeline.hook.seconds ?? 2.5) * fps)}><Hook text={timeline.hook.text} frames={Math.round((timeline.hook.seconds ?? 2.5) * fps) >= timeline.frames ? 1e9 : Math.round((timeline.hook.seconds ?? 2.5) * fps)} /></Sequence> : null}
      {timeline.series?.name && !wide ? <SeriesTag name={timeline.series.name} no={timeline.series.no} /> : null}
      {(timeline.cards ?? []).filter((c: any) => !(wide && (c.wide === false || /\bep\s*\d+\s+tomorrow/i.test(String(c.text))))).map((c: any, i: number) => { const from = Math.round(c.start * fps), dur = Math.max(2, Math.round(c.end * fps) - from);
        return <Sequence key={'card' + i} from={from} durationInFrames={dur}><Card card={c} frames={dur} /></Sequence>; })}
      {pages.map((p, i) => {
        const from = Math.round(p.startMs / 1000 * fps), next = pages[i + 1]?.startMs ?? Infinity;
        const spokenEnd = timeline.captions[i]?.endMs ?? p.startMs + p.durationMs;      // a word leaves shortly after it was spoken (no captions over silent beats)
        const endMs = Math.min(next, Math.max(spokenEnd, p.startMs + 160) + CAPTION.maxHoldMs);
        const dur = Math.max(2, Math.round(endMs / 1000 * fps) - from);
        return <Sequence key={i} from={from} durationInFrames={dur}><Word text={p.text.trim()} wide={wide} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
