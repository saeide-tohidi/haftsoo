#!/usr/bin/env python3
"""Product detail page template for digital books / educational products.

Reads every content/products/*.json and writes the static page named in its
"output" field (e.g. courses/ai-roadmap.html). Content lives in the JSON;
presentation lives here and in assets/css/product.css.

    python3 tools/build_products.py            # build all products
    python3 tools/build_products.py ai-roadmap # build one

No dependencies beyond the Python standard library. The generated HTML is
plain static output, so the Docker/nginx setup serves it unchanged.

Optional fields (omit or null -> nothing is rendered, nothing is invented):
  price                {"amount": 450000, "currency": "تومان", "compareAt": 600000, "note": "..."}
  cover.image / alt    real cover image; otherwise a typographic cover is drawn
  purchase.url         live checkout link; only used when purchase.available is true
  about / chapters / audience / format / cta   each section is skipped when missing
"""
import json
import sys
from html import escape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from site_shell import fa, icon, page  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / 'content' / 'products'

ORDINALS = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم',
            'یازدهم', 'دوازدهم']
ACCENTS = ['saffron', 'firooze', 'anar', 'lapis']


def e(text) -> str:
    return escape(str(text), quote=True)


def money(n) -> str:
    return fa(f'{int(n):,}'.replace(',', '٬'))


def two(n) -> str:
    return fa(f'{n:02d}')


# ---------------------------------------------------------------- pieces

def cover_html(p, extra_cls=''):
    cover = p.get('cover') or {}
    if cover.get('image'):
        alt = cover.get('alt') or f'جلد کتاب «{p["title"]}»'
        return f'''<figure class="pd-cover {extra_cls}">
            <img class="pd-cover__img" src="{e(cover['image'])}" alt="{e(alt)}" />
          </figure>'''
    sub = f'<p class="pd-cover__sub">{e(p["subtitle"])}</p>' if p.get('subtitle') else ''
    typ = f'<span>{e(p["type"])}</span>' if p.get('type') else ''
    return f'''<figure class="pd-cover {extra_cls}" aria-hidden="true">
            <div class="pd-cover__book">
              <div class="pd-cover__art"><img src="/assets/img/logo.svg" alt="" /></div>
              <div class="pd-cover__text">
                <p class="pd-cover__title">{e(p['title'])}</p>
                {sub}
              </div>
              <div class="pd-cover__foot"><span>هفت‌سو</span>{typ}</div>
            </div>
          </figure>'''


def buy_html(p):
    """Price + CTA. Renders a disabled button when the product can't be bought yet."""
    pur = p.get('purchase') or {}
    price = p.get('price')
    out = []
    if price and price.get('amount') is not None:
        compare = (f'<s class="pd-price__was" aria-label="قیمت قبلی">{money(price["compareAt"])}</s>'
                   if price.get('compareAt') else '')
        note = f'<span class="pd-price__note">{e(price["note"])}</span>' if price.get('note') else ''
        out.append(f'''<p class="pd-price">{compare}<span class="pd-price__amount">{money(price["amount"])}</span>
              <span class="pd-price__cur">{e(price.get("currency", "تومان"))}</span>{note}</p>''')
    if pur.get('available') and pur.get('url'):
        btn = f'<a href="{e(pur["url"])}" class="btn btn--primary pd-btn">{e(pur.get("label", "خرید"))}</a>'
    else:
        btn = ('<!-- PLACEHOLDER(course-cta): checkout is not implemented. Set purchase.available + purchase.url '
               'in content/products/*.json once the payment gateway is approved. -->\n              '
               f'<button type="button" class="btn btn--primary pd-btn" disabled aria-disabled="true">'
               f'{e(pur.get("unavailableLabel", "به‌زودی"))}</button>')
    return '\n            '.join(out), btn


def facts_list(p):
    """Resolve facts; "auto" values are computed from chapters. Facts without a value are dropped."""
    chapters = p.get('chapters') or []
    lessons = sum(len(c.get('lessons') or []) for c in chapters)
    auto = {'chapters': fa(len(chapters)) if chapters else None,
            'lessons': fa(lessons) if lessons else None}
    resolved = []
    for f in p.get('facts') or []:
        v = f.get('value')
        if v == 'auto':
            v = auto.get(f.get('key'))
        if v in (None, ''):
            continue
        resolved.append({**f, 'value': v})
    return resolved


