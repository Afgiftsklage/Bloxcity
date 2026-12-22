// (plan.mjs hands a card's own from / to over as v0 / v1; from / dur are its frames.)
// The overlay kit: series badge, counter, timer, ticket, label and end line. One family: ink panel, white rim, gold accent, hard toy shadow.
// Places and sizes are decided in plan.mjs (which also keeps them out of the platforms' buttons); this file only draws.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { KIT, HUD, endParts, endSizes, counterText, cardLines } from './plan.mjs';
import { popAt } from './captions.mjs';

const FONT = "Fredoka, 'Noto Color Emoji', sans-serif", INK = '#151a2e', GOLD = '#ffcf3f', RED = '#ff5b45', WHITE = '#fff', SHADOW = '0 9px 0 rgba(0,0,0,0.45)';
const text = (size: number, color = WHITE): React.CSSProperties => ({ fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1, color, whiteSpace: 'pre' });
const panel: React.CSSProperties = { background: INK, border: `5px solid ${WHITE}`, boxShadow: SHADOW };
const clamp = (x: number) => Math.min(1, Math.max(0, x)), bump = (f: number) => f < 0 ? 0 : [1, 0.75, 0.42, 0.2, 0.08][f] ?? 0;      // 1 on the hit, gone after 5 frames

