// The pages in stories/ name their article; article.html?article=... still works.
const filename = window.ARTICLE_FILE || new URLSearchParams(window.location.search).get('article');
// Links, bold and italics inside a paragraph or heading.
function emphasis(text) {
  return text
    .replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w_])__(?=[^\s_])([^\n]*?[^\s_])__(?![\w_])/g, '$1<strong>$2</strong>')
    .replace(/(^|[^\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w_])_(?=[^\s_])([^\n]*?[^\s_])_(?![\w_])/g, '$1<em>$2</em>');
}
function inline(text) {
  const links = [];
  // Links are set aside first, so underscores in a web address are left alone.
  const held = text.replace(/(!?)\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+|[\w./?=&%#-]+)\)/g, (whole, image, label, url) => {
    if (image) return whole;
    const outside = /^https?:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
    links.push(`<a href="${url.replace(/"/g, '&quot;')}"${outside}>${emphasis(label)}</a>`);
    return `\u0000${links.length - 1}\u0000`;
  });
  return emphasis(held).replace(/\u0000(\d+)\u0000/g, (_, n) => links[n]);
}
function parseArticle(markdown, fallbackTitle = 'Virginia Tech Hockey') {
  const match = markdown.match(/^---\s*([\s\S]*?)\s*---/);
  const fields = {};
  if (match) match[1].split('\n').forEach(line => { const separator = line.indexOf(':'); if (separator > -1) fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, ''); });
  const title = fields.title || (markdown.match(/^#\s+([^\n]+)/m) || [null, fallbackTitle])[1];
  const body = markdown.replace(/^---[\s\S]*?---/, '').trim().replace(/^#\s+[^\n]+\s*/, '').replace(/^!\[[^\]]*\]\([^)]*\)\s*/m, '').trim();
  return {title, category: fields.category || 'NEWS', author: fields.author || '', date: fields.date || '', image: fields.image || '', body};
}
function render(article) {
  document.title = `${article.title} | Virginia Tech Hockey`;
  document.querySelector('#article-meta').textContent = `${article.category} · ${article.date}`;
  const author = document.querySelector('#article-author');
  author.hidden = !article.author;
  author.textContent = article.author ? `By ${article.author}` : '';
  document.querySelector('#article-title').textContent = article.title;
  document.querySelector('#article-body').innerHTML = article.body.replace(/^(#{1,6}[ \t].*)$/gm, '\n$1\n').split(/\n\s*\n/).map(block => block.trim()).filter(Boolean).map(block => /^#{1,6}[ \t]/.test(block) ? `<h3>${inline(block.replace(/^#+[ \t]+/, ''))}</h3>` : `<p>${inline(block.replace(/^[-*] /gm, '• '))}</p>`).join('');
  if (article.image) { const image = document.querySelector('#article-image'); image.src = article.image; image.alt = article.title; image.hidden = false; }
}
async function loadArticle() {
  try {
    if (!filename) throw new Error('Missing article filename');
    const response = await fetch(`https://raw.githubusercontent.com/kyledbeene/vticehockey/main/updates/news/${encodeURIComponent(filename)}`);
    if (!response.ok) throw new Error('Article not found');
    render(parseArticle(await response.text(), filename.replace(/\.md$/i, '').replace(/[-_]/g, ' ')));
  } catch (error) {
    document.querySelector('#article-body').innerHTML = '<p class="article-loading">This article could not be loaded. Please try again later.</p>';
  }
}
loadArticle();
