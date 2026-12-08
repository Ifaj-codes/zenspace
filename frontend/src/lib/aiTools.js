// Server-side deterministic & live web tools for Zen AI Ultra

export function extractUrls(text = '') {
  const matches = text.match(/https?:\/\/[^\s<>"')]+/gi) || [];
  return Array.from(new Set(matches)).slice(0, 2);
}

export async function readWebpage(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ZenSpace-AI-Reader/1.0',
        Accept: 'text/html,application/json,text/plain',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : url;

    const cleanText = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 4200);

    return { title, url, content: cleanText };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runWebSearch(query) {
  const q = query.trim().slice(0, 180);
  if (!q) return [];

  const withTimeout = (promise, ms = 5500) =>
    Promise.race([
      promise,
      new Promise((resolve) => setTimeout(() => resolve(null), ms)),
    ]);

  const safeFetchJson = (url) =>
    withTimeout(
      fetch(url)
        .then(async (r) => {
          if (!r.ok) return null;
          const t = await r.text();
          if (!t || !t.trim()) return null;
          try {
            return JSON.parse(t);
          } catch {
            return null;
          }
        })
        .catch(() => null)
    );

  const wikiPromise = safeFetchJson(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      q
    )}&format=json&srlimit=3`
  );

  const ddgPromise = safeFetchJson(
    `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`
  );

  const hnPromise = safeFetchJson(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&hitsPerPage=3`
  );

  const [wiki, ddg, hn] = await Promise.all([wikiPromise, ddgPromise, hnPromise]);
  const sources = [];

  if (ddg?.AbstractText) {
    sources.push({
      title: ddg.Heading || `Overview: ${q}`,
      url: ddg.AbstractURL || `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
      snippet: ddg.AbstractText.slice(0, 400),
      source: ddg.AbstractSource || 'DuckDuckGo',
    });
  }

  if (Array.isArray(ddg?.RelatedTopics)) {
    ddg.RelatedTopics.slice(0, 2).forEach((t) => {
      if (t?.Text && t?.FirstURL) {
        sources.push({
          title: t.Text.split(' - ')[0].slice(0, 80),
          url: t.FirstURL,
          snippet: t.Text.slice(0, 260),
          source: 'DuckDuckGo',
        });
      }
    });
  }

  if (Array.isArray(wiki?.query?.search)) {
    wiki.query.search.forEach((item) => {
      const cleanSnippet = (item.snippet || '').replace(/<[^>]+>/g, '').trim();
      sources.push({
        title: `${item.title} — Wikipedia`,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
        snippet: cleanSnippet,
        source: 'Wikipedia',
      });
    });
  }

  if (Array.isArray(hn?.hits)) {
    hn.hits.forEach((hit) => {
      if (hit?.title && (hit?.url || hit?.objectID)) {
        sources.push({
          title: hit.title,
          url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
          snippet: `Discussion (${hit.points || 0} pts, ${hit.num_comments || 0} comments)`,
          source: 'Hacker News',
        });
      }
    });
  }

  // Deduplicate by URL
  const seen = new Set();
  return sources
    .filter((s) => {
      if (!s.url || seen.has(s.url)) return false;
      seen.add(s.url);
      return true;
    })
    .slice(0, 6);
}

// Safe deterministic recursive-descent mathematical expression evaluator (no eval/Function)
export function safeEvaluateMath(raw) {
  try {
    const cleaned = raw
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/\bpi\b/gi, String(Math.PI))
      .replace(/\be\b/gi, String(Math.E))
      .trim();

    if (!cleaned || cleaned.length > 120) return null;
    if (!/^[0-9+\-*/^%().\s,a-zA-Z]+$/.test(cleaned)) return null;

    let pos = 0;
    const peek = () => cleaned[pos];
    const skipWs = () => {
      while (pos < cleaned.length && /\s/.test(cleaned[pos])) pos++;
    };

    const parseExpr = () => {
      let left = parseTerm();
      while (true) {
        skipWs();
        const ch = peek();
        if (ch === '+' || ch === '-') {
          pos++;
          const right = parseTerm();
          left = ch === '+' ? left + right : left - right;
        } else break;
      }
      return left;
    };

    const parseTerm = () => {
      let left = parsePower();
      while (true) {
        skipWs();
        const ch = peek();
        if (ch === '*' || ch === '/' || ch === '%') {
          pos++;
          const right = parsePower();
          if (ch === '*') left *= right;
          else if (ch === '/') left /= right;
          else left %= right;
        } else break;
      }
      return left;
    };

    const parsePower = () => {
      let base = parseUnary();
      skipWs();
      if (peek() === '^') {
        pos++;
        const exp = parsePower();
        base = Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = () => {
      skipWs();
      if (peek() === '-') {
        pos++;
        return -parseUnary();
      }
      if (peek() === '+') {
        pos++;
        return parseUnary();
      }
      return parsePrimary();
    };

    const parsePrimary = () => {
      skipWs();
      if (peek() === '(') {
        pos++;
        const val = parseExpr();
        skipWs();
        if (peek() !== ')') throw new Error('Missing )');
        pos++;
        return val;
      }

      if (/[a-zA-Z]/.test(peek() || '')) {
        let fn = '';
        while (pos < cleaned.length && /[a-zA-Z]/.test(cleaned[pos])) {
          fn += cleaned[pos++];
        }
        skipWs();
        if (peek() !== '(') throw new Error('Expected (');
        pos++;
        const arg = parseExpr();
        skipWs();
        if (peek() !== ')') throw new Error('Expected )');
        pos++;
        const funcs = {
          sqrt: Math.sqrt,
          abs: Math.abs,
          sin: Math.sin,
          cos: Math.cos,
          tan: Math.tan,
          log: Math.log10,
          ln: Math.log,
          round: Math.round,
          floor: Math.floor,
          ceil: Math.ceil,
        };
        const f = funcs[fn.toLowerCase()];
        if (!f) throw new Error('Unknown fn');
        return f(arg);
      }

      let numStr = '';
      while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) {
        numStr += cleaned[pos++];
      }
      if (!numStr) throw new Error('Expected number');
      const num = Number(numStr);
      if (!Number.isFinite(num)) throw new Error('NaN');
      return num;
    };

    const result = parseExpr();
    skipWs();
    if (pos !== cleaned.length || !Number.isFinite(result)) return null;
    return Number.isInteger(result) ? result : Number(result.toPrecision(10));
  } catch {
    return null;
  }
}

export function detectMathExpression(prompt = '') {
  const trimmed = prompt.trim();
  const mathMatch =
    trimmed.match(/(?:calculate|compute|solve|what is|evaluate)\s+([0-9+\-*/^%().\s]{3,80}|[a-zA-Z]+\([^)]+\)[0-9+\-*/^%().\s]{0,60})(?:\s+(?:and|then|please|for)\b|[?!.,]|$)/i) ||
    (trimmed.match(/^[0-9(][0-9+\-*/^%().\s]{2,80}$/) ? [trimmed, trimmed] : null);
  if (!mathMatch) return null;
  const expr = mathMatch[1].trim();
  const val = safeEvaluateMath(expr);
  if (val === null) return null;
  return { expr, value: val };
}

export function shouldAutoSearch(prompt = '', mode = 'fast') {
  if (mode === 'search') return true;
  const lower = prompt.toLowerCase();
  const triggers = [
    'search the web',
    'look up',
    'latest ',
    'current ',
    'today news',
    '2025',
    '2026',
    'who won',
    'what is the price',
    'research paper',
    'documentation for',
  ];
  return triggers.some((t) => lower.includes(t));
}
