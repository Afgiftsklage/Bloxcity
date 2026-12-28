# Turns research/2026-12-28-longform/script.md (SEE/SAY chapters) into episodes/sick<N>/script.json, one per chapter,
# for silent drafts with `npm run quick -- sick<N> --estimate`. Wordless SEE beats become stage.lines.<id>.after pauses.
import re, json, os
src = open('research/2026-12-28-longform/script.md').read()
body = re.search(r'## 2\. Script\n(.*?)\n## 3', src, re.S).group(1)
chapters = re.split(r'\n### ', '\n' + body)[1:]
CAST = json.load(open('episodes/quiet/script.json'))['characters']
TAGS = {'bean': '[outraged]', 'dottie': '[smug]', 'mom': '[calm]'}
for n, ch in enumerate(chapters, 1):
    head = ch.split('\n')[0]; name = re.search(r'"([^"]+)"', head).group(1); target = int(re.search(r'target (\d+) s', head).group(1))
    lines, pend, gaps = [], [], {}   # gaps[i] = SEE beats that come after line i (i = -1: before the first line)
    for raw in ch.split('\n')[1:]:
        s = raw.strip(); m = re.match(r'^(?:\d+\.\s*)?(SEE|SAY):\s*(.*)$', s)
        if not m: continue
        kind, text = m.groups()
        if kind == 'SEE':
            pend.append(text); gaps[len(lines) - 1] = gaps.get(len(lines) - 1, 0) + 1; continue
        sp, said = text.split(':', 1); sp = sp.strip().split(' ')[0].lower(); said = said.strip()
        cap = re.sub(r'^\([^)]*\)\s*', '', said)
        tts = cap.lower().replace('...', '…'); tts = f"{TAGS.get(sp, '')} {tts}".strip()
        line = {'id': f'L{len(lines)+1:02d}', 'speaker': sp, 'tts': tts, 'caption': cap}
        if pend: line['note'] = ' '.join(pend); pend = []
        if '[REHOOK' in line.get('note', ''): line['caption'] = line['caption']; line['rehook'] = '[REHOOK]'
        lines.append(line)
    if pend: lines[-1]['note_after'] = ' '.join(pend)
    words_all = sum(len(re.findall(r"[A-Za-z0-9']+", l['caption'])) for l in lines)
    speech = words_all / 2.1 + 0.3 * len(lines)
    beats = sum(v for k, v in gaps.items() if k >= 0)
    per = max(1.0, (target - speech) / beats) if beats else 0
    stage = {lines[k]['id']: {'after': round(v * per, 1)} for k, v in gaps.items() if k >= 0}
    if ep_n_fix := {5: {'L04': 4.0}}.get(n): stage.update({k: {'after': v} for k, v in ep_n_fix.items()})  # hand trims after the first staged draft
    ep = f'sick{n}'; os.makedirs(f'episodes/{ep}', exist_ok=True)
    words = sum(len(re.findall(r"[A-Za-z0-9']+", l['caption'])) for l in lines)
    script = {
        'id': ep, 'title': f'When your sister FAKES being sick 🤒 (part {n}: {name})', 'fps': 30, 'tts_model': 'eleven_v4',
        'series': {'name': 'Sister Stories long-form', 'part': n, 'episode': 'sick'}, 'ending': 'follow-text',
        'story': {'format': 'sister-long', 'engine': 'her-own-rule', 'game': 'the one where Dottie keeps making up new sick rules and Bean takes her exactly at her word',
                  'question': 'Can Bean prove Dottie is faking?', 'viewer_knows': 'Dottie is faking: we see her dance, eat and dunk the thermometer',
                  'evidence': 'the big thermometer: PING to the top when dunked, a brown cocoa drip on its tip', 'opening': 'A', 'trap': "her own words ('can't eat a THING', 'healthy people do EVERYTHING')",
                  'ending': 'F1 (Mom joins in: she fakes cocoa fever herself)', 'hero_acts': True, 'recognition': 2, 'level': 2},
        'est_seconds': target, 'characters': CAST, 'words': words,
        'source': 'research/2026-12-28-longform/script.md (writer B, blind panel 1st of 3, script-doctored 27 Dec 2026)',
        'status': 'silent draft only (estimated line lengths, no voices); NOT seen or OKed by Mads, NOT booked',
        'stage': {'lines': stage}, 'lines': lines}
    json.dump(script, open(f'episodes/{ep}/script.json', 'w'), indent=1, ensure_ascii=False)
    print(ep, name, len(lines), 'lines', words, 'words', 'target', target, 's', 'wordless', {k: v['after'] for k, v in stage.items()})
