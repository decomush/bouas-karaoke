(() => {
  const PAGE = 100;
  const T = {
    pt: {
      subtitle: 'Karaokê', searchLabel: 'Buscar', searchPh: 'Música, artista ou código',
      all: 'Todas', nat: 'Nacionais', intl: 'Internacionais', mine: 'Minha lista',
      more: 'Mostrar mais', favHint: 'Anote os códigos no papel e entregue ao DJ.',
      clear: 'Limpar minha lista', footer: 'Toque na ☆ para guardar uma música na sua lista.',
      loading: 'Carregando músicas…', error: 'Não foi possível carregar a lista. Tente recarregar a página.',
      count: n => n === 1 ? '1 música' : `${n.toLocaleString('pt-BR')} músicas`,
      none: 'Nenhuma música encontrada.', favEmpty: 'Sua lista está vazia. Toque na ☆ ao lado de uma música.',
      add: 'Adicionar à minha lista', remove: 'Tirar da minha lista', confirmClear: 'Limpar?',
      forYou: 'Spotify', spotTitle: 'Descubra quais músicas que você curte no Spotify tem no karaokê',
      spotLead: 'Leva uns 2 minutos. Você usa um site gratuito, o Exportify, para baixar suas curtidas ou qualquer playlist e depois envia aqui.',
      g1t: 'Abra o Exportify', g1: 'Toque no botão abaixo. Ele abre em outra aba. Lá, toque em Get Started.', g1b: 'Abrir o Exportify',
      g2t: 'Entre com o seu Spotify', g2: 'Faça login, se pedir, e toque em Agree (ou Concordo) para o Exportify ler suas playlists.',
      g3t: 'Exporte suas músicas', g3: 'Escolha Liked Songs (suas curtidas) ou qualquer outra playlist e toque em Export na linha dela. Não use o Export All. Se o celular perguntar, toque em Baixar.',
      g4t: 'Volte aqui e envie', g4: 'Volte para esta aba, toque no botão verde e escolha o arquivo .csv que baixou (as curtidas vêm como Liked_Songs.csv). Ele aparece entre os mais recentes.',
      cta1: 'Conecte seu', cta2: 'Spotify', cta1b: 'Suas músicas', cta2b: 'do Spotify',
      upload: 'Enviar o arquivo .csv', haveFile: 'Já tenho o arquivo: enviar agora', uploadAgain: 'Enviar outra playlist',
      privacy: 'O arquivo é lido só no seu celular. Nada é enviado para ninguém.',
      liked: 'Suas músicas', moreArtists: 'Dos seus artistas', spotClear: 'Apagar meus dados do Spotify',
      showGuide: 'Ver o passo a passo', hideGuide: 'Esconder o passo a passo',
      summary: (m, n) => `${m.toLocaleString('pt-BR')} das suas ${n.toLocaleString('pt-BR')} músicas estão no karaokê.`,
      badFile: 'Não consegui ler esse arquivo. Envie o .csv de uma playlist (não o .zip do Export All).',
      reading: 'Lendo o arquivo…',
    },
    en: {
      subtitle: 'Karaoke', searchLabel: 'Search', searchPh: 'Song, artist or code',
      all: 'All', nat: 'Brazilian', intl: 'International', mine: 'My list',
      more: 'Show more', favHint: 'Write the codes on the slip and hand it to the DJ.',
      clear: 'Clear my list', footer: 'Tap the ☆ to save a song to your list.',
      loading: 'Loading songs…', error: 'Could not load the list. Try reloading the page.',
      count: n => n === 1 ? '1 song' : `${n.toLocaleString('en-US')} songs`,
      none: 'No songs found.', favEmpty: 'Your list is empty. Tap the ☆ next to a song.',
      add: 'Add to my list', remove: 'Remove from my list', confirmClear: 'Clear?',
      forYou: 'Spotify', spotTitle: 'Find out which of your Spotify likes are in the karaoke',
      spotLead: 'Takes about 2 minutes. You use a free site, Exportify, to download your liked songs or any playlist, then upload the file here.',
      g1t: 'Open Exportify', g1: 'Tap the button below. It opens in a new tab. There, tap Get Started.', g1b: 'Open Exportify',
      g2t: 'Log in with Spotify', g2: 'Log in if asked, and tap Agree so Exportify can read your playlists.',
      g3t: 'Export your songs', g3: 'Pick Liked Songs or any other playlist and tap Export on its row. Don\'t use Export All. If your phone asks, tap Download.',
      g4t: 'Come back and upload', g4: 'Come back to this tab, tap the green button and pick the .csv you downloaded (liked songs come as Liked_Songs.csv). It shows up among the most recent files.',
      cta1: 'Connect your', cta2: 'Spotify', cta1b: 'Your Spotify', cta2b: 'songs',
      upload: 'Upload the .csv file', haveFile: 'Already have the file? Upload now', uploadAgain: 'Upload another playlist',
      privacy: 'The file is read only on your phone. Nothing is sent anywhere.',
      liked: 'Your songs', moreArtists: 'From your artists', spotClear: 'Delete my Spotify data',
      showGuide: 'Show the steps', hideGuide: 'Hide the steps',
      summary: (m, n) => `${m.toLocaleString('en-US')} of your ${n.toLocaleString('en-US')} songs are in the karaoke.`,
      badFile: 'Could not read that file. Upload the .csv of one playlist (not the .zip from Export All).',
      reading: 'Reading the file…',
    },
  };

  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  let lang = store.get('lang', 'pt');
  let favs = new Set(store.get('favs', []));
  let songs = [];
  let filter = 'all';
  let shown = PAGE;
  let results = [];
  let clearArmed = false;
  // resultado do Spotify guardado só neste celular: chaves código+categoria e artistas
  let spot = store.get('spot', null);
  let spotMode = 'liked';
  let spotLiked = new Set(), spotMore = new Set(), spotMsg = '', guideOpen = false;

  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  function applyLang() {
    const t = T[lang];
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t[el.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t[el.dataset.i18nPh]; });
    $('lang').textContent = lang === 'pt' ? 'EN' : 'PT';
    renderSpot();
    render();
  }

  function inFilter(s) {
    if (filter === 'all') return true;
    if (filter === 'fav') return favs.has(s.code);
    if (filter === 'spot') return (spotMode === 'liked' ? spotLiked : spotMore).has(s.code + s.cat);
    return s.cat === filter;
  }

  function computeSpot() {
    spotLiked = new Set(spot ? spot.matched : []);
    spotMore = new Set();
    if (spot && songs.length) {
      BouaMatch.byArtists(spot.artists, songs, spotLiked).forEach(x => spotMore.add(x.code + x.cat));
    }
  }

  function renderSpot() {
    const t = T[lang], on = filter === 'spot';
    $('spot').hidden = !on;
    $('spotIntro').hidden = !!spot && !guideOpen;
    $('spotResult').hidden = !spot;
    $('spotHelp').hidden = !spot;
    $('showGuide').textContent = guideOpen ? t.hideGuide : t.showGuide;
    $('uploadAgain').hidden = !spot;
    $('cta1').textContent = spot ? t.cta1b : t.cta1;
    $('cta2').textContent = spot ? t.cta2b : t.cta2;
    $('spotSummary').textContent = spot ? t.summary(spotLiked.size, spot.total) : '';
    $('likedCount').textContent = spotLiked.size || '';
    $('artistsCount').textContent = spotMore.size || '';
    $('spotMsg').hidden = !spotMsg;
    $('spotMsg').textContent = spotMsg;
    document.querySelectorAll('[data-spot]').forEach(b => b.classList.toggle('active', b.dataset.spot === spotMode));
  }

  function search() {
    const terms = norm($('q').value).split(' ').filter(Boolean);
    results = songs.filter(s =>
      inFilter(s) &&
      terms.every(t => s._k.includes(t)));
    const q = $('q').value.trim();
    if (/^\d+$/.test(q)) results.sort((a, b) => (b.code === q) - (a.code === q));
    shown = PAGE;
    render();
  }

  function render() {
    const t = T[lang];
    if (!songs.length) return;
    const list = $('list');
    list.textContent = '';
    const frag = document.createDocumentFragment();
    for (const s of results.slice(0, shown)) {
      const li = document.createElement('li');
      li.className = 'song';
      const on = favs.has(s.code);
      li.innerHTML = `<span class="code"></span><div class="info"><div class="title"></div><div class="artist"></div></div>
        <button class="star${on ? ' on' : ''}" type="button" aria-pressed="${on}">${on ? '★' : '☆'}</button>`;
      li.querySelector('.code').textContent = s.code;
      li.querySelector('.title').textContent = s.title;
      li.querySelector('.artist').textContent = s.artist;
      const b = li.querySelector('.star');
      b.setAttribute('aria-label', on ? t.remove : t.add);
      b.dataset.code = s.code;
      frag.appendChild(li);
    }
    list.appendChild(frag);
    const spotEmpty = filter === 'spot' && !spot;
    $('status').hidden = spotEmpty;
    $('list').hidden = spotEmpty;
    $('status').textContent = results.length ? t.count(results.length) : (filter === 'fav' && !favs.size ? t.favEmpty : t.none);
    $('more').hidden = results.length <= shown;
    $('favTools').hidden = !(filter === 'fav' && favs.size);
    $('favCount').textContent = favs.size || '';
  }

  $('list').addEventListener('click', e => {
    const b = e.target.closest('.star');
    if (!b) return;
    const c = b.dataset.code;
    favs.has(c) ? favs.delete(c) : favs.add(c);
    store.set('favs', [...favs]);
    if (filter === 'fav') search(); else render();
  });
  let timer;
  $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 120); });
  $('more').addEventListener('click', () => { shown += PAGE; render(); });
  $('lang').addEventListener('click', () => { lang = lang === 'pt' ? 'en' : 'pt'; store.set('lang', lang); applyLang(); });
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab');
    if (!b) return;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
    filter = b.dataset.filter;
    renderSpot();
    search();
  });
  $('clearFav').addEventListener('click', () => {
    if (!clearArmed) { clearArmed = true; $('clearFav').textContent = T[lang].confirmClear; return; }
    clearArmed = false; favs.clear(); store.set('favs', []);
    $('clearFav').textContent = T[lang].clear; search();
  });

  document.querySelectorAll('[data-spot]').forEach(b => b.addEventListener('click', () => {
    spotMode = b.dataset.spot; renderSpot(); search();
  }));
  $('spotFile').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    spotMsg = T[lang].reading; renderSpot();
    new Promise((ok, fail) => {
      const fr = new FileReader();
      fr.onload = () => ok(fr.result); fr.onerror = fail;
      fr.readAsText(f);
    }).then(text => {
      const tracks = BouaMatch.readTracks(text);
      if (!tracks.length) throw new Error('empty');
      const r = BouaMatch.match(tracks, songs);
      spot = { total: r.total, matched: r.matched.map(x => x.code + x.cat), artists: [...r.artists] };
      store.set('spot', spot);
      spotMsg = ''; spotMode = 'liked'; guideOpen = false;
      computeSpot(); renderSpot(); search();
    }).catch(() => { spotMsg = T[lang].badFile; renderSpot(); });
  });
  $('spotCta').addEventListener('click', () => {
    const tab = document.querySelector('[data-filter="spot"]');
    tab.click();
    tab.scrollIntoView({ block: 'nearest', inline: 'center' });
    window.scrollTo(0, 0);
  });
  $('showGuide').addEventListener('click', () => { guideOpen = !guideOpen; renderSpot(); });
  $('spotClear').addEventListener('click', () => {
    spot = null; store.set('spot', null); computeSpot(); renderSpot(); search();
  });

  $('status').textContent = T[lang].loading;
  applyLang();
  fetch('data/songs.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      songs = data.songs.map(([code, title, artist, cat]) =>
        ({ code, title, artist, cat, _k: ` ${norm(`${code} ${title} ${artist}`)}` }));
      computeSpot();
      renderSpot();
      search();
    })
    .catch(() => { $('status').textContent = T[lang].error; });
})();