def sec_label(num, title, sid):
    return f'''<header class="pd-sec__label">
          <span class="pd-num" aria-hidden="true">{two(num)}</span>
          <h2 id="{sid}-h">{e(title)}</h2>
        </header>'''


# ---------------------------------------------------------------- sections

def about_section(p, n):
    a = p.get('about')
    if not a:
        return None
    lead = f'<p class="pd-lead">{e(a["lead"])}</p>' if a.get('lead') else ''
    blocks = []
    for b in a.get('blocks') or []:
        h = f'<h3>{e(b["heading"])}</h3>' if b.get('heading') else ''
        ps = ''.join(f'\n              <p>{e(x)}</p>' for x in b.get('paragraphs') or [])
        blocks.append(f'''<div class="pd-about__block">
              {h}{ps}
            </div>''')
    blocks_html = ('<div class="pd-about__cols">\n            ' + '\n            '.join(blocks)
                   + '\n          </div>') if blocks else ''
    return 'about', 'درباره کتاب', f'''<section class="pd-sec" id="about" aria-labelledby="about-h">
        {sec_label(n, 'درباره کتاب', 'about')}
        <div class="pd-sec__body">
          {lead}
          {blocks_html}
        </div>
      </section>'''


def contents_section(p, n):
    chapters = p.get('chapters') or []
    if not chapters:
        return None
    total = sum(len(c['lessons']) for c in chapters)
    segs, items, counter = [], [], 0
    for i, ch in enumerate(chapters):
        acc = ACCENTS[i % len(ACCENTS)]
        k = len(ch['lessons'])
        cid = f'ch-{i + 1}'
        segs.append(f'''<li style="flex:{k}" class="pd-map__seg pd-acc--{acc}">
              <a href="#{cid}"><span class="pd-map__bar"></span><span class="pd-map__lbl">فصل {fa(i + 1)}</span><span class="pd-map__n">{fa(k)} درس</span></a>
            </li>''')
        lis = []
        for title in ch['lessons']:
            counter += 1
            lis.append(f'<li><span class="pd-ls__n" aria-hidden="true">{two(counter)}</span><span>{e(title)}</span></li>')
        ordinal = ORDINALS[i] if i < len(ORDINALS) else fa(i + 1)
        lessons_html = '\n                '.join(lis)
        items.append(f'''<details class="pd-ch pd-acc--{acc}" id="{cid}" open>
            <summary>
              <span class="pd-ch__num" aria-hidden="true">{fa(i + 1)}</span>
              <span class="pd-ch__head">
                <span class="pd-ch__kicker">فصل {ordinal}</span>
                <span class="pd-ch__title">{e(ch['title'])}</span>
              </span>
              <span class="pd-ch__count">{fa(k)} درس</span>
              <span class="pd-ch__chev" aria-hidden="true">{icon('chev')}</span>
            </summary>
            <ol class="pd-ls" start="{counter - k + 1}" aria-label="درس‌های فصل {ordinal}">
                {lessons_html}
            </ol>
          </details>''')
    segs_html = '\n            '.join(segs)
    items_html = '\n          '.join(items)
    return 'curriculum', 'فهرست مطالب', f'''<section class="pd-sec" id="curriculum" aria-labelledby="curriculum-h">
        {sec_label(n, 'فهرست مطالب', 'curriculum')}
        <div class="pd-sec__body">
          <div class="pd-toc-head">
            <p class="pd-toc-sum"><strong>{fa(len(chapters))}</strong> فصل <span aria-hidden="true">·</span> <strong>{fa(total)}</strong> درس کوتاه و مستقل</p>
            <button type="button" class="pd-toggle" data-toggle-all="#chapters">بستن همه</button>
          </div>
          <ol class="pd-map" aria-label="سهم هر فصل از کل درس‌ها">
            {segs_html}
          </ol>
          <div class="pd-chs" id="chapters" data-collapse-mobile>
          {items_html}
          </div>
        </div>
      </section>'''


