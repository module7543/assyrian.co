#!/usr/bin/env python3
"""Work out when each sentence is spoken, so the page can mark it while the recording plays.

Run this again whenever the text or a recording changes:

    pip install pocketsphinx phonemizer espeakng-loader      (and have ffmpeg)
    python3 tools/timing.py whatisfaith            one page, by its address
    python3 tools/timing.py whyjesus whyjesus/fa   several
    python3 tools/timing.py                        every page in PAGES below
    python3 tools/timing.py whyjesus --check       change nothing; hide the known heading times and see how closely they are found

It writes timing.json beside each page and puts its version in the page. Until it is run, the page notices that the
text or the recording is not the one that was timed, and marks nothing rather than the wrong sentence.

A new article is added to PAGES. Its language and the name of its recording are read from the page. Every heading must already
carry the time it is read (data-t, about 0.2 seconds before the voice). If the recording begins with something that is not in the
text, such as the title, the article says where the text itself begins: <article data-from="1.5">.

The text is matched to the sound with an English sound model. Words it does not know, and all of the Farsi and Arabic,
are given approximate pronunciations; between headings whose times are already known, that is enough to place sentences.
"""
import array, bisect, difflib, hashlib, html, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['whyjesus', 'whyjesus/fa', 'whyjesus/ar', 'whatisfaith']
ESPEAK = {'en': 'en-us', 'fa': 'fa', 'ar': 'ar'}
WORD = re.compile(r"[\w\u200c\u064b-\u0652\u0670][\w\u200c\u064b-\u0652\u0670,.'’]*", re.U)
SHORT = 1.2   # a sentence quicker than this is marked together with the next one, so the page does not flicker

SOUNDS = [('t͡ʃ', 'CH'), ('tʃ', 'CH'), ('d͡ʒ', 'JH'), ('dʒ', 'JH'), ('aɪ', 'AY'), ('eɪ', 'EY'), ('oʊ', 'OW'), ('aʊ', 'AW'), ('ɔɪ', 'OY'),
          ('ʃ', 'SH'), ('ʒ', 'ZH'), ('θ', 'TH'), ('ð', 'DH'), ('ħ', 'HH'), ('ʕ', 'AH'), ('ɣ', 'G'), ('ʁ', 'G'), ('q', 'K'), ('χ', 'K'),
          ('x', 'HH'), ('ŋ', 'NG'), ('ɹ', 'R'), ('ɾ', 'R'), ('r', 'R'), ('ɚ', 'ER'), ('ɜ', 'ER'), ('l', 'L'), ('ɫ', 'L'), ('m', 'M'), ('n', 'N'),
          ('p', 'P'), ('b', 'B'), ('t', 'T'), ('d', 'D'), ('k', 'K'), ('c', 'K'), ('ɟ', 'G'), ('ɡ', 'G'), ('g', 'G'), ('f', 'F'), ('v', 'V'),
          ('s', 'S'), ('z', 'Z'), ('h', 'HH'), ('j', 'Y'), ('w', 'W'), ('ɒ', 'AA'), ('ɑ', 'AA'), ('a', 'AE'), ('æ', 'AE'), ('e', 'EH'),
          ('ɛ', 'EH'), ('i', 'IY'), ('ɪ', 'IH'), ('o', 'OW'), ('ɔ', 'AO'), ('u', 'UW'), ('ʊ', 'UH'), ('ə', 'AH'), ('ɐ', 'AH'), ('ʌ', 'AH'), ('y', 'IY')]


def blocks(page):
    """every paragraph, list item and heading in order, as the browser sees its text"""
    a = re.search(r'<article\b[^>]*>(.*?)</article>', page, re.S)[1]
    out = []
    for m in re.finditer(r'<(p|li|h[234])\b([^>]*)>(.*?)</\1>', a, re.S):
        t = re.search(r'data-t="([\d.]+)"', m[2])
        text = html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<button.*?</button>', '', m[3], flags=re.S)))
        out.append((float(t[1]) if t else None, text))
    return out


