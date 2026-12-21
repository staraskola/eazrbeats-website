# Road to Live auto-sync: reads the public YouTube feed of @eazrbeats and updates the
# start page (counter "#NN Road to Live" + the 5 newest episode cards) in index.html.
# Covers come from the Short's vertical YouTube thumbnail -> img/home/rtl-NN.jpg (432x768).
# Runs in GitHub Actions (.github/workflows/rtl-sync.yml); also fine to run by hand:
#   python3 tools/rtl_sync.py
# Titles must look like "... · <move> | Road to Live 18". Move names already on the page
# are kept, so hand-picked names (e.g. "Synth Swap") are never overwritten.
import html, io, os, re, sys, time, urllib.error, urllib.request

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCbd9-ZZ9XDksKbIEqoGHydg'
SHOW = 5
REPOSTS = {'09': 'CELE'}  # artist reposts: small tag on the card (only with Noah's OK)

def get(url, tries=4):
    # YouTube's feed answers 503/429 now and then; retry with backoff before giving up.
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (rtl-sync)'})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError) as e:
            if i == tries - 1:
                raise
            print(f'retry {i + 1} for {url}: {e}', file=sys.stderr)
            time.sleep(15 * (i + 1))

try:
    feed = get(FEED).decode('utf-8')
except (urllib.error.URLError, TimeoutError) as e:
    # Feed down: nothing to sync this round, the next scheduled run picks it up. Don't fail the job.
    print(f'::warning::YouTube feed not reachable ({e}), skipping this run')
    sys.exit(0)
eps = {}
for vid, title in re.findall(r'<entry>.*?<yt:videoId>(.*?)</yt:videoId>.*?<title>(.*?)</title>', feed, re.S):
    title = html.unescape(title)
    m = re.search(r'Road to Live\s*#?\s*(\d+)', title, re.I)
    if not m:
        continue
    n = f'{int(m.group(1)):02d}'
    mv = re.search(r'·\s*([^|·]+?)\s*\|', title)
    move = mv.group(1).strip().title() if mv else ''
    if len(move) > 16:  # long labels wrap over the number on phones: keep the main part
        parts = [x.strip() for x in re.split(r'\s+(?:\+|&|into|→)\s+', move) if x.strip()]
        fit = [x for x in parts if len(x) <= 16]
        move = max(fit, key=len) if fit else move[:16].rstrip()
    eps.setdefault(n, (vid, move))

page = open('index.html', encoding='utf-8').read()
known = {}
for url, n, move in re.findall(r'<a class="rtl-card" href="([^"]*)".*?<span class="rtl-num">#(\d+)</span>.*?<span class="rtl-move">(.*?)</span>', page, re.S):
    known[n] = (url, html.unescape(move))
    vid = url.rsplit('/', 1)[-1]
    if n not in eps and 'shorts/' in url:
        eps[n] = (vid, html.unescape(move))

if not eps:
    sys.exit('no Road to Live episodes found in feed, nothing changed')

newest = sorted(eps, key=int, reverse=True)[:SHOW]
cards = []
for n in newest:
    vid, move = eps[n]
    if n in known and known[n][1]:
        move = known[n][1]
    move = move or 'Road to Live'
    img = f'img/home/rtl-{n}.jpg'
    if not os.path.exists(img):
        from PIL import Image
        im = Image.open(io.BytesIO(get(f'https://i.ytimg.com/vi/{vid}/oar2.jpg'))).convert('RGB')
        w, h = im.size
        tw = round(h * 9 / 16)
        if w > tw:  # crop to 9:16 if YouTube ever returns a wider frame
            im = im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h))
        im.resize((432, 768), Image.LANCZOS).save(img, quality=82, optimize=True, progressive=True)
        print('cover', img)
    rp = REPOSTS.get(n)
    tag = f'<span class="rtl-repost">↻ <span data-i18n="rtlRepost">geteilt von</span> {rp}</span>' if rp else ''
    m = html.escape(move, quote=True)
    cards.append(f'''      <a class="rtl-card" href="https://youtube.com/shorts/{vid}" target="_blank" rel="noopener">
        <img src="{img}" alt="Road to Live {n}: {m}" width="432" height="768" loading="lazy">
        <span class="rtl-num">#{n}</span>{tag}
        <span class="rtl-move">{m}</span>
      </a>
''')

new = re.sub(r'(<div class="rtl-row">\n).*?(  </div>)', lambda x: x.group(1) + ''.join(cards) + x.group(2), page, count=1, flags=re.S)
new = re.sub(r'<b>#\d+</b>( <span data-i18n="statRtl">)', lambda x: f'<b>#{newest[0]}</b>' + x.group(1), new, count=1)
if new != page:
    open('index.html', 'w', encoding='utf-8').write(new)
    print('index.html updated, newest #' + newest[0])
else:
    print('up to date, newest #' + newest[0])
