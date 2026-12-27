// Time references for one-scene episodes (character tracks + camera takes). Pure (no three.js), so tools/retime.mjs can use it too.
//   3.2              absolute seconds from the start of the video
//   'b:crash'        start of beat `crash`        'b:crash+0.4'  0.4 s after it      'b:crash-0.2'  0.2 s before it
//   'e:crash'        end of beat `crash`           'e:crash-0.3'
//   's:crash'        end of the SPOKEN line in beat `crash` (start + voice offset + voice length; the beat's silent pad after it is not counted)   's:crash+0.2'
//   'w:crash:mirror' the word "mirror" in beat crash's line ('w:crash:mirror#2+0.1' = 2nd "mirror", 0.1 s later)
export function makeWhen(tl) {
  const beats = Object.fromEntries(tl.beats.map(b => [b.id, b]));
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const when = function when(x) {
    if (x == null) return null;
    if (typeof x === 'number') return x;
    const m = String(x).match(/^([bews]):([^:+\-#]+)(?::([^+\-#]+))?(?:#(\d+))?([+-][\d.]+)?$/);
    if (!m) throw new Error(`when: can't read time "${x}" (use seconds, 'b:beat+0.2', 'e:beat', 's:beat', 'w:beat:word')`);
    const [, kind, id, word, nth, off] = m, b = beats[id];
    if (!b) throw new Error(`when: no beat "${id}" in the timeline ("${x}")`);
    let t = kind === 'e' ? b.end : kind === 's' ? b.start + (b.vo ?? 0) + (b.vdur ?? b.end - b.start) : b.start;
    if (kind === 'w') {
      const ws = (b.words || []).filter(w => norm(w.text) === norm(word || ''));
      const w = ws[(+nth || 1) - 1];
      if (!w) throw new Error(`when: no word "${word}" in beat "${id}" ("${x}")`);
      t = b.start + w.start;
    }
    return t + (off ? +off : 0);
  };
  when.beats = tl.beats;                             // the camera grammar (grammar.js) puts its automatic cut-ins on word starts
  return when;
}