def sentences(text, heading):
    """where each sentence starts and ends in the text"""
    if heading:
        return [(len(text) - len(text.lstrip()), len(text.rstrip()))]
    out, start = [], 0
    for m in re.finditer(r'[.!?؟…]+[”’"»)\]]*(?=\s|$)', text):
        if re.search(r'\b(St|Mr|Dr|vs)\.$', text[:m.end()]):
            continue
        rest = text[m.end():].lstrip()
        if rest and rest[0].islower():      # “Do you see?” he asked.
            continue
        out.append((start, m.end()))
        start = len(text) - len(rest)
    if text[start:].strip():
        out.append((start, len(text.rstrip())))
    return out


def arpa(ipa):
    out, k = [], 0
    while k < len(ipa):
        for s, p in SOUNDS:
            if ipa.startswith(s, k):
                if not (out and out[-1] == p):
                    out.append(p)
                k += len(s)
                break
        else:
            k += 1
    return ' '.join(out) or 'AH'


def pronounce(words, lang):
    from pocketsphinx import get_model_path
    known = {}
    if lang == 'en':
        for row in open(get_model_path('en-us/cmudict-en-us.dict')):
            w, p = row.strip().split(' ', 1)
            known[w] = p
    say = {w: known.get(w.replace('’', "'").lower()) for w in words}
    odd = sorted(w for w, p in say.items() if not p)
    if odd:
        import espeakng_loader
        from phonemizer.backend import EspeakBackend
        from phonemizer.backend.espeak.wrapper import EspeakWrapper
        EspeakWrapper.set_library(espeakng_loader.get_library_path())
        if hasattr(EspeakWrapper, 'set_data_path'):
            EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
        for w, p in zip(odd, EspeakBackend(ESPEAK[lang], with_stress=False).phonemize(odd, strip=True)):
            say[w] = arpa(p)
    return say


def match(job):
    """the time each word starts, for one stretch of sound"""
    key, sound, start, words, say = job
    from pocketsphinx import Config, Decoder, get_model_path
    for wide in (1, 2):
        d = Decoder(Config(hmm=get_model_path('en-us/en-us'), dict=None, lm=None, loglevel='FATAL',
                           beam=10.0 ** (-100 * wide), wbeam=10.0 ** (-80 * wide), pbeam=10.0 ** (-100 * wide)))
        ids = {w: 'w%dx' % n for n, w in enumerate(sorted(set(words)))}
        last = list(ids.items())
        for n, (w, i) in enumerate(last):
            d.add_word(i, say[w], n == len(last) - 1)
        want = [ids[w] for w in words]
        try:
            d.set_align_text(' '.join(want))
            d.start_utt()
            d.process_raw(sound, full_utt=True)
            d.end_utt()
            got = [(s.word, start + s.start_frame / 100) for s in d.seg() if re.match(r'w\d+x', s.word)]
        except Exception:
            continue
        times = [None] * len(want)
        for a, b, n in difflib.SequenceMatcher(None, want, [re.sub(r'\(\d+\)$', '', g[0]) for g in got], autojunk=False).get_matching_blocks():
            for k in range(n):
                times[a + k] = got[b + k][1]
        return key, times
    return key, None


def onsets(raw):
    """the moments speech starts again after a pause"""
    hop = 160
    loud = [math.sqrt(sum(x * x for x in raw[i:i + hop:4]) / (hop / 4)) for i in range(0, len(raw) - hop, hop)]
    floor = sorted(loud)[int(len(loud) * .9)] * .05
    out, since = [], 0
    for i, v in enumerate(loud):
        if v >= floor:
            if since is not None and i - since >= 12:
                out.append(i / 100)
            since = None
        elif since is None:
            since = i
    return out


