"""Rebuilds the files the website can't work out for itself. Run by .github/workflows/news-index.yml.

  updates/news/news-index.json   the news list
  stories/, M2A/stories/         one page per article, so a shared link previews properly
  sitemap.xml                    one entry per article page
  updates/site-files.json        the photo albums and game notes PDFs
"""
import html
import json
import re
from pathlib import Path
from urllib.parse import quote, urljoin


ROOT = Path(__file__).resolve().parent
NEWS_DIRECTORY = ROOT / 'updates' / 'news'
OUTPUT_FILE = NEWS_DIRECTORY / 'news-index.json'
SITE = 'https://virginiatechicehockey.com/'
DEFAULT_IMAGE = 'updates/d2/photos/2026-09-26-liberty/DSC02296.jpg'


def parse_article(path):
    markdown = path.read_text(encoding='utf-8')
    match = re.match(r'^---\s*([\s\S]*?)\s*---', markdown)
    fields = {}
    if match:
        for line in match.group(1).splitlines():
            key, separator, value = line.partition(':')
            if separator:
                fields[key.strip()] = value.strip().strip('"\'')

    body = re.sub(r'^---[\s\S]*?---', '', markdown, count=1)
    body = re.sub(r'^#\s+[^\n]+', '', body, count=1).strip()
    body = re.sub(r'!?\[([^\]]*)\]\([^)]*\)', r'\1', body)
    body = re.sub(r'[*_`]', '', body)
    summary = fields.get('summary') or re.sub(r'\s+', ' ', body)[:170]

    return {
        'category': fields.get('category', 'NEWS'),
        'title': fields.get('title') or path.stem.replace('-', ' ').replace('_', ' '),
        'summary': summary,
        'author': fields.get('author', ''),
        'date': fields.get('date', ''),
        'image': fields.get('image', ''),
        'filename': path.name,
        'url': f'stories/{quote(path.stem)}.html',
    }


def story_page(template, article):
    """article.html with this article's name, description and picture written into it."""
    page_url = urljoin(SITE, article['url'])  # the D2 page is the one search engines should keep
    title = html.escape(f"{article['title']} | Virginia Tech Hockey")
    description = html.escape(article['summary'])
    tags = {
        'og:title': title,
        'og:description': description,
        'og:type': 'article',
        'og:url': page_url,
        'og:image': html.escape(urljoin(SITE, article['image'] or DEFAULT_IMAGE)),
    }
    head = f'<title>{title}</title><meta name="description" content="{description}" />'
    head += ''.join(f'<meta property="{name}" content="{value}" />' for name, value in tags.items())
    head += f'<meta name="twitter:card" content="summary_large_image" /><link rel="canonical" href="{page_url}" />'
    page, found = re.subn(r'<title>.*?</title>\s*<meta name="description"[^>]*>', lambda _: head, template, count=1, flags=re.S)
    # <base> lets the copied page keep the same relative links as article.html.
    page, based = re.subn(r'<meta charset="UTF-8" />', '<meta charset="UTF-8" /><base href="../" />', page, count=1)
    name = json.dumps(article['filename']).replace('<', '\\u003c')
    page, scripted = re.subn(r'(<script src="article\.js)', lambda m: f'<script>window.ARTICLE_FILE = {name};</script>\n    {m.group(1)}', page, count=1)
    if not (found and based and scripted):
        raise SystemExit('article.html has changed shape; update story_page() to match')
    return page


def names(folder, pattern):
    return sorted(p.name for p in folder.glob('*') if p.is_file() and re.search(pattern, p.name, re.I))


articles = [parse_article(path) for path in NEWS_DIRECTORY.glob('*.md')]
articles.sort(key=lambda article: article['date'], reverse=True)
OUTPUT_FILE.write_text(json.dumps(articles, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Wrote {len(articles)} articles to {OUTPUT_FILE.relative_to(ROOT)}')

for team_folder in (ROOT, ROOT / 'M2A'):
    template = (team_folder / 'article.html').read_text(encoding='utf-8')
    stories = team_folder / 'stories'
    stories.mkdir(exist_ok=True)
    wanted = {Path(a['filename']).stem + '.html': story_page(template, a) for a in articles}
    for old in stories.glob('*.html'):
        if old.name not in wanted:
            old.unlink()
    for name, page in wanted.items():
        (stories / name).write_text(page, encoding='utf-8')
print(f'Wrote {len(articles)} article pages for each team')

# Keep sitemap.xml in step: the article lines are replaced, everything else is left alone.
SITEMAP_FILE = ROOT / 'sitemap.xml'
lines = SITEMAP_FILE.read_text(encoding='utf-8').splitlines(keepends=True)
lines = [line for line in lines if '/article.html?article=' not in line and f'<loc>{SITE}stories/' not in line]
end = next(i for i, line in enumerate(lines) if '</urlset>' in line)
lines[end:end] = [f"  <url><loc>{urljoin(SITE, a['url'])}</loc></url>\n" for a in articles]
SITEMAP_FILE.write_text(''.join(lines), encoding='utf-8')

# The website can't list folders, so write down what is in them.
site_files = {}
for team in ('d2', 'd3'):
    folder = ROOT / 'updates' / team
    albums = {a.name: names(a, r'\.(jpe?g|png|gif|webp)$') for a in sorted((folder / 'photos').glob('*')) if a.is_dir()}
    site_files[team] = {
        'photos': {name: photos for name, photos in albums.items() if photos},
        'gameNotes': names(folder / 'game-notes', r'\.pdf$'),
    }
(ROOT / 'updates' / 'site-files.json').write_text(json.dumps(site_files, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('Wrote updates/site-files.json')