export const Badge: React.FC<{ name: string; no?: number }> = ({ name, no }) => (
  <AbsoluteFill>
    <div style={{ position: 'absolute', top: '10.5%', left: '5%', display: 'flex', alignItems: 'center', ...panel, borderWidth: 4, borderRadius: 22, overflow: 'hidden', boxShadow: '0 6px 0 rgba(0,0,0,0.4)' }}>
      {no != null ? <span style={{ ...text(40, INK), background: GOLD, padding: '14px 16px 15px 18px' }}>#{no}</span> : null}
      <span style={{ ...text(40), padding: '14px 20px 15px 16px' }}>{name}</span>
    </div>
  </AbsoluteFill>
);

const Counter: React.FC<{ c: any }> = ({ c }) => {                 // { style: 'counter', icon: '⭐', text: 'STARS', from: 2, to: 1, changeAt: 0.6, count: 0 }
  const f = useCurrentFrame(), { fps } = useVideoConfig(), s = c.size ?? KIT.counter.size, a = c.v0 ?? 0, b = c.v1 ?? a, t0 = Math.round((c.changeAt ?? 0.5) * fps), n = Math.max(1, Math.round((c.count ?? 0) * fps));
  const k = f < t0 ? 0 : clamp((f - t0 + 1) / n), v = Math.round(a + (b - a) * (1 - (1 - k) ** 2)), done = f - (t0 + n - 1), hit = a === b ? 0 : Math.max(bump(done), k > 0 && k < 1 ? 0.3 : 0), tint = b < a ? RED : '#7bef7a', d = b - a;
  return <div style={{ ...panel, borderRadius: 30, padding: '12px 27px 14px', display: 'flex', flexDirection: 'column', gap: s * 0.06, transform: `scale(${1 + 0.16 * hit})`, transformOrigin: 'left center', position: 'relative' }}>
    {c.text ? <div style={text(s * 0.42, GOLD)}>{c.text}</div> : null}
    <div style={{ display: 'flex', alignItems: 'center', gap: s * 0.2 }}>{c.icon ? <span style={text(s)}>{c.icon}</span> : null}<span style={{ ...text(s, a !== b && done >= -n && done < 14 ? tint : WHITE), fontVariantNumeric: 'tabular-nums' }}>{counterText(v)}</span></div>
    {a !== b && Math.abs(d) < 100 && done >= 0 && done < 24 ? <div style={{ ...text(s * 0.8, tint), position: 'absolute', left: '100%', top: '30%', marginLeft: 22, WebkitTextStroke: '14px #000', paintOrder: 'stroke fill', transform: `translateY(${-done * 2.6}px)`, opacity: clamp((24 - done) / 8) }}>{d > 0 ? '+' : '−'}{Math.abs(d)}</div> : null}
  </div>;
};

const Timer: React.FC<{ c: any; frames: number }> = ({ c, frames }) => {      // { style: 'timer', from: 10, to: 0, text: 'MOM IS BACK IN' }: seconds; runs over the card's length, red and shaking in the last 3
  const f = useCurrentFrame(), s = c.size ?? KIT.timer.size, a = c.v0 ?? 10, b = c.v1 ?? 0, v = a + (b - a) * clamp(f / Math.max(1, frames - 1)), down = b < a, sec = down ? Math.ceil(v - 1e-6) : Math.floor(v + 1e-6), hot = down && v <= 3;
  const frac = clamp(down ? (v - b) / (a - b) : (v - a) / (b - a)), beat = hot ? 1 - (v % 1 === 0 ? 0 : 1 - v % 1) : 0, r = s * 0.31, L = 2 * Math.PI * r;
  return <div style={{ ...panel, borderColor: hot ? RED : WHITE, borderRadius: 30, padding: '12px 27px 14px', display: 'flex', flexDirection: 'column', gap: s * 0.06, transform: `scale(${1 + 0.07 * beat ** 3}) rotate(${hot ? Math.sin(f * 2.3) * 1.2 : 0}deg)`, transformOrigin: 'left center' }}>
    {c.text ? <div style={text(s * 0.42, GOLD)}>{c.text}</div> : null}
    <div style={{ display: 'flex', alignItems: 'center', gap: s * 0.18 }}>
      <svg width={s * 0.78} height={s * 0.78} viewBox={`${-s * 0.39} ${-s * 0.39} ${s * 0.78} ${s * 0.78}`}><circle r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={s * 0.15} /><circle r={r} fill="none" stroke={hot ? RED : GOLD} strokeWidth={s * 0.15} strokeDasharray={`${L * frac} ${L}`} transform="rotate(-90)" /></svg>
      <span style={{ ...text(s, hot ? RED : WHITE), fontVariantNumeric: 'tabular-nums' }}>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
    </div>
  </div>;
};

const Ticket: React.FC<{ c: any }> = ({ c }) => {                  // { style: 'ticket', text: '1 WISH', sub: 'from Mom' }: a gold paper ticket with punched sides
  const s = c.size ?? KIT.ticket.size, notch = 'radial-gradient(circle at 0 50%, transparent 22px, #000 23px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 22px, #000 23px) right / 51% 100% no-repeat';
  return <div style={{ filter: `drop-shadow(0 0 0 ${INK}) drop-shadow(5px 0 0 ${INK}) drop-shadow(-5px 0 0 ${INK}) drop-shadow(0 5px 0 ${INK}) drop-shadow(0 -5px 0 ${INK}) drop-shadow(0 9px 0 rgba(0,0,0,0.4))` }}>
    <div style={{ background: GOLD, padding: '26px 70px 28px', borderRadius: 14, WebkitMask: notch, mask: notch, textAlign: 'center', position: 'relative' }}>
      <div style={{ position: 'absolute', inset: '12px 38px', border: `4px dashed ${INK}55`, borderRadius: 8 }} />
      {cardLines(c).map((l: string, i: number) => <div key={i} style={{ ...text(s, INK), lineHeight: 1.08 }}>{l}</div>)}{c.sub ? <div style={{ ...text(s * 0.5, '#8a4b00'), marginTop: s * 0.08 }}>{c.sub}</div> : null}
    </div>
  </div>;
};

const Label: React.FC<{ c: any }> = ({ c }) => <div style={{ ...panel, borderRadius: 34, padding: '16px 38px 18px', textAlign: 'center' }}>{cardLines(c).map((l: string, i: number) => <div key={i} style={{ ...text(c.size ?? KIT.label.size, c.color ?? WHITE), lineHeight: 1.08 }}>{l}</div>)}</div>;

// The end line: "Follow for more!" builds up on the voice (Follow / for / more!), gets one press like a finger on a button, and stands until the last frame.
const End: React.FC<{ c: any }> = ({ c }) => {
  const f = useCurrentFrame(), [head, rest] = endParts(c.text), [sa, sb] = endSizes(c.text, c.size), words = rest.split(' ').filter(Boolean), step = (i: number) => c.steps?.[i] ?? i * 4, ready = step(words.length) + 9, p = f - ready;
  const press = p < 0 || p > 9 ? 1 : [0.95, 0.89, 0.88, 0.95, 1.07, 1.09, 1.05, 1.02, 1.01, 1][p], ring = clamp((p - 3) / 9), breathe = p > 9 ? 1 + 0.018 * Math.sin((p - 9) * 0.21) : 1;
  const R = 13, rays = p >= 3 && p < 14 ? Array.from({ length: R }, (_, i) => i) : [];
  return <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
    <div style={{ position: 'relative', transform: `scale(${popAt('key', f) * press * breathe})` }}>
      <svg style={{ position: 'absolute', left: '50%', top: '50%', overflow: 'visible' }} width={1} height={1}>{rays.map(i => { const a = (i + 0.5) / R * Math.PI * 2, r0 = 1 + 0.22 * ring, r1 = r0 + 0.3 * (1 - ring), rx = sa * 2.35, ry = sa * 0.95;
        return <line key={i} x1={Math.cos(a) * rx * r0} y1={Math.sin(a) * ry * r0} x2={Math.cos(a) * rx * r1} y2={Math.sin(a) * ry * r1} stroke={WHITE} strokeWidth={13 * (1 - ring * 0.6)} strokeLinecap="round" opacity={1 - ring ** 3} />; })}</svg>
      <div style={{ position: 'relative', background: GOLD, border: `8px solid ${INK}`, borderRadius: 999, padding: `${sa * 0.13}px ${sa * 0.34}px ${sa * 0.16}px ${sa * 0.2}px`, display: 'flex', alignItems: 'center', gap: sa * 0.16, boxShadow: `0 ${p >= 0 && p < 4 ? 4 : 12}px 0 ${INK}, inset 0 ${sa * 0.07}px 0 #ffe894` }}>
        <svg width={sa * 0.66} height={sa * 0.66} viewBox="0 0 40 40"><circle cx={20} cy={20} r={20} fill={INK} />{p < 4 ? <path d="M20 10v20M10 20h20" stroke={GOLD} strokeWidth={6} strokeLinecap="round" /> : <path d="M11 21l6.5 6.5L29.5 14" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}</svg>
        <span style={text(sa, INK)}>{head}</span>
      </div>
    </div>
    <div style={{ ...text(sb), display: 'flex', gap: sb * 0.24, WebkitTextStroke: `${sb * 0.2}px #000`, paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,0.45)' }}>{words.map((w: string, i: number) => { const g = f - step(i + 1); return <span key={i} style={{ opacity: g < 0 ? 0 : 1, transform: `scale(${g < 0 ? 1 : popAt('word', g)})` }}>{w}</span>; })}</div>
  </div>;
};

export const KitCard: React.FC<{ card: any; frames: number; toEnd?: boolean }> = ({ card: c, frames, toEnd }) => {
  const f = useCurrentFrame(), hud = c.style === 'counter' || c.style === 'timer', K: any = (KIT as any)[c.style], out = toEnd ? 1 : clamp((frames - f) / 4);
  const place: React.CSSProperties = hud ? { left: `${c.x ?? HUD.x * 100}%`, top: `${c.y ?? HUD.top * 100}%`, transformOrigin: 'left center', transform: `translateY(${c.y != null ? -50 : 0}%) rotate(${c.rot ?? 0}deg) scale(${popAt('word', f) * (0.7 + 0.3 * out)})` }
    : { left: `${c.x ?? K.x}%`, top: `${c.y ?? K.y}%`, transform: `translate(-50%, -50%) rotate(${c.rot ?? (c.style === 'ticket' ? -3 : 0)}deg) scale(${c.style === 'end' ? 1 : popAt('word', f) * (0.7 + 0.3 * out)})` };
  return <AbsoluteFill><div style={{ position: 'absolute', opacity: out, ...place }}>{c.style === 'counter' ? <Counter c={c} /> : c.style === 'timer' ? <Timer c={c} frames={frames} /> : c.style === 'ticket' ? <Ticket c={c} /> : c.style === 'end' ? <End c={c} /> : <Label c={c} />}</div></AbsoluteFill>;
};
