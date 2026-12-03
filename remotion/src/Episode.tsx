import React, { useEffect, useMemo, useState } from 'react';
import { FREDOKA_BOLD } from './font';
import { AbsoluteFill, Audio, Img, Sequence, spring, useCurrentFrame, useVideoConfig, delayRender, continueRender } from 'remotion';
import { createTikTokStyleCaptions, Caption } from '@remotion/captions';

export type EpisodeProps = { base: string; timeline: any; v?: string };

// caption font: big white rounded bold (Fredoka 700), thick black outline
const fontCss = `@font-face { font-family: 'Fredoka'; font-weight: 700; src: url(${FREDOKA_BOLD}) format('woff2'); }`;
const useCaptionFont = () => {
  const [handle] = useState(() => delayRender('caption font'));
  useEffect(() => { let done = false; const go = () => { if (!done) { done = true; continueRender(handle); } };
    document.fonts.load("700 100px 'Fredoka'").then(go, go); const t = setTimeout(go, 8000); return () => clearTimeout(t); }, [handle]);
};

export const MASTER = 0.89;        // -1 dB safety trim on every audio layer so the encoded true peak stays below 0 dBFS
export const CAPTION = { top: '68%', fontSize: 136, stroke: 28, maxHoldMs: 250 };

const Word: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 320, mass: 0.45 }, durationInFrames: 8 });
  const size = text.length > 9 ? CAPTION.fontSize * 9.5 / text.length : CAPTION.fontSize;
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: CAPTION.top, left: 0, width: '100%', textAlign: 'center', transform: `translateY(-50%) scale(${0.55 + 0.45 * pop})`,
        fontFamily: 'Fredoka', fontWeight: 700, fontSize: size, lineHeight: 1, color: '#fff', letterSpacing: 1,
        WebkitTextStroke: `${CAPTION.stroke}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>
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

// Optional on-screen clock (timeline.hud = [{ t, text }], from beat.clock in shots.js; dec05b): the town's time + whether gravity is on (off from 12:00 to 12:04)
export const HUD = { top: '6.2%', fontSize: 104 };
const Hud: React.FC<{ text: string; since: number }> = ({ text, since }) => {
  const { fps } = useVideoConfig(), pop = spring({ frame: since, fps, config: { damping: 9, stiffness: 260, mass: 0.5 }, durationInFrames: 12 });
  const off = text >= '12:00' && text < '12:05', col = off ? '#6FEBFF' : '#FFB648';
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: HUD.top, left: 0, width: '100%', display: 'flex', justifyContent: 'center', transform: `scale(${0.8 + 0.2 * pop})` }}>
        <div style={{ background: 'rgba(12,16,34,0.86)', border: `7px solid ${col}`, borderRadius: 34, padding: '8px 40px 14px', textAlign: 'center', fontFamily: 'Fredoka', fontWeight: 700, boxShadow: '0 9px 0 rgba(0,0,0,0.35)' }}>
          <div style={{ fontSize: HUD.fontSize, lineHeight: 1.05, color: '#fff', letterSpacing: 4 }}>{text}</div>
          <div style={{ fontSize: 40, lineHeight: 1, color: col, letterSpacing: 3 }}>{off ? 'GRAVITY OFF' : 'GRAVITY ON'}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Episode: React.FC<EpisodeProps> = ({ base, timeline, v = '' }) => {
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
      <Img src={`${base}/frames/f_${String(frame).padStart(5, '0')}.png`} style={{ width: 1080, height: 1920 }} />
      <Audio src={`${base}/audio/bed.wav?v=${v}`} volume={MASTER} />
      {timeline.voices.map((c: any) => (
        <Sequence key={c.line} from={Math.round(c.start * fps)} durationInFrames={Math.ceil(c.dur * fps) + 3} layout="none">
          <Audio src={`${base}/${c.file}?v=${v}`} volume={MASTER} />
        </Sequence>
      ))}
      {timeline.hook?.text ? <Sequence from={0} durationInFrames={Math.round((timeline.hook.seconds ?? 2.5) * fps)}><Hook text={timeline.hook.text} frames={Math.round((timeline.hook.seconds ?? 2.5) * fps)} /></Sequence> : null}
      {(() => { const h = [...(timeline.hud ?? [])].reverse().find((e: any) => Math.round(e.t * fps) <= frame); return h?.text ? <Hud text={h.text} since={frame - Math.round(h.t * fps)} /> : null; })()}
      {pages.map((p, i) => {
        const from = Math.round(p.startMs / 1000 * fps), next = pages[i + 1]?.startMs ?? Infinity;
        const spokenEnd = timeline.captions[i]?.endMs ?? p.startMs + p.durationMs;      // a word leaves shortly after it was spoken (no captions over silent beats)
        const endMs = Math.min(next, Math.max(spokenEnd, p.startMs + 160) + CAPTION.maxHoldMs);
        const dur = Math.max(2, Math.round(endMs / 1000 * fps) - from);
        return <Sequence key={i} from={from} durationInFrames={dur}><Word text={p.text.trim()} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