def build(name, check=False):
    here = os.path.join(SITE, name)
    page = open(here + '/index.html', encoding='utf-8').read()
    lang = re.search(r'<html lang="(\w+)"', page)[1]
    source = re.search(r'<audio\b[^>]*\bsrc="([^"?]+)\?v=(\w+)"', page)
    first = re.search(r'<article\b[^>]*\bdata-from="([\d.]+)"', page)
    mp3 = os.path.join(here, source[1])
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], check=True, capture_output=True).stdout
    total = len(raw) / 32000
    B = blocks(page)
    S = [[a, b, t is not None, n] for n, (t, x) in enumerate(B) for a, b in sentences(x, t is not None)]
    for s in S:
        s.append(WORD.findall(B[s[3]][1][s[0]:s[1]]))
    say = pronounce({w for s in S for w in s[4]}, lang)
    # one stretch per heading, whose time is known
    cuts = [0] + [i for i, s in enumerate(S) if s[2]] + [len(S)]
    when = [float(first[1]) if first else 0.0] + [B[S[i][3]][0] for i in cuts[1:-1]] + [total]
    sound = lambda a, b: raw[int(a * 16000) * 2:int(b * 16000) * 2]
    def words(i, j): return [w for s in S[i:j] for w in s[4]]
    with ProcessPoolExecutor() as ex:
        if check:
            jobs = [(k, sound(when[k], when[k + 2]), when[k], words(cuts[k], cuts[k + 2]), say) for k in range(len(cuts) - 2)]
            off = []
            for k, t in ex.map(match, jobs):
                at = t and t[len(words(cuts[k], cuts[k + 1]))]
                off.append(None if at is None else at - when[k + 1])
            e = sorted(abs(x) for x in off if x is not None)
            print(f'{name}: hidden headings found {len(e)} of {len(off)}, typically {e[len(e)//2]:.2f}s off, worst {e[-1]:.2f}s')
            return
        got = {}
        for k, t in ex.map(match, [(k, sound(when[k], when[k + 1]), when[k], words(cuts[k], cuts[k + 1]), say) for k in range(len(cuts) - 1)]):
            n = 0
            for i in range(cuts[k], cuts[k + 1]):
                near = [x for x in (t or [])[n:n + 2] if x is not None][:1]
                # when a sentence is missed: just after the last word that was found, to be settled on the next start of the voice
                got[i] = near[0] if near else -max([x for x in (t or [])[:n] if x is not None] or [when[k]])
                n += len(S[i][4])
    on = onsets(array.array('h', raw))
    moved, lost = [], 0
    for i, s in enumerate(S):
        t = got[i]
        if t < 0:
            lost += 1
            t = next((x for x in on if x > .2 - t), None)
        else:       # settle on the moment the voice starts, when there is one close by
            j = bisect.bisect_left(on, t)
            near = min(on[max(0, j - 1):j + 1] or [t], key=lambda x: abs(x - t))
            moved.append(abs(near - t))
            # a short first word can be heard too early, in the end of the sentence before; the voice then starts within the next second
            if moved[-1] <= .4 or 0 < near - t <= 1:
                t = near
        s.append(t)
    moved.sort()
    rows = [[len(x)] for _, x in B]
    keep = [s for s in S if s[5] is not None]
    for i, s in enumerate(keep):
        s.append((keep[i + 1][5] if i + 1 < len(keep) else total) - s[5])
    for i, s in enumerate(keep):
        row = rows[s[3]]
        if len(row) > 1 and row[-3:] and (keep[i - 1][6] < SHORT or s[6] < .7) and keep[i - 1][3] == s[3]:
            row[-1] = s[1]
        else:
            row += [round(s[5], 2), s[0], s[1]]
    starts = [r[k] for r in rows for k in range(1, len(r), 3)]
    assert starts == sorted(starts), 'times run backwards'
    mark = lambda path: hashlib.md5(open(path, 'rb').read()).hexdigest()[:8]
    json.dump({'audio': source[2], 'blocks': rows}, open(here + '/timing.json', 'w'), separators=(',', ':'))
    page = re.sub(r'timing\.json\?v=\w*', 'timing.json?v=' + mark(here + '/timing.json'), page)
    open(here + '/index.html', 'w', encoding='utf-8').write(page)
    print(f'{name}: {len(starts)} marks from {len(S)} sentences, {lost} placed by the pause before; '
          f'{sum(m <= .4 for m in moved) * 100 // len(moved)}% start where the voice does, typically {moved[len(moved)//2]:.2f}s apart, 9 in 10 within {moved[int(len(moved)*.9)]:.2f}s')


if __name__ == '__main__':
    args = [a.strip('/') for a in sys.argv[1:] if a != '--check']
    unknown = [a for a in args if a not in PAGES]
    if unknown:
        sys.exit(f'{", ".join(unknown)}: not one of {", ".join(PAGES)}')
    for name in args or PAGES:
        build(name, '--check' in sys.argv)
