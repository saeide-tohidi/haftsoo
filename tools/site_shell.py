"""Shared page shell for generated pages: <head>, header, footer, icons.

Mirrors the header/footer markup used by the hand-written secondary pages
(courses/index.html, general/*.html). If you change the navigation there,
change it here too.
"""
from html import escape

FA_DIGITS = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')


def fa(value) -> str:
    """Latin digits -> Persian digits."""
    return str(value).translate(FA_DIGITS)


ICONS = {
    'arrow': '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    'up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
    'chev': '<path d="m6 9 6 6 6-6"/>',
}


def icon(name: str, cls: str = 'icon') -> str:
    return (f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>')


NAV = [
    ('courses', '/courses/', 'دوره‌ها'),
    ('about', '/general/about.html', 'درباره ما'),
    ('contact', '/general/contact.html', 'تماس'),
]

FOOT_COLS = [
    ('دوره‌ها', [('courses', '/courses/', 'همهٔ دوره‌ها'),
                 ('roadmap', '/courses/ai-roadmap.html', 'از سؤال تا کد')]),
    ('هفت‌سو', [('home', '/', 'صفحهٔ اصلی'),
                ('about', '/general/about.html', 'درباره ما'),
                ('contact', '/general/contact.html', 'تماس با ما'),
                ('terms', '/general/terms.html', 'قوانین و مقررات')]),
]


def head(title: str, description: str, extra_css=(), extra_head: str = '') -> str:
    css = ''.join(f'\n  <link rel="stylesheet" href="{c}" />' for c in extra_css)
    t, d = escape(title), escape(description)
    return f'''<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{t}</title>
  <meta name="description" content="{d}" />
  <meta name="theme-color" content="#0A1240" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="fa_IR" />
  <meta property="og:title" content="{t}" />
  <meta property="og:description" content="{d}" />
  <link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Lalezar&family=Vazirmatn:wght@300;400;500;700;800&display=swap" rel="stylesheet" />

  <script src="https://cdn.tailwindcss.com"></script>
  <script src="/assets/js/tailwind-config.js"></script>
  <link rel="stylesheet" href="/assets/css/styles.css" />
  <link rel="stylesheet" href="/assets/css/pages.css" />
  <link rel="stylesheet" href="/assets/css/site.css" />{css}{extra_head}
</head>
'''


def header(active: str) -> str:
    def links():
        return '\n        '.join(
            f'<a href="{href}"{" aria-current=\"page\"" if key == active else ""}>{label}</a>'
            for key, href, label in NAV)
    return f'''<header class="nav-shell" id="top" data-nav>
    <div class="nav-bar">
      <a href="/" class="nav-brand" aria-label="هفت‌سو، رفتن به صفحهٔ اصلی">
        <img src="/assets/img/logo.svg" alt="" width="36" height="36" />
        <span>هفت‌سو</span>
      </a>
      <nav class="nav-links" aria-label="منوی اصلی">
        {links()}
      </nav>
      <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="nav-sheet" aria-label="باز کردن منو"><span></span><span></span></button>
    </div>
    <nav class="nav-sheet" id="nav-sheet" aria-label="منوی موبایل" hidden>
        {links()}
    </nav>
  </header>'''


def footer(active: str) -> str:
    cols = []
    for title, items in FOOT_COLS:
        lis = '\n            '.join(
            f'<li><a href="{h}"{" aria-current=\"page\"" if k == active else ""}>{l}</a></li>'
            for k, h, l in items)
        cols.append(f'''<nav class="foot-col" aria-label="{title}">
          <h2>{title}</h2>
          <ul>
            {lis}
          </ul>
        </nav>''')
    cols_html = '\n        '.join(cols)
    return f'''<footer class="site-foot">
    <div class="wrap">
      <div class="foot-inner">
        <div class="foot-brand">
          <div class="row">
            <img src="/assets/img/logo.svg" alt="" width="40" height="40" />
            <span class="name">هفت‌سو</span>
          </div>
          <p>یادگیری، به شیرینی بازی. مجموعه‌ای از پروژه‌های آموزشی برای فارسی‌زبان‌ها.</p>
        </div>
        {cols_html}
        <div class="foot-seal"><a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=9386684&Code=uPSm5zFYl9V3jrY8JQnFcldykQieFL6k'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=9386684&Code=uPSm5zFYl9V3jrY8JQnFcldykQieFL6k' alt='' style='cursor:pointer' code='uPSm5zFYl9V3jrY8JQnFcldykQieFL6k'></a></div>
      </div>
      <div class="foot-bottom">
        <p>© <span data-year></span> هفت‌سو. همهٔ حقوق محفوظ است.</p>
        <a href="#top" class="to-top">بازگشت به بالا {icon('up')}</a>
      </div>
    </div>
  </footer>'''


def page(title, description, active, main_html, foot_active=None, extra_css=(), extra_head='', before_header=''):
    return (head(title, description, extra_css, extra_head)
            + '\n<body class="bg-lapis-950 font-body text-white antialiased">\n'
            + '  <a href="#main" class="skip-link">رفتن به متن اصلی</a>\n'
            + before_header
            + '\n  ' + header(active) + '\n\n'
            + main_html.rstrip() + '\n\n'
            + '  ' + footer(foot_active or active) + '\n\n'
            + '  <script src="/assets/js/pages.js"></script>\n</body>\n</html>\n')