def audience_section(p, n):
    a = p.get('audience')
    if not a or not a.get('items'):
        return None
    heading = a.get('heading') or 'این کتاب برای چه کسانی است؟'
    items = []
    for i, it in enumerate(a['items']):
        t = f'<h3>{e(it["title"])}</h3>' if it.get('title') else ''
        items.append(f'''<li class="pd-acc--{ACCENTS[i % len(ACCENTS)]}">
            <span class="pd-aud__n" aria-hidden="true">{fa(i + 1)}</span>
            <div>{t}<p>{e(it['text'])}</p></div>
          </li>''')
    items_html = '\n          '.join(items)
    return 'audience', 'مخاطبان', f'''<section class="pd-sec" id="audience" aria-labelledby="audience-h">
        {sec_label(n, heading, 'audience')}
        <div class="pd-sec__body">
          <ol class="pd-aud">
          {items_html}
          </ol>
        </div>
      </section>'''


def details_section(p, n, facts):
    fmt = p.get('format') or {}
    feats = fmt.get('features') or []
    if not feats and not facts and not fmt.get('intro'):
        return None
    intro = f'<p class="pd-fmt__intro">{e(fmt["intro"])}</p>' if fmt.get('intro') else ''
    feat_html = ''
    if feats:
        feat_html = '<ul class="pd-feats">' + ''.join(
            f'\n              <li><h3>{e(f["title"])}</h3><p>{e(f["text"])}</p></li>' for f in feats
        ) + '\n            </ul>'
    spec_html = ''
    if facts:
        rows = ''.join(f'\n                <div><dt>{e(f["label"])}</dt><dd>{e(f["value"])}</dd></div>' for f in facts)
        spec_html = f'''<aside class="pd-spec" aria-labelledby="spec-h">
              <p class="pd-spec__k" id="spec-h">شناسنامهٔ کتاب</p>
              <p class="pd-spec__t">{e(p['title'])}</p>
              <dl>{rows}
              </dl>
            </aside>'''
    return 'details', 'مشخصات', f'''<section class="pd-sec" id="details" aria-labelledby="details-h">
        {sec_label(n, 'قالب و مشخصات', 'details')}
        <div class="pd-sec__body">
          <div class="pd-fmt">
            <div>
              {intro}
              {feat_html}
            </div>
            {spec_html}
          </div>
        </div>
      </section>'''


def final_section(p):
    c = p.get('cta')
    if not c:
        return ''
    _, btn = buy_html(p)
    pur = p.get('purchase') or {}
    buy = btn if pur.get('available') and pur.get('url') else ''
    contact = (f'<a href="{e(c["contactUrl"])}" class="btn {"btn--ghost" if buy else "btn--primary"}">'
               f'{e(c.get("contactLabel", "تماس با ما"))}</a>') if c.get('contactUrl') else ''
    browse = (f'<a href="{e(c["browseUrl"])}" class="link-arrow">{e(c.get("browseLabel", "همهٔ دوره‌ها"))} {icon("arrow")}</a>'
              if c.get('browseUrl') else '')
    status = ''
    if not pur.get('available') and pur.get('unavailableNote'):
        status = f'<p class="pd-final__status"><span class="pd-dot" aria-hidden="true"></span>{e(pur["unavailableNote"])}</p>'
    text = f'<p class="pd-final__text">{e(c["text"])}</p>' if c.get('text') else ''
    return f'''
    <section class="pd-final" aria-labelledby="final-h">
      <div class="wrap pd-final__grid">
        <div class="pd-final__mark" aria-hidden="true"><img src="/assets/img/logo.svg" alt="" /></div>
        <div>
          <h2 id="final-h">{e(c['heading'])}</h2>
          {text}
          {status}
        </div>
        <div class="pd-final__actions">
          {buy}
          {contact}
          {browse}
        </div>
      </div>
    </section>'''


def json_ld(p, facts):
    data = {
        '@context': 'https://schema.org',
        '@type': 'Book',
        'name': p['title'],
        'inLanguage': 'fa',
        'bookFormat': 'https://schema.org/EBook',
        'publisher': {'@type': 'Organization', 'name': 'هفت‌سو'},
    }
    if p.get('subtitle'):
        data['alternativeHeadline'] = p['subtitle']
    if p.get('meta', {}).get('description'):
        data['description'] = p['meta']['description']
    price, pur = p.get('price'), p.get('purchase') or {}
    if price and price.get('amount') is not None and pur.get('available'):
        data['offers'] = {'@type': 'Offer', 'price': str(price['amount']),
                          'priceCurrency': price.get('currencyCode', 'IRR'),
                          'availability': 'https://schema.org/InStock'}
    return ('\n  <script type="application/ld+json">'
            + json.dumps(data, ensure_ascii=False).replace('</', '<\\/') + '</script>')


