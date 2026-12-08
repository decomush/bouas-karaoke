// Cruza uma lista de músicas (ex.: curtidas exportadas do Spotify) com o catálogo do karaokê.
// Tudo roda no navegador: o arquivo do cliente não sai do celular.
(function (root) {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/&/g, ' e ').replace(/\band\b/g, ' e ')
    .replace(/[^a-z0-9]+/g, ' ').trim();

  // "Song - Remastered 2011", "Song (feat. X)", "Song - Ao Vivo" -> "song"
  const cleanTitle = t => norm(String(t || '')
    .replace(/\s+-\s+.*$/, '')
    .replace(/\s*[([][^)\]]*[)\]]/g, ''));

  // nomes completos: "A, B feat. C" -> ["a", "b", "c"]
  const splitArtists = a => String(a || '').split(/\s*(?:[,;\/]|\s(?:feat|ft|part|com|with)\.?\s)\s*/i)
    .map(norm).filter(x => x.length > 1);
  // partes de duplas: "chitaozinho e xororo" -> ["chitaozinho e xororo", "chitaozinho", "xororo"]
  const artistParts = names => names.flatMap(n => [n, ...n.split(' e ').map(x => x.trim()).filter(x => x.length > 3)]);

  // CSV com aspas, vírgula ou ponto e vírgula
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0];
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }

  // Aceita CSV (Exportify e parecidos) ou JSON (YourLibrary.json do Spotify)
  function readTracks(text) {
    const t = text.trim();
    if (t[0] === '{' || t[0] === '[') {
      const j = JSON.parse(t);
      const arr = Array.isArray(j) ? j : (j.tracks || j.items || []);
      return arr.map(x => ({ title: x.track || x.trackName || x.name || x.title, artist: x.artist || x.artistName || x.artists }))
        .filter(x => x.title);
    }
    const rows = parseCSV(text);
    if (rows.length < 2) return [];
    const h = rows[0].map(x => norm(x));
    let ti = h.findIndex(x => /^(track name|nome da faixa|titulo|title|song|name|musica)$/.test(x));
    let ai = h.findIndex(x => /artist|artista/.test(x) && !/uri|id|url/.test(x));
    if (ti < 0) ti = h.findIndex(x => /track|title|titulo|musica/.test(x) && !/uri|id|url|number/.test(x));
    if (ti < 0 || ai < 0) return [];
    return rows.slice(1).map(r => ({ title: r[ti], artist: r[ai] })).filter(x => x.title);
  }

  function buildIndex(songs) {
    const idx = new Map();
    for (const s of songs) {
      const k = cleanTitle(s.title);
      if (!k) continue;
      if (!idx.has(k)) idx.set(k, []);
      idx.get(k).push({ s, a: ` ${norm(s.artist)} ` });
    }
    return idx;
  }

  // Retorna { matched: [song], artists: Set(norm), total }
  function match(tracks, songs, idx) {
    idx = idx || buildIndex(songs);
    const found = new Map(), artists = new Set();
    for (const tr of tracks) {
      const full = splitArtists(tr.artist);
      full.forEach(n => artists.add(n));
      const names = artistParts(full);
      const cands = idx.get(cleanTitle(tr.title));
      if (!cands) continue;
      for (const c of cands) {
        const ok = names.some(n => c.a.includes(` ${n} `)) ||
          names.some(n => n.length > 3 && c.a.trim().length > 3 && ` ${n} `.includes(c.a));
        if (ok) found.set(c.s.code + c.s.cat, c.s);
      }
    }
    return { matched: [...found.values()], artists, total: tracks.length };
  }

  // Outras músicas do catálogo dos artistas que a pessoa ouve
  function byArtists(artists, songs, exclude) {
    const list = [...artists].filter(a => a.length > 2);
    return songs.filter(s => !exclude.has(s.code + s.cat) &&
      list.some(a => ` ${norm(s.artist)} `.includes(` ${a} `)));
  }

  root.BouaMatch = { norm, cleanTitle, splitArtists, artistParts, parseCSV, readTracks, buildIndex, match, byArtists };
  if (typeof module !== 'undefined') module.exports = root.BouaMatch;
})(typeof window !== 'undefined' ? window : globalThis);