# ---------------------------------------------------------------- page

def render(p):
    facts = facts_list(p)
    hero_facts = [f for f in facts if not f.get('heroHidden')]
    price_html, btn = buy_html(p)

    crumbs = ''.join(
        f'<li><a href="{e(c["url"])}">{e(c["label"])}</a></li><li class="sep" aria-hidden="true"></li>'
        for c in p.get('breadcrumb') or [])
    crumbs += f'<li aria-current="page">{e(p["title"])}</li>'

    builders = [about_section, contents_section, audience_section]
    sections, n = [], 0
    for b in builders:
        r = b(p, n + 1)
        if r:
            n += 1
            sections.append(r)
    r = details_section(p, n + 1, facts)
    if r:
        sections.append(r)

    nav_links = ''.join(f'<a href="#{sid}">{e(label)}</a>' for sid, label, _ in sections)
    sections_html = '\n\n      '.join(html for _, _, html in sections)

    badge = f'<span class="pd-badge">{e(p["type"])}</span>' if p.get('type') else ''
    subtitle = f'<p class="pd-subtitle">{e(p["subtitle"])}</p>' if p.get('subtitle') else ''
    intro = f'<p class="pd-intro">{e(p["intro"])}</p>' if p.get('intro') else ''
    pur = p.get('purchase') or {}
    note = ''
    if not pur.get('available') and pur.get('unavailableNote'):
        note = f'<p class="pd-buy__note">{e(pur["unavailableNote"])}</p>'
    toc_link = (f'<a href="#curriculum" class="btn btn--ghost pd-btn">فهرست مطالب</a>'
                if any(s[0] == 'curriculum' for s in sections) else '')
    facts_html = ''
    if hero_facts:
        facts_html = '<dl class="pd-facts">' + ''.join(
            f'<div><dt>{e(f["label"])}</dt><dd>{e(f["value"])}</dd></div>' for f in hero_facts) + '</dl>'

    main = f'''  <main id="main" class="pd">
    <!-- ============ Product hero ============ -->
    <section class="pd-hero" aria-labelledby="pd-title">
      <div class="pd-hero__tex" aria-hidden="true"></div>
      <div class="wrap pd-hero__grid">
        <div class="pd-hero__head">
          <nav aria-label="مسیر صفحه"><ol class="pd-crumbs">{crumbs}</ol></nav>
          {badge}
          <h1 class="pd-title" id="pd-title">{e(p['title'])}</h1>
          {subtitle}
        </div>

        <div class="pd-hero__cover">
          {cover_html(p)}
        </div>

        <div class="pd-hero__body">
          {intro}
          <div class="pd-buy">
            {price_html}
            <div class="pd-buy__actions">
              {btn}
              {toc_link}
            </div>
            {note}
          </div>
          {facts_html}
        </div>
      </div>
    </section>

    <!-- ============ Editorial body ============ -->
    <div class="pd-paper">
      <nav class="pd-nav" aria-label="بخش‌های این صفحه" data-spy>
        <div class="wrap"><div class="subnav__inner pd-nav__inner">{nav_links}</div></div>
      </nav>

      <div class="wrap">
      {sections_html}
      </div>
    </div>
{final_section(p)}
  </main>'''

    return page(p['meta']['title'], p['meta']['description'], 'courses', main,
                foot_active=p.get('footerKey'),
                extra_css=['/assets/css/product.css'], extra_head=json_ld(p, facts))


def main(argv):
    wanted = set(argv[1:])
    files = sorted(CONTENT.glob('*.json'))
    if not files:
        sys.exit(f'No product files in {CONTENT}')
    for f in files:
        p = json.loads(f.read_text(encoding='utf-8'))
        if wanted and p.get('slug') not in wanted and f.stem not in wanted:
            continue
        for key in ('title', 'output', 'meta'):
            if not p.get(key):
                sys.exit(f'{f.name}: missing required field "{key}"')
        out = ROOT / p['output']
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(p), encoding='utf-8')
        print(f'built {out.relative_to(ROOT)}  <-  {f.relative_to(ROOT)}')


if __name__ == '__main__':
    main(sys.argv)
