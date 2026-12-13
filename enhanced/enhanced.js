'use strict';
/*
 * JMediaBox Enhanced Menu: a web copy of the jmediabox Kodi home screen.
 * It talks to Kodi's JSON-RPC API on the same origin (served by Kodi as the
 * webinterface.jmediabox add-on), so there is no CORS or mixed-content issue.
 * Opened from GitHub Pages (https), it runs as a preview with sample data,
 * because browsers block https pages from calling a plain-http Kodi.
 */
(() => {
  const JC = 'plugin://plugin.video.jellycon/?';
  const FIELDS = 'DateCreated%252CEpisodeCount%252CSeasonCount%252CPath%252CGenres%252CStudios%252CEtag%252CTaglines%252CSortName%252CRecursiveItemCount%252CChildCount%252CProductionYear%252CMediaStreams%252COverview';
  const widget = type => JC + 'mode=WIDGET_CONTENT&type=' + type;
  const genre = (types, g, sort, media) => JC + 'url=/Users/%7Buserid%7D/Items%3FIncludeItemTypes%3D' + types +
    '%26Recursive%3DTrue' + (g ? '%26Genres%3D' + g : '') + '%26SortBy%3D' + sort +
    '%26Limit%3D25%26Fields%3D' + FIELDS + '%26ImageTypeLimit%3D1%26format%3Djson&mode=GET_CONTENT&media_type=' + media;

  // Same rows, in the same order, as the TV home screen (gen_home.py ROWS).
  const ROWS = [
    {id: 9101, title: 'Continue watching movies', path: widget('inprogress_movies'), style: 'poster'},
    {id: 9102, title: 'Keep watching shows', path: widget('inprogress_episodes'), style: 'episode'},
    {id: 9103, title: 'Next up', path: widget('nextup_episodes'), style: 'episode'},
    {id: 9110, title: 'On now: your recent channels', pvr: true, style: 'channel'},
    {id: 9104, title: 'Recently added movies', path: widget('recent_movies'), style: 'poster'},
    {id: 9105, title: 'Recently added episodes', path: widget('recent_episodes'), style: 'episode'},
    {id: 9106, title: 'Recently added TV shows', path: widget('recent_tvshows'), style: 'poster'},
    {id: 9111, title: 'Comedy movies', path: genre('Movie', 'Comedy', 'Random', 'movies'), style: 'poster'},
    {id: 9112, title: 'Horror movies', path: genre('Movie', 'Horror', 'Random', 'movies'), style: 'poster'},
    {id: 9113, title: 'Thrillers', path: genre('Movie', 'Thriller', 'Random', 'movies'), style: 'poster'},
    {id: 9114, title: 'Animated shows', path: genre('Series', 'Animation', 'SortName', 'tvshows'), style: 'poster'},
    {id: 9115, title: 'Recently watched', path: JC + 'url=/Users/%7Buserid%7D/Items%3FIncludeItemTypes%3DMovie%252CEpisode%26Recursive%3DTrue%26Filters%3DIsPlayed%26SortBy%3DDatePlayed%26SortOrder%3DDescending%26Limit%3D25%26Fields%3D' + FIELDS + '%26ImageTypeLimit%3D1%26format%3Djson&mode=GET_CONTENT&media_type=movies', style: 'poster'},
    {id: 9107, title: 'Streaming services', path: 'plugin://plugin.video.jmediabox/?page=streaming', style: 'wide'},
    {id: 9108, title: 'Live TV', path: 'plugin://plugin.video.jmediabox/?page=live-tv', style: 'wide'},
    {id: 9109, title: 'Random picks', path: widget('random_movies'), style: 'poster'}
  ];
  // Library search through Jellyfin's SearchTerm, listed by JellyCon like the rows above.
  const searchPath = (type, q) => JC + 'url=/Users/%7Buserid%7D/Items%3FSearchTerm%3D' +
    encodeURIComponent(encodeURIComponent(q)) + '%26IncludeItemTypes%3D' + type + '%26Recursive%3DTrue%26Limit%3D25%26Fields%3D' +
    FIELDS + '%26ImageTypeLimit%3D1%26format%3Djson&mode=GET_CONTENT&media_type=' +
    {Movie: 'movies', Series: 'tvshows', Episode: 'episodes'}[type];
  const LIBRARY = {
    movies: JC + 'url=/Users/%7Buserid%7D/Items%3FIncludeItemTypes%3DMovie%26CollapseBoxSetItems%3DTrue%26GroupItemsIntoCollections%3DTrue%26Recursive%3DTrue%26IsMissing%3DFalse%26SortBy%3DSortName%26Fields%3D' + FIELDS + '%26ImageTypeLimit%3D1%26ParentId%3Df137a2dd21bbc1b99aa5c0f6bf02a805%26format%3Djson&mode=GET_CONTENT&media_type=movies',
    shows: JC + 'url=/Users/%7Buserid%7D/Items%3FFields%3D' + FIELDS + '%26ImageTypeLimit%3D1%26IsMissing%3DFalse%26IncludeItemTypes%3DSeries%26Recursive%3DTrue%26SortBy%3DSortName%26ParentId%3D767bffe4f11c93ef34b805451a696a4e%26format%3Djson&mode=GET_CONTENT&media_type=tvshows',
    streaming: 'plugin://plugin.video.jmediabox/?page=streaming'
  };
  const CARDS = [
    {id: 'movies', label: 'Movies', sub: 'Your films', go: '#browse/movies'},
    {id: 'shows', label: 'TV Shows', sub: 'Series, episodes', go: '#browse/shows'},
    {id: 'channels', label: 'TV Channels', sub: 'Live TV, guide', go: '#channels'},
    {id: 'streaming', label: 'Streaming', sub: 'Your services', go: '#browse/streaming'},
    {id: 'games', label: 'Games', sub: 'Retro games', go: '#games'},
    {id: 'favorites', label: 'Favorites', sub: 'Your picks', go: '#favorites'},
    {id: 'search', label: 'Search', sub: 'Genres, library, streams', go: '#search'},
    {id: 'remote', label: 'Remote', sub: 'Control the TV', go: '#remote'},
    {id: 'power', label: 'Power', sub: 'Shut down safely', go: '#power'}
  ];
  const FILE_PROPS = ['title', 'art', 'thumbnail', 'fanart', 'file', 'plot', 'year', 'genre', 'runtime', 'rating', 'mpaa',
    'showtitle', 'season', 'episode', 'resume', 'playcount'];
  const CHANNEL_PROPS = ['uniqueid', 'clientid', 'thumbnail', 'channelnumber', 'broadcastnow', 'broadcastnext', 'lastplayed', 'hidden', 'locked'];
  const KODI_PORT = '8080';
  const DEVICES = {la: '100.101.134.87', original: '100.120.53.67'};

  const params = new URLSearchParams(location.search);
  const remoteBase = (params.get('kodi') || '').replace(/\/+$/, '');
  const live = !params.has('demo') && (remoteBase !== '' || location.protocol === 'http:');
  const endpoint = (remoteBase || '') + '/jsonrpc';
  const $ = id => document.getElementById(id);
  const view = $('view');
  const tvStyle = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const autofocus = node => { if (tvStyle && node) node.focus({preventScroll: true}); };
  let rpcId = 0;
  let channelsCache = null;
  let navToken = 0;

  // ---------- Kodi JSON-RPC ----------
  async function rpc(method, args) {
    if (!live) return window.DemoKodi.call(method, args || {});
    const res = await fetch(endpoint, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'include',
      body: JSON.stringify({jsonrpc: '2.0', id: ++rpcId, method, params: args || {}})
    });
    if (res.status === 401) throw new Error('Kodi asked for its web server login. Reload the page and sign in.');
    if (!res.ok) throw new Error('Kodi answered ' + res.status);
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || 'Kodi error');
    return data.result;
  }
  function image(url) {
    if (!url) return '';
    if (!live) return url;
    if (url.startsWith('image://')) return (remoteBase || '') + '/image/' + encodeURIComponent(url);
    if (/^(https?:\/\/|data:)/.test(url)) return url;
    return (remoteBase || '') + '/image/' + encodeURIComponent('image://' + encodeURIComponent(url) + '/');
  }
  const art = (item, ...keys) => {
    for (const k of keys) {
      const v = k === 'thumbnail' ? item.thumbnail : k === 'fanart' ? (item.fanart || (item.art || {}).fanart) : (item.art || {})[k];
      if (v) return image(v);
    }
    return '';
  };
  // ---------- Speed: Kodi runs each JellyCon list as a Python add-on call (~1s each on the Pi).
  // Fired all at once, 15 rows take ~17s and finish together; two at a time, top rows show in ~1s.
  const MAX_PARALLEL = 2;
  const waiting = [];
  let running = 0;
  function queued(fn) {
    return new Promise((resolve, reject) => {
      waiting.push({fn, resolve, reject});
      pump();
    });
  }
  function pump() {
    while (running < MAX_PARALLEL && waiting.length) {
      const job = waiting.shift();
      running++;
      job.fn().then(job.resolve, job.reject).finally(() => { running--; pump(); });
    }
  }
  // Last answer per list, kept in this browser so a return visit paints at once; it is refreshed right after.
  const CACHE_PREFIX = 'jmb-list:' + location.host + ':';
  function cacheGet(path) {
    try { const v = JSON.parse(localStorage.getItem(CACHE_PREFIX + path)); return v && Array.isArray(v.items) ? v.items : null; } catch { return null; }
  }
  function cachePut(path, items) {
    try { localStorage.setItem(CACHE_PREFIX + path, JSON.stringify({at: Date.now(), items})); } catch { /* storage full or blocked */ }
  }
  async function directory(path, limit) {
    const args = {directory: path, media: 'video', properties: FILE_PROPS};
    if (limit) args.limits = {start: 0, end: limit};
    const r = await rpc('Files.GetDirectory', args);
    return (r && r.files) || [];
  }
  // Channel groups from the playlists (genres such as Comedy, News, Sports), A-Z, without the catch-all group.
  let groupsCache = null;
  async function channelGroups() {
    if (groupsCache && Date.now() - groupsCache.at < 600000) return groupsCache.list;
    const r = await rpc('PVR.GetChannelGroups', {channeltype: 'tv'});
    const list = ((r && r.channelgroups) || []).filter(g => !/^all channels$/i.test(g.label) && g.channelgroupid !== 'alltv')
      .sort((a, b) => a.label.localeCompare(b.label, undefined, {sensitivity: 'base'}));
    groupsCache = {at: Date.now(), list};
    return list;
  }
  async function channels(force) {
    if (channelsCache && !force && Date.now() - channelsCache.at < 60000) return channelsCache.list;
    const r = await rpc('PVR.GetChannels', {channelgroupid: 'alltv', properties: CHANNEL_PROPS});
    const list = ((r && r.channels) || []).filter(c => !c.hidden && !c.locked);
    channelsCache = {at: Date.now(), list};
    return list;
  }

  // ---------- Small helpers ----------
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  let toastTimer;
  function toast(text, error) {
    const t = $('toast');
    clearTimeout(toastTimer);
    t.textContent = text;
    t.classList.toggle('error', !!error);
    t.classList.add('visible');
    toastTimer = setTimeout(() => t.classList.remove('visible'), 3400);
  }
  const pad = n => String(n).padStart(2, '0');
  const minutes = s => s ? Math.round(s / 60) + ' min' : '';
  // JellyCon puts the episode count in "episode" on shows and seasons, so trust the type first.
  // A folder is never an episode: JellyCon lists some shows' seasons (Seinfeld) as type "unknown" with an episode count and show title,
  // which made the menu offer "Play on TV" for a season folder, and that plays nothing.
  const isEpisode = it => it.type === 'episode' || (it.filetype !== 'directory' && it.type !== 'tvshow' && it.type !== 'season' && it.type !== 'movie' && it.episode > 0 && !!it.showtitle);
  // JellyCon season folders: .../Shows/<series>/Episodes?...seasonId=<season>... ("All" has no seasonId).
  function seasonOf(path) {
    if (!/^plugin:\/\/plugin\.video\.jellycon\//.test(path || '')) return null;
    let s = String(path);
    for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(s); i++) { try { s = decodeURIComponent(s); } catch { break; } }
    const m = /\/Shows\/([0-9a-f]{32})\/Episodes\?/i.exec(s);
    if (!m) return null;
    const season = /[?&]seasonId=([0-9a-f]{32})/i.exec(s);
    return {series: m[1], season: season ? season[1] : ''};
  }
  // jmediabox "?go=N" items run a Kodi command (launch an add-on, open a TV window), so they have no folder to list.
  const isLauncher = it => !it.__channel && !it.__fav && /^plugin:\/\/plugin\.video\.jmediabox\/.*[?&]go=\d/.test(it.file || '');
  // Kodi label tags such as [B]Live TV[/B] or [COLOR red]x[/COLOR].
  const clean = s => String(s || '').replace(/\[\/?(B|I|LIGHT|UPPERCASE|LOWERCASE|CAPITALIZE|CR|COLOR[^\]]*)\]/gi, '').trim();

  // ---------- Streaming add-ons: browse, search and pick on the phone; only the final pick goes to the TV ----------
  const addonId = path => (/^plugin:\/\/([^/?]+)/.exec(path || '') || [])[1] || '';
  const POV = 'plugin://plugin.video.pov/';
  const SEREN = 'plugin://plugin.video.seren/';
  // What each jmediabox launcher opens on the TV (pages.json), so the phone can list the same menu.
  // A '#' value is a page of this menu. Launchers left out (Spelunkr, Recordings, HDHomeRun…) only work on the TV.
  const LAUNCHERS = {
    'seren': SEREN, 'seren movies': SEREN + '?action=moviesHome', 'seren tv shows': SEREN + '?action=showsHome',
    'pov': POV, 'jacktook': 'plugin://plugin.video.jacktook/', 'stream movies': POV + '?mode=navigator.main&action=MovieList', 'stream tv shows': POV + '?mode=navigator.main&action=TVShowList',
    'streaming search': '#find/plugin.video.pov',
    'tubi': 'plugin://plugin.video.tubitv/', 'tubitv': 'plugin://plugin.video.tubitv/',
    'debrid cloud': 'plugin://plugin.video.realizerx/?action=rdNavigator', 'realizer (py3)': 'plugin://plugin.video.realizerx/',
    'youtube': 'plugin://plugin.video.youtube/', 'tmdb helper': 'plugin://plugin.video.themoviedb.helper/',
    'samsung tv plus': 'plugin://slyguy.samsung.tv.plus/',
    'pbs live': 'plugin://slyguy.pbs.live/', 'plex live': 'plugin://slyguy.plex.live/',
    'comet tv live': 'plugin://plugin.video.comettv/', 'shout factory tv': 'plugin://plugin.video.shoutfactorytv/',
    'tv mix': 'plugin://plugin.video.tv.mix/',
    'three stooges tv': 'plugin://plugin.video.three.stooges.tv/', 'beverly hillbillies tv': 'plugin://plugin.video.beverly.hillbillies/',
    'archive tv channels': 'plugin://plugin.video.archive.channels/',
    'program guide': '#channels', 'all channels': '#channels', 'live tv guide (home)': '#channels'
  };
  const launcherTarget = it => LAUNCHERS[clean(it.label || it.title).toLowerCase().replace(/\s*\(disabled\)$/, '')] || '';
  // The TV's home shortcuts start these through the VPN switch (service.local.vpn.favourites), so playback from here does too.
  const VPN_ADDONS = new Set(['plugin.video.seren', 'plugin.video.pov', 'plugin.video.jacktook', 'plugin.video.tubitv', 'plugin.video.realizerx']);
  const q1 = q => encodeURIComponent(q);
  // Searches that take the words in the address, so the TV keyboard never opens.
  const FINDERS = {
    'plugin.video.cinehd': {name: 'CINEHD', kinds: [{title: 'CINEHD movies and TV shows', path: q => 'plugin://plugin.video.cinehd/?mode=search&query=' + q1(q)}]},
    'plugin.video.pov': {name: 'POV', kinds: [
      {title: 'POV movies', path: q => POV + '?mode=build_movie_list&action=tmdb_movies_search&query=' + q1(q)},
      {title: 'POV TV shows', path: q => POV + '?mode=build_tvshow_list&action=tmdb_tv_search&query=' + q1(q)}]},
    'plugin.video.seren': {name: 'Seren', kinds: [
      {title: 'Seren movies', path: q => SEREN + '?action=moviesSearchResults&actionArgs=' + q1(q)},
      {title: 'Seren TV shows', path: q => SEREN + '?action=showsSearchResults&actionArgs=' + q1(q)}]},
    'plugin.video.jmedia.mastersearch': {name: 'Master Search', kinds: [
      {title: 'Seren, POV and Spelunkr', path: q => 'plugin://plugin.video.jmedia.mastersearch/?mode=search&q=' + q1(q)}]}
  };
  // Streaming rows added to the Search page (each takes about a second on the box).
  const STREAM_SEARCH = [FINDERS['plugin.video.cinehd'].kinds[0], ...FINDERS['plugin.video.pov'].kinds];
  const qParam = (path, name) => { const m = new RegExp('[?&]' + name + '=([^&]*)').exec(path); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; };
  // Entries that would pop up the keyboard on the TV. Returns {id, q} for a phone search, {tv: true} for TV only, or null.
  function keyboardEntry(it) {
    const f = it.file || '';
    const id = addonId(f);
    if (!f.startsWith('plugin://') || id === 'plugin.video.jellycon') return null;
    if (id === 'plugin.video.cinehd' && /[?&]mode=search(&|$)/.test(f) && !qParam(f, 'query')) return {id};
    if (id === 'plugin.video.jmedia.mastersearch' && /[?&]mode=search(&|$)/.test(f) && !qParam(f, 'q')) return {id};
    if (id === 'plugin.video.pov' && /[?&]mode=(get_search_term|navigator\.search)(&|$)/.test(f)) {
      return /search_type=(people|tmdb_collections|easynews)/.test(f) ? {tv: true} : {id, q: qParam(f, 'query')};
    }
    if (id === 'plugin.video.seren' && /[?&]action=(movies|shows)Search(&|$)/.test(f)) return {id, q: qParam(f, 'actionArgs')};
    if (id === 'plugin.video.jacktook' && /[?&]action=search_direct(&|$)/.test(f)) return {tv: true};
    if (/^slyguy\./.test(id) && /[?&]_=search(&|$)/.test(f) && !qParam(f, 'query')) return {tv: true};
    if (id === 'plugin.video.youtube' && /\/search\/input/.test(f)) return {tv: true};
    // Master Search checks sources in its own window on the TV.
    if (id === 'plugin.video.jmedia.mastersearch' && /[?&]mode=sources(&|$)/.test(f)) return {tv: true, run: true};
    const label = clean(it.label);
    // Other add-ons' search entries ask on the TV; Jacktook and YouTube search menus are plain folders.
    if (/^(new\s+)?search\b/i.test(label) && !FINDERS[id] && (it.filetype === 'file' || !/^plugin\.video\.(jacktook|youtube)$/.test(id))) return {tv: true};
    // Channel add-ons (TV Mix, Three Stooges TV…) start or stop playback from folder entries such as "Play …" or "Start TV Mix".
    if (it.filetype === 'directory' && /^(play|start|stop)\b/i.test(label)) return {tv: true, action: true};
    return null;
  }
  const b64url = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_');
  // Runs a Kodi command the way the TV's home shortcuts do: through the VPN switch for VPN add-ons.
  async function tvCommand(builtin, path) {
    if (VPN_ADDONS.has(addonId(path))) {
      // jmb-vpnweb: ExecuteAddon on the VPN switch opens its plugin folder (it is also a video plugin), so go through the tools script.
      await rpc('Addons.ExecuteAddon', {addonid: 'script.jmediabox.tools', params: ['vpn', b64url(builtin)]});
      return true;
    }
    return false;
  }

  // ---------- Favorites: Kodi's own favourites, shared with the TV's Favorites card and row ----------
  // Favourites.AddFavourite toggles on Kodi 21: the same path again removes it.
  let favCache = null;
  let pvrClients = null;
  async function favorites(force) {
    if (favCache && !force) return favCache;
    const r = await rpc('Favourites.GetFavourites', {properties: ['path', 'window', 'windowparameter', 'thumbnail']});
    favCache = (r && r.favourites) || [];
    return favCache;
  }
  async function channelPath(ch) {
    // Same form Kodi logs when it tunes a channel: pvr://channels/tv/<group>@-1/<instance>@<addon>_<uniqueid>.pvr
    // The number is the add-on's instance id, not its PVR client id: with two IPTV Simple instances
    // (client 2 = instance 1, client 3 = instance 2) the client id points at the wrong channel list.
    if (!pvrClients) {
      const r = await rpc('PVR.GetClients');
      pvrClients = Object.fromEntries(((r && r.clients) || []).map(c => [c.clientid, c]));
    }
    const d = await rpc('PVR.GetChannelDetails', {channelid: ch.channelid, properties: ['clientid', 'uniqueid']});
    const det = (d && d.channeldetails) || {};
    const client = pvrClients[det.clientid];
    if (!client || det.uniqueid == null) throw new Error('This channel cannot be saved as a favorite');
    const instance = client.instanceid != null ? client.instanceid : det.clientid;
    return 'pvr://channels/tv/All%20channels@-1/' + instance + '@' + client.addonid + '_' + det.uniqueid + '.pvr';
  }
  const rawArt = (it, ...keys) => { for (const k of keys) { const v = k === 'thumbnail' ? it.thumbnail : (it.art || {})[k]; if (v) return v; } return ''; };
  async function favSpec(it) {
    if (it.__fav) return it.__spec;
    if (it.__channel) return {title: it.label, type: 'media', path: await channelPath(it), thumbnail: it.thumbnail || ''};
    let title = line1(it);
    if (isEpisode(it)) title = it.showtitle + ' S' + pad(it.season) + 'E' + pad(it.episode) + ' - ' + (it.title || it.label);
    else if (it.type === 'movie' && it.year) title += ' (' + it.year + ')';
    const thumbnail = rawArt(it, 'poster', 'tvshow.poster', 'thumb', 'thumbnail', 'icon');
    if (it.filetype === 'directory') return {title, type: 'window', window: 'videos', windowparameter: it.file, thumbnail};
    return {title, type: 'media', path: it.file, thumbnail};
  }
  const favKey = f => f.type === 'window' ? 'w:' + f.windowparameter : 'p:' + (f.path || '');
  async function isFavorite(it) {
    if (it.__fav) return true;
    const spec = await favSpec(it);
    return (await favorites()).some(f => favKey(f) === favKey(spec));
  }
  // Adds or removes one favorite (Kodi toggles on the same path) and reports the new state.
  async function flipFavorite(it) {
    const spec = await favSpec(it);
    const before = (await favorites(true)).some(f => favKey(f) === favKey(spec));
    const params = {title: spec.title, type: spec.type};
    for (const k of ['path', 'window', 'windowparameter', 'thumbnail']) if (spec[k]) params[k] = spec[k];
    await rpc('Favourites.AddFavourite', params);
    const after = (await favorites(true)).some(f => favKey(f) === favKey(spec));
    toast(after === before ? 'Favorites unchanged' : after ? 'Added to favorites: ' + spec.title : 'Removed from favorites: ' + spec.title);
    return after;
  }
  async function toggleFavorite(it, button) {
    try {
      button.disabled = true;
      button.textContent = 'Saving…';
      const after = await flipFavorite(it);
      setStar(button, after);
      if (location.hash.startsWith('#favorites/') && !after) { closeSheet(); route(); }
    } catch (e) {
      toast('Could not change favorites: ' + e.message, true);
      isFavorite(it).then(on => setStar(button, !!on)).catch(() => setStar(button, false));
    } finally { button.disabled = false; }
  }
  async function removeFavorite(it, quiet) {
    if (!quiet && !window.confirm('Remove "' + it.title + '" from favorites?')) return false;
    try {
      const after = await flipFavorite(it);
      if (after) throw new Error('Kodi kept it');
      closeSheet();
      if (location.hash.startsWith('#favorites')) route();
      return true;
    } catch (e) { toast('Could not remove it: ' + e.message, true); return false; }
  }
  function setStar(button, on) {
    button.textContent = on ? '★ In favorites' : '☆ Add to favorites';
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function favItem(f) {
    return {__fav: true, __spec: f, label: f.title, title: f.title, type: 'unknown', filetype: f.type === 'window' ? 'directory' : 'file',
      file: f.path || f.windowparameter || '',
      // Skin icons such as DefaultTVShows.png don't load over the web, so show the title instead.
      art: {thumb: /^Default[\w.]*\.png$/.test(f.thumbnail || '') ? '' : (f.thumbnail || '')}};
  }
  async function openFavorite(it) {
    const f = it.__spec;
    try {
      if (f.type === 'media') await rpc('Player.Open', {item: {file: f.path}});
      else if (f.type === 'window') await rpc('GUI.ActivateWindow', {window: f.window || 'videos', parameters: f.windowparameter ? [f.windowparameter, 'return'] : []});
      else {
        // Scripts and add-on shortcuts can only be started from Kodi's own Favorites list.
        await rpc('GUI.ActivateWindow', {window: 'favouritesbrowser'}).catch(() => rpc('GUI.ActivateWindow', {window: 'favourites'}));
        toast('Opened Favorites on the TV. Pick "' + f.title + '" there.');
        closeSheet();
        return;
      }
      toast((f.type === 'media' ? 'Playing on the TV: ' : 'Opened on the TV: ') + f.title);
      closeSheet();
      if (f.type === 'media') setTimeout(pollNow, 1500);
    } catch (e) { toast('Could not open it on the TV: ' + e.message, true); }
  }
  // ---------- Station logos: search public logo collections and save the pick as the favorite's picture ----------
  // Kodi can't draw SVG, so only PNG/JPG pictures are offered.
  const logoNorm = s => String(s || '').toLowerCase().replace(/\+/g, 'plus').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  const LOGO_STOP = new Set(['tv', 'channel', 'network', 'live', 'the']);
  const logoWords = s => String(s || '').toLowerCase().replace(/\+/g, ' plus').replace(/&/g, ' and ').replace(/'/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !LOGO_STOP.has(w));
  // A shorter name to try when the full one finds nothing: "Conan O'Brien TV" -> "Conan O'Brien"
  const looserName = q => q.split(/\s+/).filter(w => !LOGO_STOP.has(w.toLowerCase())).join(' ');
  // "55.4 MeTV+" -> "MeTV+", "Cinemax (United States) West (720p)" -> "Cinemax"
  const stationName = t => String(t || '').replace(/^\s*\d+(\.\d+)?\s+/, '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(east|west|hd|sd|1080p|720p)\b/gi, ' ').replace(/\s+/g, ' ').trim() || String(t || '').trim();
  const rasterLogo = u => /^https?:\/\//.test(u || '') && !/\.svg(\?|#|$)/i.test(u);
  let iptvLogoData = null, tvLogoTree = null;
  async function getJson(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(new URL(url).host + ' answered ' + r.status);
    return r.json();
  }
  function nameScore(q, names) {
    const qn = logoNorm(q), qw = logoWords(q);
    let best = 0;
    for (const n of names) {
      const nn = logoNorm(n);
      if (!nn || !qn) continue;
      let s = 0;
      if (nn === qn) s = 100;
      else if (nn.startsWith(qn) || (qn.startsWith(nn) && nn.length >= 4 && nn.length >= qn.length * 0.6)) s = 60;
      else if (nn.includes(qn)) s = 40;
      else if (qw.length && qw.every(w => nn.includes(w))) s = 25;
      best = Math.max(best, s);
    }
    return best;
  }
  // iptv-org's open channel database: names, alternate names and logos for ~40,000 channels.
  async function searchIptvOrg(q) {
    if (!iptvLogoData) {
      iptvLogoData = Promise.all([getJson('https://iptv-org.github.io/api/channels.json'), getJson('https://iptv-org.github.io/api/logos.json')])
        .then(([channels, logos]) => {
          const byId = new Map();
          for (const l of logos) if (rasterLogo(l.url) && l.format !== 'SVG') (byId.get(l.channel) || byId.set(l.channel, []).get(l.channel)).push(l);
          return {channels: channels.filter(c => byId.has(c.id) && !c.is_nsfw), byId};
        });
      iptvLogoData.catch(() => { iptvLogoData = null; });
    }
    const {channels, byId} = await iptvLogoData;
    const hits = [];
    for (const c of channels) {
      let s = nameScore(q, [c.name, ...(c.alt_names || [])]);
      if (!s) continue;
      if (c.country === 'US') s += 15;
      if (c.closed) s -= 30;
      hits.push({c, s});
    }
    hits.sort((a, b) => b.s - a.s);
    const out = [];
    for (const {c} of hits.slice(0, 16)) {
      const logos = byId.get(c.id).slice().sort((a, b) => (b.in_use - a.in_use) || ((b.width || 0) - (a.width || 0)));
      for (const l of logos.slice(0, 3)) out.push({url: l.url, label: c.name, sub: [c.country, l.width && l.height ? l.width + '×' + l.height : '', l.tags && l.tags.join(' ')].filter(Boolean).join('  •  ')});
    }
    return out;
  }
  // tv-logo/tv-logos on GitHub: clean PNG station logos sorted by country.
  async function searchTvLogos(q) {
    if (!tvLogoTree) {
      tvLogoTree = getJson('https://api.github.com/repos/tv-logo/tv-logos/git/trees/main?recursive=1')
        .then(t => (t.tree || []).map(f => f.path).filter(p => /^countries\/.+\.png$/i.test(p)));
      tvLogoTree.catch(() => { tvLogoTree = null; });
    }
    const paths = await tvLogoTree;
    const hits = [];
    for (const p of paths) {
      const parts = p.split('/');
      const base = parts[parts.length - 1].replace(/\.png$/i, '').replace(/-[a-z]{2}$/i, '');
      let s = nameScore(q, [base, base.replace(/-hd$/, '')]);
      if (!s) continue;
      if (parts[1] === 'united-states') s += 15;
      hits.push({p, s, name: base.replace(/-/g, ' '), country: parts[1].replace(/-/g, ' ')});
    }
    hits.sort((a, b) => b.s - a.s);
    return hits.slice(0, 24).map(h => ({url: 'https://raw.githubusercontent.com/tv-logo/tv-logos/main/' + h.p.split('/').map(encodeURIComponent).join('/'), label: h.name, sub: h.country}));
  }
  // Wikimedia Commons: most US networks have their logo there; Commons turns SVGs into PNGs for us.
  async function searchCommons(q) {
    const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=16' +
      '&gsrsearch=' + encodeURIComponent(q + ' logo') + '&prop=imageinfo&iiprop=url&iiurlwidth=500';
    const r = await getJson(url);
    const pages = Object.values((r.query || {}).pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
    return pages.map(p => ({url: (((p.imageinfo || [])[0] || {}).thumburl || '').replace(/\?utm_[^#]*$/, ''), label: p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''), sub: 'Wikimedia Commons'}))
      .filter(x => rasterLogo(x.url));
  }
  const LOGO_SOURCES = [
    {title: 'TV channel database (iptv-org)', run: searchIptvOrg},
    {title: 'Station logo collection (tv-logos)', run: searchTvLogos},
    {title: 'Wikimedia Commons', run: searchCommons}
  ];
  // Kodi has no "edit favorite", so the favorite is removed and added back with the new picture.
  // Favorites saved after it are re-added too, so the order on the TV stays the same
  // (all but script shortcuts, which Kodi can't take back through the web).
  async function setFavoriteThumb(spec, url) {
    const all = await favorites(true);
    const i = all.findIndex(f => favKey(f) === favKey(spec));
    if (i < 0) throw new Error('That favorite is gone');
    const redo = [all[i], ...all.slice(i + 1).filter(f => f.type === 'media' || (f.type === 'window' && f.windowparameter))];
    const params = f => { const p = {title: f.title, type: f.type}; for (const k of ['path', 'window', 'windowparameter', 'thumbnail']) if (f[k]) p[k] = f[k]; return p; };
    for (const f of redo) await rpc('Favourites.AddFavourite', params(f));
    const gone = await favorites(true);
    if (redo.some(f => gone.some(g => favKey(g) === favKey(f)))) throw new Error('Kodi kept the old one');
    const failed = [];
    for (const f of redo) {
      try { await rpc('Favourites.AddFavourite', params(f === all[i] ? Object.assign({}, f, {thumbnail: url}) : f)); } catch { failed.push(f.title); }
    }
    const after = await favorites(true);
    for (const f of redo) if (!after.some(g => favKey(g) === favKey(f)) && !failed.includes(f.title)) failed.push(f.title);
    if (failed.length) throw new Error('Kodi did not take back: ' + failed.join(', '));
  }
  async function renderLogo(path, query, token) {
    setHero('Find station logo', 'Loading…', '', '');
    const {head} = pageHead('Logo', false);
    head.querySelector('.back').textContent = '‹ TV Channel Favorites';
    view.replaceChildren(head);
    let spec;
    try { spec = (await favorites(true)).find(f => f.path === path); } catch (e) { setHero('Find station logo', 'Could not load favorites: ' + e.message, '', ''); return; }
    if (token !== navToken) return;
    if (!spec) { setHero('Find station logo', 'That favorite is no longer in the list', '', ''); return; }
    const q = query || stationName(spec.title);
    const current = favItem(spec).art.thumb;
    setHero(spec.title, 'Pick the right logo  •  it shows on the TV and here', '', '');
    const now = el('div', 'logo-now');
    const nowArt = el('div', 'logo-art');
    if (current) { const im = el('img'); im.alt = ''; im.src = image(current); nowArt.append(im); } else nowArt.append(el('span', 'fallback', 'No picture'));
    now.append(nowArt, el('div', 'logo-now-text', 'Now showing for “' + spec.title + '”'));
    const form = el('form', 'search-box');
    form.setAttribute('role', 'search');
    const input = el('input');
    input.type = 'search';
    input.placeholder = 'Station name, e.g. MeTV';
    input.setAttribute('aria-label', 'Search station logos');
    input.value = q;
    const submit = el('button', null, 'Search');
    submit.type = 'submit';
    form.append(input, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = input.value.trim().slice(0, 80);
      if (v) go('#logo/' + encodeURIComponent(path) + '/' + encodeURIComponent(v), true);
    });
    const link = el('form', 'search-box compact');
    const linkIn = el('input');
    linkIn.type = 'url';
    linkIn.placeholder = 'Or paste a picture link (PNG or JPG)';
    linkIn.setAttribute('aria-label', linkIn.placeholder);
    const linkGo = el('button', null, 'Use link');
    linkGo.type = 'submit';
    link.append(linkIn, linkGo);
    view.append(now, form, link);
    let busy = false;
    const pick = async (url, label) => {
      if (busy) return;
      if (!window.confirm('Use this logo for "' + spec.title + '"?' + (label ? '\n\n' + label : ''))) return;
      busy = true;
      toast('Saving the logo…');
      try {
        await setFavoriteThumb(spec, url);
        toast('New logo saved for ' + spec.title);
        go('#favorites/channels');
      } catch (e) { toast('Could not save the logo: ' + e.message, true); busy = false; }
    };
    link.addEventListener('submit', e => {
      e.preventDefault();
      const u = linkIn.value.trim();
      if (!rasterLogo(u)) { toast('Paste a full http(s) link to a PNG or JPG picture', true); return; }
      pick(u, u);
    });
    autofocus(input);
    let total = 0;
    await Promise.all(LOGO_SOURCES.map(src => {
      const s = el('section', 'row');
      const h = el('div', 'row-head');
      h.append(el('h2', null, src.title));
      const grid = el('div', 'grid wide logo-grid');
      grid.dataset.nav = 'grid';
      grid.append(el('p', 'empty', 'Searching…'));
      s.append(h, grid);
      view.append(s);
      const run = () => src.run(q).then(r => r.length || looserName(q) === q || !looserName(q) ? r : src.run(looserName(q)));
      return run().then(items => {
        if (token !== navToken) return;
        const seen = new Set();
        items = items.filter(x => !seen.has(x.url) && seen.add(x.url));
        total += items.length;
        if (!items.length) { grid.replaceChildren(el('p', 'empty', 'No matches for “' + q + '”.')); return; }
        grid.replaceChildren(...items.map(x => {
          const b = el('button', 'tile wide logo-pick');
          b.type = 'button';
          const a = el('div', 'art');
          const im = el('img');
          im.alt = '';
          im.loading = 'lazy';
          im.referrerPolicy = 'no-referrer';
          im.src = x.url;
          im.addEventListener('error', () => b.remove());
          a.append(im);
          b.append(a, el('div', 't1', x.label), el('div', 't2', x.sub || ''));
          b.setAttribute('aria-label', x.label + (x.sub ? ', ' + x.sub : ''));
          b.addEventListener('click', () => pick(x.url, x.label + (x.sub ? '  •  ' + x.sub : '')));
          return b;
        }));
      }).catch(e => { if (token === navToken) grid.replaceChildren(el('p', 'empty', 'This source is unavailable right now: ' + e.message)); });
    }));
    if (token === navToken) setHero(spec.title, total ? 'Tap the right logo to use it  •  search: ' + q : 'No logos found for “' + q + '”. Try a shorter name.', '', '');
  }

  function line1(it) { return clean(it.showtitle && isEpisode(it) ? it.showtitle : (it.title || it.label || '')); }
  function line2(it) {
    if (isEpisode(it)) return ['S' + (it.season >= 0 ? it.season : '') + 'E' + it.episode, it.title || it.label].filter(Boolean).join('  •  ');
    return [it.year || '', minutes(it.runtime)].filter(Boolean).join('  •  ');
  }
  function meta(it) {
    const g = Array.isArray(it.genre) ? it.genre.join(', ') : it.genre;
    return [it.year || '', g, minutes(it.runtime), it.rating ? '★ ' + Number(it.rating).toFixed(1) : ''].filter(Boolean).join('  •  ');
  }
  function setHero(title, sub, plot, backdrop) {
    $('hero-title').textContent = title || '';
    $('hero-meta').textContent = sub || '';
    $('hero-plot').textContent = plot || '';
    $('backdrop').style.backgroundImage = backdrop ? 'url("' + backdrop.replace(/"/g, '%22') + '")' : '';
  }
  function heroItem(it) {
    if (it.__channel) {
      const now = it.broadcastnow || {};
      return setHero(it.label, now.title ? 'Now: ' + now.title : 'Live TV', now.plot || '', '');
    }
    setHero(line1(it), isEpisode(it) ? line2(it) : meta(it), it.plot || '', art(it, 'fanart', 'tvshow.fanart'));
  }
  const homeHero = () => setHero('Home', 'Pick a section, or scroll down through your rows', '', '');

  // ---------- Tiles ----------
  function tile(it, style, onOpen) {
    const b = el('button', 'tile ' + style);
    b.type = 'button';
    const a = el('div', 'art');
    let pic = '';
    if (style === 'poster') pic = art(it, 'poster', 'tvshow.poster', 'thumb', 'thumbnail');
    else if (style === 'episode') pic = art(it, 'thumb', 'thumbnail', 'tvshow.fanart', 'fanart');
    else if (style === 'wide') pic = art(it, 'thumb', 'icon', 'thumbnail', 'poster');
    if (style === 'channel') {
      const logo = art(it, 'thumbnail');
      if (logo) { const i = el('img', 'logo'); i.alt = ''; i.loading = 'lazy'; i.src = logo; a.append(i); }
      a.append(el('div', 'chname', it.label));
      const now = it.broadcastnow;
      if (now && now.progresspercentage > 0) { const p = el('div', 'prog'); p.style.width = now.progresspercentage + '%'; a.append(p); }
    } else if (pic) {
      a.style.backgroundImage = 'url("' + pic.replace(/"/g, '%22') + '")';
    } else {
      a.append(el('div', 'fallback', clean(it.label || it.title)));
    }
    if (style === 'episode' && isEpisode(it)) a.append(el('div', 'badge', 'Season ' + it.season + '  •  Episode ' + it.episode));
    if (it.resume && it.resume.total > 0 && it.resume.position > 0) {
      const r = el('div', 'resume'); r.style.width = Math.min(100, 100 * it.resume.position / it.resume.total) + '%'; a.append(r);
    }
    b.append(a);
    if (style === 'channel') {
      const now = it.broadcastnow, next = it.broadcastnext;
      b.append(el('div', 't1', now && now.title ? 'Now: ' + now.title : (it.channelnumber ? 'Channel ' + it.channelnumber : 'Live')));
      b.append(el('div', 't2', next && next.title ? 'Next: ' + next.title : ''));
    } else if (style === 'wide') {
      b.append(el('div', 't1', clean(it.label || it.title)));
    } else {
      b.append(el('div', 't1', line1(it)));
      b.append(el('div', 't2', line2(it)));
    }
    b.setAttribute('aria-label', [style === 'channel' ? it.label : line1(it), b.querySelector('.t2') ? b.querySelector('.t2').textContent : ''].filter(Boolean).join(', '));
    b.addEventListener('focus', () => heroItem(it));
    b.addEventListener('mouseenter', () => heroItem(it));
    b.addEventListener('click', () => onOpen(it, style));
    return b;
  }

  // ---------- Actions ----------
  async function play(it) {
    try {
      await rpc('Playlist.Clear', {playlistid: 1}).catch(() => {});
      if (it.__channel) await rpc('Player.Open', {item: {channelid: it.channelid}});
      else if (!(await tvCommand('PlayMedia("' + it.file + '")', it.file))) await rpc('Player.Open', {item: {file: it.file}});
      toast((playable(it) ? 'Playing on the TV: ' : 'Opened on the TV: ') + (it.__channel ? it.label : line1(it)) +
        (addonId(it.file) && !/jellycon/.test(it.file) && !it.__channel ? '. Pick a source there if it asks.' : ''));
      closeSheet();
      setTimeout(pollNow, 1500);
    } catch (e) { toast('Could not start playback: ' + e.message, true); }
  }
  // Shuffle play a season (or the whole show). script.jmediabox.shuffle (jmb-noreplay) skips episodes already shuffled
  // until all have played, then starts over; without it, JellyCon's plain random shuffle.
  async function shufflePlay(id, what) {
    try {
      try {
        await rpc('Addons.ExecuteAddon', {addonid: 'script.jmediabox.shuffle', params: ['shuffle', id]});
      } catch {
        await rpc('Player.Open', {item: {file: JC + 'item_id=' + id + '&mode=PLAY&action=shuffle'}});
      }
      toast('Shuffling on the TV: ' + what + '. Episodes you have already shuffled are skipped.');
      closeSheet();
      setTimeout(pollNow, 2500);
    } catch (e) { toast('Could not start shuffle: ' + e.message, true); }
  }
  async function shuffleReset(seriesId, show) {
    try {
      await rpc('Addons.ExecuteAddon', {addonid: 'script.jmediabox.shuffle', params: ['reset', seriesId]});
      toast('Shuffle reset for ' + show + '. Every episode is back in.');
      closeSheet();
    } catch (e) { toast('Could not reset the shuffle: ' + e.message, true); }
  }
  function shuffleButton(info, what, label) {
    const b = el('button', 'action secondary shuffle', label || '🔀 Shuffle');
    b.type = 'button';
    b.addEventListener('click', () => shufflePlay(info.season || info.series, what));
    return b;
  }
  async function findStreams(it) {
    const show = isEpisode(it) ? (it.showtitle || '') : '';
    const args = ['jacktook', show ? '' : (it.title || it.label || ''), String(it.year || ''), show,
      show ? String(it.season) : '', show ? String(it.episode) : ''];
    try {
      await rpc('Addons.ExecuteAddon', {addonid: 'script.jmediabox.tools', params: args});
      toast('Stream search opened on the TV. Pick a source there or with Remote.');
      closeSheet();
    } catch (e) { toast('Could not open Jacktook: ' + e.message, true); }
  }
  async function jacktookQuery(q) {
    try {
      const path = 'plugin://plugin.video.jacktook/?action=search_direct&mode=direct&query=' + encodeURIComponent(q);
      if (!(await tvCommand('ActivateWindow(Videos,"' + path + '",return)', path))) await rpc('GUI.ActivateWindow', {window: 'videos', parameters: [path, 'return']});
      toast('Searching Jacktook on the TV for "' + q + '"');
    } catch (e) { toast('Could not open Jacktook: ' + e.message, true); }
  }
  async function openOnTv(it) {
    // Same as selecting the tile on the TV: folders open there, jmediabox launchers run their action.
    try {
      if (it.__run) await rpc('Files.GetDirectory', {directory: it.file, media: 'video'});
      else if (!(await tvCommand('ActivateWindow(Videos,"' + it.file + '",return)', it.file))) {
        await rpc('GUI.ActivateWindow', {window: 'videos', parameters: [it.file, 'return']});
      }
      toast('Opened on the TV: ' + clean(it.label || it.title));
      closeSheet();
    } catch (e) { toast('Could not open it on the TV: ' + e.message, true); }
  }
  // Plugin items that start playback (or an add-on action) rather than list a folder.
  const playable = it => it.__channel || it.type === 'movie' || isEpisode(it) || it.type === 'musicvideo' ||
    /^(plugin:\/\/plugin\.video\.jellycon|videodb|pvr|smb|nfs|https?):/.test(it.file || '') || /[?&](mode=(play|GV)|action=(getSources|play)|mode=play_media)/.test(it.file || '');
  function openItem(it, style) {
    if (it.__channel || it.__fav) return showSheet(it, style);
    const kb = keyboardEntry(it);
    if (kb && kb.id) return go('#find/' + encodeFind(kb.id, kb.q || ''));
    if (kb) return showSheet(Object.assign({}, it, {__tvOnly: true, __run: !!kb.run, __action: !!kb.action}), style);
    if (isLauncher(it)) {
      const target = launcherTarget(it);
      if (target.startsWith('#')) return go(target);
      if (target) return go('#dir/' + encodePath(target, clean(it.label), it.file));
      return showSheet(it, style);
    }
    // Seasons and plain folders open as a page, like on the TV; shows get a detail card first.
    if (it.filetype === 'directory' && !isEpisode(it) && it.type !== 'movie' && (it.type !== 'tvshow' || !it.plot)) {
      return go('#dir/' + encodePath(it.file, it.label || it.title));
    }
    showSheet(it, style);
  }
  // tv: the launcher that opens this folder on the TV (keeps its VPN and window choice).
  const encodePath = (path, title, tv) => encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(tv ? {p: path, t: title || '', tv} : {p: path, t: title || ''})))));
  const encodeFind = (id, q) => encodeURIComponent(id) + (q ? '/' + encodeURIComponent(q) : '');
  function decodePath(s) {
    try { return JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(s))))); } catch { return null; }
  }

  // ---------- Detail sheet ----------
  let lastFocus = null;
  function showSheet(it, style) {
    lastFocus = document.activeElement;
    const sheet = $('sheet');
    const artBox = $('sheet-art');
    const wide = style === 'episode' || style === 'channel' || style === 'wide';
    artBox.className = 'sheet-art' + (wide ? ' wide' : '');
    const pic = it.__channel ? art(it, 'thumbnail') : wide ? art(it, 'thumb', 'thumbnail', 'fanart') : art(it, 'poster', 'tvshow.poster', 'thumb', 'thumbnail');
    artBox.style.backgroundImage = pic ? 'url("' + pic.replace(/"/g, '%22') + '")' : '';
    artBox.style.backgroundSize = it.__channel ? 'contain' : 'cover';
    const actions = $('sheet-actions');
    actions.replaceChildren();
    const add = (label, fn, secondary) => {
      const b = el('button', 'action' + (secondary ? ' secondary' : ''), label);
      b.type = 'button';
      b.addEventListener('click', fn);
      actions.append(b);
      return b;
    };
    if (it.__fav) {
      $('sheet-title').textContent = it.title;
      $('sheet-meta').textContent = it.__spec.type === 'media' ? 'Favorite  •  plays on the TV' : 'Favorite  •  opens on the TV';
      $('sheet-plot').textContent = '';
      if (it.__now) {
        const n = it.__now.broadcastnow || {}, nx = it.__now.broadcastnext || {};
        $('sheet-meta').textContent = [n.title ? 'Now: ' + n.title : 'No guide info', nx.title ? 'Next: ' + nx.title : ''].filter(Boolean).join('   ');
        $('sheet-plot').textContent = n.plot || '';
      }
      artBox.style.backgroundSize = 'contain';
      add(it.__spec.type === 'media' ? 'Play on TV' : 'Open on TV', () => openFavorite(it));
    } else if (it.__tvOnly || isLauncher(it)) {
      $('sheet-title').textContent = clean(it.label || it.title);
      $('sheet-meta').textContent = it.__run ? 'Checks sources in a window on the TV' : it.__action ? 'Runs on the TV' :
        it.__tvOnly ? 'This one asks for input on the TV, so it opens there' : 'This service only runs on the TV';
      $('sheet-plot').textContent = it.plot || '';
      artBox.style.backgroundSize = 'contain';
      add(it.__run ? 'Check sources on TV' : it.__action ? clean(it.label).split(/\s[—-]\s/)[0] + ' on TV' : 'Open on TV', () => openOnTv(it));
    } else if (it.__channel) {
      const now = it.broadcastnow || {}, next = it.broadcastnext || {};
      $('sheet-title').textContent = it.label;
      $('sheet-meta').textContent = [now.title ? 'Now: ' + now.title : '', next.title ? 'Next: ' + next.title : ''].filter(Boolean).join('   ');
      $('sheet-plot').textContent = now.plot || '';
      add('Watch on TV', () => play(it));
    } else {
      $('sheet-title').textContent = line1(it);
      $('sheet-meta').textContent = isEpisode(it) ? line2(it) + (it.runtime ? '  •  ' + minutes(it.runtime) : '') : meta(it);
      $('sheet-plot').textContent = it.plot || '';
      const folder = it.filetype === 'directory' && !isEpisode(it) && it.type !== 'movie';
      if (folder) add(it.type === 'tvshow' || it.type === 'season' ? 'Open seasons' : 'Open', () => { closeSheet(); go('#dir/' + encodePath(it.file, line1(it))); });
      else {
        const resumable = it.resume && it.resume.position > 0;
        add(resumable ? 'Resume on TV' : playable(it) ? 'Play on TV' : 'Open on TV', () => play(it));
      }
      const series = folder && it.type === 'tvshow' && /plugin\.video\.jellycon/.test(it.file) ? /\/Shows\/([0-9a-f]{32})\//i.exec(it.file) : null;
      if (series) add('🔀 Shuffle all seasons', () => shufflePlay(series[1], line1(it) + ', all seasons'), true);
      if (series) add('↺ Reset shuffle', () => shuffleReset(series[1], line1(it)), true);
      if (it.type !== 'unknown' || it.year || isEpisode(it)) add('Find streams', () => findStreams(it), true);
    }
    if (it.__fav) {
      if (isChannelFav(it.__spec) && it.__spec.type === 'media') add('🖼 Find station logo', () => { closeSheet(); go('#logo/' + encodeURIComponent(it.__spec.path)); }, true);
      add('✕ Remove from favorites', () => removeFavorite(it), true);
    } else if (!isLauncher(it) && !it.__tvOnly) {
      const star = add('☆ Add to favorites', () => toggleFavorite(it, star), true);
      setStar(star, !!it.__fav);
      if (!it.__fav) isFavorite(it).then(on => { if (on != null && star.isConnected) setStar(star, on); }).catch(() => {});
    }
    add('Close', closeSheet, true);
    sheet.hidden = false;
    actions.firstChild.focus();
  }
  function closeSheet() {
    if ($('sheet').hidden) return;
    $('sheet').hidden = true;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  // ---------- Views ----------
  function rowSection(title, style) {
    const s = el('section', 'row');
    const head = el('div', 'row-head');
    head.append(el('h2', null, title));
    const count = el('span', 'count');
    head.append(count);
    const strip = el('div', 'strip loading');
    strip.dataset.nav = 'row';
    s.append(head, strip);
    return {s, strip, count, head, style};
  }
  function fill(r, items, onOpen) {
    r.strip.classList.remove('loading');
    r.strip.replaceChildren(...items.map(it => tile(it, r.style, onOpen)));
    r.count.textContent = items.length ? items.length + (items.length === 1 ? ' item' : ' items') : '';
  }

  async function renderHome(token) {
    homeHero();
    const cards = el('nav', 'cards');
    cards.dataset.nav = 'row';
    cards.setAttribute('aria-label', 'Sections');
    for (const c of CARDS) {
      const b = el('button', 'card');
      b.type = 'button';
      b.dataset.card = c.id;
      b.append(el('strong', null, c.label), el('span', null, c.sub));
      b.addEventListener('click', () => go(c.go));
      const hero = () => setHero(c.label, c.sub, '', '');
      b.addEventListener('focus', hero);
      b.addEventListener('mouseenter', hero);
      cards.append(b);
    }
    cards.addEventListener('mouseleave', () => { if (!cards.contains(document.activeElement)) homeHero(); });
    view.replaceChildren(cards);
    const hidden = hiddenRows();
    const favRow = rowSection('Your favorites', 'wide');
    view.append(favRow.s);
    favorites(true).then(list => {
      if (token !== navToken) return;
      if (!list.length) { favRow.s.remove(); return; }
      fill(favRow, list.map(favItem), openItem);
    }).catch(() => { if (token === navToken) favRow.s.remove(); });
    for (const row of ROWS) {
      if (hidden.has(row.id)) continue;
      const r = rowSection(row.title, row.style);
      view.append(r.s);
      const key = row.pvr ? 'pvr-recent' : row.path;
      const cached = cacheGet(key);
      let shown = '';
      if (cached && cached.length) { fill(r, cached, openItem); shown = JSON.stringify(cached); }
      const refresh = () => queued(() => token === navToken ? (row.pvr ? recentChannels() : directory(row.path, 25)) : Promise.resolve(null))
        .then(items => {
          if (!items || token !== navToken) return;
          cachePut(key, items);
          if (!items.length) { r.s.remove(); return; }
          // Don't swap tiles under the user's focus, or when nothing changed.
          if (JSON.stringify(items) === shown || r.strip.contains(document.activeElement)) return;
          fill(r, items, openItem);
        }).catch(() => { if (token === navToken && !shown) r.s.remove(); });
      // Rows load top-down as they come near the screen.
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
          if (entries.some(e => e.isIntersecting)) { io.disconnect(); refresh(); }
        }, {rootMargin: '900px 0px'});
        io.observe(r.s);
      } else refresh();
    }
    autofocus(cards.firstChild);
  }
  async function recentChannels() {
    // Only the first channels: the full list with guide data can be thousands of entries (megabytes).
    const r = await rpc('PVR.GetChannels', {channelgroupid: 'alltv', properties: CHANNEL_PROPS, limits: {start: 0, end: 60}});
    const list = ((r && r.channels) || []).filter(c => !c.hidden && !c.locked).map(c => Object.assign({__channel: true}, c));
    list.sort((a, b) => String(b.lastplayed || '').localeCompare(String(a.lastplayed || '')));
    return list.slice(0, 25);
  }
  function hiddenRows() {
    try { return new Set(JSON.parse(localStorage.getItem('jmb-hidden-rows') || '[]')); } catch { return new Set(); }
  }

  function pageHead(title, withFilter) {
    const head = el('div', 'page-head');
    const back = el('button', 'back', '‹ Home');
    back.type = 'button';
    back.addEventListener('click', () => history.length > 1 ? history.back() : go('#home'));
    head.append(back);
    let filter = null;
    if (withFilter) {
      filter = el('input', 'filter');
      filter.type = 'search';
      filter.placeholder = 'Filter ' + title.toLowerCase();
      filter.setAttribute('aria-label', 'Filter ' + title);
      head.append(filter);
    }
    return {head, filter};
  }
  // Tools above an add-on folder: search it here, or hand the folder to the TV.
  function folderTools(path, tvPath, title) {
    const id = addonId(path);
    if (!id || id === 'plugin.video.jellycon') return null;
    const bar = el('div', 'folder-tools');
    const finder = FINDERS[id];
    const streamingPage = /^plugin:\/\/plugin\.video\.jmediabox\/\?page=streaming$/.test(path);
    if (finder || streamingPage) {
      const form = el('form', 'search-box compact');
      form.setAttribute('role', 'search');
      const input = el('input');
      input.type = 'search';
      input.placeholder = streamingPage ? 'Search all streaming' : 'Search ' + finder.name;
      input.setAttribute('aria-label', input.placeholder);
      const submit = el('button', null, 'Search');
      submit.type = 'submit';
      form.append(input, submit);
      form.addEventListener('submit', e => {
        e.preventDefault();
        const q = input.value.trim().slice(0, 120);
        if (!q) return input.focus();
        go(streamingPage ? '#search/' + encodeURIComponent(q) : '#find/' + encodeFind(id, q));
      });
      bar.append(form);
    }
    const tv = el('button', 'action secondary', 'Open this on TV');
    tv.type = 'button';
    tv.addEventListener('click', () => openOnTv({file: tvPath || path, label: title}));
    bar.append(tv);
    return bar;
  }
  async function renderGrid(title, path, token, tvPath) {
    setHero(title, 'Loading…', '', '');
    const {head, filter} = pageHead(title, true);
    const grid = el('div', 'grid');
    grid.dataset.nav = 'grid';
    const tools = folderTools(path, tvPath, title);
    const advType = path === LIBRARY.movies ? 'movie' : path === LIBRARY.shows ? 'show' : '';
    if (advType) {
      const b = el('button', 'action secondary', 'Genre, year, rating…');
      b.type = 'button';
      b.addEventListener('click', () => go('#adv/type=' + advType));
      head.append(b);
    }
    view.replaceChildren(...[head, tools, grid].filter(Boolean));
    autofocus(head.querySelector('.back'));
    // An add-on that asks a question (a login, a choice) waits on the TV until someone answers it there.
    const slow = setTimeout(() => { if (token === navToken && !grid.children.length) setHero(title, 'Still loading… if the TV is asking something, answer it there or with Remote.', '', ''); }, 8000);
    let items;
    const cached = cacheGet(path);
    if (cached) {
      grid.classList.add(guessStyle(cached));
      grid.replaceChildren(...cached.map(it => tile(it, guessStyle(cached), openItem)));
      setHero(title, cached.length + ' items  •  refreshing…', '', '');
    }
    try { items = await queued(() => directory(path)).finally(() => clearTimeout(slow)); cachePut(path, items); grid.className = 'grid'; } catch (e) {
      if (token === navToken && cached) { setHero(title, cached.length + ' items (saved copy)', '', ''); return; }
      if (token === navToken) { setHero(title, 'Could not load: ' + e.message, '', ''); }
      return;
    }
    if (token !== navToken) return;
    addShuffle(head, grid, path, title, items);
    const style = guessStyle(items);
    grid.classList.add(style);
    const tiles = items.map(it => ({it, node: tile(it, style, openItem)}));
    grid.replaceChildren(...tiles.map(t => t.node));
    setHero(title, items.length + (items.length === 1 ? ' item' : ' items'), '', '');
    if (!items.length) grid.append(el('p', 'empty', 'Nothing here yet.'));
    filter.addEventListener('input', () => {
      const q = filter.value.trim().toLowerCase();
      for (const t of tiles) t.node.hidden = q !== '' && !(line1(t.it) + ' ' + (t.it.label || '')).toLowerCase().includes(q);
    });
    if (filter.value) filter.dispatchEvent(new Event('input'));
  }
  // Season page: one Shuffle button. Seasons page of a show: a Shuffle chip for each season plus all seasons.
  function addShuffle(head, grid, path, title, items) {
    for (const old of grid.parentNode ? grid.parentNode.querySelectorAll('.shuffle-bar') : []) old.remove();
    head.querySelectorAll('.shuffle').forEach(b => b.remove());
    const here = seasonOf(path);
    if (here && items.some(isEpisode)) {
      head.append(shuffleButton(here, title, here.season ? '🔀 Shuffle this season' : '🔀 Shuffle all episodes'));
      return;
    }
    const seasons = items.map(it => ({it, info: it.filetype === 'directory' ? seasonOf(it.file) : null})).filter(x => x.info);
    if (!seasons.length) return;
    const bar = el('div', 'shuffle-bar');
    bar.dataset.nav = 'row';
    bar.append(el('span', 'shuffle-label', '🔀 Shuffle'));
    for (const {it, info} of seasons) {
      const name = clean(it.label || it.title);
      const b = el('button', 'chip', info.season ? name.replace(/^Season\s+/i, 'Season ') : 'All seasons');
      b.type = 'button';
      b.setAttribute('aria-label', 'Shuffle ' + (info.season ? name : 'all seasons') + ' of ' + title);
      b.addEventListener('click', () => shufflePlay(info.season || info.series, title + (info.season ? ', ' + name : ', all seasons')));
      bar.append(b);
    }
    const reset = el('button', 'chip', '↺ Reset');
    reset.type = 'button';
    reset.setAttribute('aria-label', 'Reset the shuffle for ' + title + ' so every episode comes back');
    reset.addEventListener('click', () => shuffleReset(seasons[0].info.series, title));
    bar.append(reset);
    grid.before(bar);
  }
  function guessStyle(items) {
    const sample = items.slice(0, 10);
    if (sample.some(isEpisode)) return 'episode';
    if (sample.length && sample.every(it => isLauncher(it) || (it.type === 'unknown' && !it.year))) return 'wide';
    return 'poster';
  }

  async function renderChannels(token, startPicking, startGroup) {
    setHero('TV Channels', 'Loading the guide…', '', '');
    const {head, filter} = pageHead('Channels', true);
    // Pick mode: tapping a channel adds it to (or removes it from) TV Channel Favorites instead of tuning it.
    let picking = !!startPicking;
    const pick = el('button', 'action secondary pick-toggle');
    pick.type = 'button';
    head.append(pick);
    const grid = el('div', 'grid channel');
    grid.dataset.nav = 'grid';
    view.replaceChildren(head, grid);
    autofocus(head.querySelector('.back'));
    let favNames = new Set();
    const loadFavNames = async () => { favNames = new Set((await favorites(true)).filter(isChannelFav).map(f => f.title)); };
    const markTile = (node, it) => {
      const on = favNames.has(it.label);
      node.classList.toggle('is-fav', on);
      const star = node.querySelector('.fav-star');
      if (star) star.textContent = on ? '★' : '☆';
      node.setAttribute('aria-pressed', picking ? String(on) : 'false');
    };
    const showPickState = () => {
      grid.classList.toggle('picking', picking);
      pick.textContent = picking ? '✓ Done picking' : '☆ Pick favorites';
      pick.setAttribute('aria-pressed', String(picking));
      setHero('TV Channels', picking ? 'Tap channels to add or remove them from TV Channel Favorites  •  ' + favNames.size + ' picked'
        : (items ? items.length + ' channels  •  select one to watch on the TV' : 'Loading the guide…'), '', '');
      for (const n of grid.querySelectorAll('.tile')) markTile(n, n.__item);
    };
    pick.addEventListener('click', () => { picking = !picking; showPickState(); });
    const onTile = async (it, node) => {
      if (!picking) return openItem(it);
      node.disabled = true;
      node.classList.add('saving');
      try {
        await flipFavorite(it);
        await loadFavNames();
      } catch (e) { toast('Could not change favorites: ' + e.message, true); }
      finally { node.disabled = false; node.classList.remove('saving'); showPickState(); }
    };
    let items = null;
    let list;
    try { list = await channels(true); } catch (e) {
      if (token === navToken) setHero('TV Channels', 'Could not load channels: ' + e.message, '', '');
      return;
    }
    if (token !== navToken) return;
    items = list.map((c, i) => Object.assign({__channel: true, __i: i, __text: [c.label, (c.broadcastnow || {}).title, (c.broadcastnext || {}).title].join(' ').toLowerCase()}, c));
    const CH_SORTS = [['guide', 'Guide order'], ['number', 'Channel number'], ['name', 'Name A–Z'], ['name-desc', 'Name Z–A'], ['recent', 'Recently watched'], ['favs', 'Favorites first']];
    const sortItems = how => {
      const num = c => { const n = parseFloat(c.channelnumber); return isFinite(n) && n > 0 ? n : leadNumber(c.label); };
      const cmp = {
        number: (a, b) => (num(a) - num(b)) || byName(a.label, b.label),
        name: (a, b) => byName(a.label, b.label),
        'name-desc': (a, b) => byName(b.label, a.label),
        recent: (a, b) => String(b.lastplayed || '').localeCompare(String(a.lastplayed || '')) || a.__i - b.__i,
        favs: (a, b) => (favNames.has(b.label) - favNames.has(a.label)) || a.__i - b.__i
      }[how] || ((a, b) => a.__i - b.__i);
      items.sort(cmp);
    };
    const vc = viewControls('channels', CH_SORTS, grid, how => { sortItems(how); filter.dispatchEvent(new Event('input')); });
    head.insertBefore(vc.box, pick);
    // Genre: the playlist's channel groups (Comedy, News, Sports…). The guide itself has no usable genres (all "Other / Unknown").
    let groupIds = null, groupName = '';
    const genreWrap = el('label', 'view-pick');
    genreWrap.append(el('span', null, 'Genre'));
    const genreSel = el('select');
    genreSel.setAttribute('aria-label', 'Genre');
    const allOpt = el('option', null, 'All channels');
    allOpt.value = '';
    genreSel.append(allOpt);
    genreWrap.append(genreSel);
    vc.box.prepend(genreWrap);
    let savedGroup = startGroup || '';
    if (!startGroup) { try { savedGroup = localStorage.getItem('jmb-ch-genre') || ''; } catch { /* storage blocked */ } }
    const setGroup = async id => {
      try { localStorage.setItem('jmb-ch-genre', id); } catch { /* storage blocked */ }
      genreSel.value = id;
      if (!id) { groupIds = null; groupName = ''; filter.dispatchEvent(new Event('input')); return; }
      genreSel.disabled = true;
      try {
        const r = await rpc('PVR.GetChannels', {channelgroupid: +id, properties: ['hidden']});
        if (token !== navToken) return;
        groupIds = new Set(((r && r.channels) || []).map(c => c.channelid));
        groupName = genreSel.selectedOptions[0] ? genreSel.selectedOptions[0].textContent : '';
      } catch (e) { toast('Could not load that genre: ' + e.message, true); groupIds = null; groupName = ''; genreSel.value = ''; }
      finally { genreSel.disabled = false; }
      filter.dispatchEvent(new Event('input'));
    };
    genreSel.addEventListener('change', () => setGroup(genreSel.value));
    const loadGroups = () => channelGroups().then(groups => {
      if (token !== navToken) return;
      for (const g of groups) { const o = el('option', null, g.label); o.value = String(g.channelgroupid); genreSel.append(o); }
      if (savedGroup && groups.some(g => String(g.channelgroupid) === String(savedGroup))) setGroup(String(savedGroup));
    }).catch(() => { genreWrap.hidden = true; });
    await loadFavNames().catch(() => {});
    if (token !== navToken) return;
    sortItems(vc.state.sort);
    // Render in pages: a box can carry thousands of channels.
    const PAGE = 120;
    let matches = items;
    let shown = 0;
    const more = el('button', 'action secondary', 'Show more channels');
    more.type = 'button';
    const renderMore = () => {
      const next = matches.slice(shown, shown + PAGE);
      grid.append(...next.map(it => {
        const node = tile(it, 'channel', () => onTile(it, node));
        node.__item = it;
        node.querySelector('.art').append(el('span', 'fav-star', '☆'));
        markTile(node, it);
        return node;
      }));
      shown += next.length;
      more.hidden = shown >= matches.length;
      more.textContent = 'Show more channels (' + (matches.length - shown) + ' left)';
    };
    more.addEventListener('click', renderMore);
    view.append(more);
    // Endless scroll: the next batch loads as the bottom of the list comes near, no tapping needed.
    const nearBottom = () => !more.hidden && token === navToken && more.isConnected && more.getBoundingClientRect().top < window.innerHeight + 900;
    const topUp = () => { let guard = 0; while (nearBottom() && guard++ < 10) renderMore(); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (!more.isConnected || token !== navToken) return io.disconnect(); if (es.some(e => e.isIntersecting)) topUp(); }, {rootMargin: '0px 0px 900px 0px'});
      io.observe(more);
    }
    window.addEventListener('scroll', function onScroll() { if (token !== navToken) return window.removeEventListener('scroll', onScroll); topUp(); }, {passive: true});
    renderMore();
    requestAnimationFrame(topUp);
    showPickState();
    let filterTimer;
    filter.addEventListener('input', () => {
      clearTimeout(filterTimer);
      filterTimer = setTimeout(() => {
        const q = filter.value.trim().toLowerCase();
        matches = q || groupIds ? items.filter(it => (!q || it.__text.includes(q)) && (!groupIds || groupIds.has(it.channelid))) : items;
        shown = 0;
        grid.replaceChildren();
        if (!matches.length) grid.append(el('p', 'empty', 'No channels match.'));
        if (!picking) setHero('TV Channels', (groupName ? groupName + ': ' : '') + plural(matches.length, 'channel') + '  •  select one to watch on the TV', '', '');
        renderMore();
        requestAnimationFrame(topUp);
      }, 200);
    });
    loadGroups();
  }

  async function renderSearch(query, token) {
    setHero('Search', 'Movies, shows and episodes in your library, live TV, and streams', '', '');
    const {head} = pageHead('Search', false);
    const form = el('form', 'search-box');
    form.setAttribute('role', 'search');
    const input = el('input');
    input.type = 'search';
    input.placeholder = 'Search movies, shows and streams';
    input.setAttribute('aria-label', 'Search');
    input.value = query;
    const submit = el('button', null, 'Search');
    submit.type = 'submit';
    const streams = el('button', 'action secondary', 'Find streams in Jacktook');
    streams.type = 'button';
    const adv = el('button', 'action secondary', 'Advanced search: genre, year…');
    adv.type = 'button';
    adv.addEventListener('click', () => { const q = input.value.trim(); go('#adv/' + (q ? 'q=' + encodeURIComponent(q) : '')); });
    form.append(input, submit, streams, adv);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim().slice(0, 120);
      if (q) go('#search/' + encodeURIComponent(q), true);
    });
    streams.addEventListener('click', () => { const q = input.value.trim(); if (q) jacktookQuery(q); else input.focus(); });
    view.replaceChildren(head, form);
    if (!query) {
      // Browse by genre: one tap opens Advanced search with that genre picked.
      const box = el('fieldset', 'adv-group genres search-genres');
      box.append(el('legend', null, 'Browse by genre'));
      const chips = el('div', 'chips');
      chips.dataset.nav = 'row';
      box.append(chips);
      view.append(box);
      const paint = names => {
        chips.replaceChildren(...names.map(name => {
          const b = el('button', 'chip', name);
          b.type = 'button';
          b.addEventListener('click', () => go('#adv/' + new URLSearchParams({g: name}).toString()));
          return b;
        }));
        if (!names.length) chips.append(el('p', 'empty', 'Loading genres…'));
      };
      paint(learnGenres(cacheGet(GENRES_PATH)));
      libraryGenres().then(names => { if (token === navToken) paint(names); })
        .catch(() => { if (token === navToken && !chips.querySelector('.chip')) chips.replaceChildren(el('p', 'empty', 'Could not load genres from Jellyfin.')); });
      if (tvStyle) input.focus();
      return;
    }
    setHero('Search: ' + query, 'Searching…', '', '');
    const groups = [
      {title: 'Movies in your library', type: 'Movie', style: 'poster'},
      {title: 'TV shows in your library', type: 'Series', style: 'poster'},
      {title: 'Episodes in your library', type: 'Episode', style: 'episode'}
    ];
    let total = 0;
    const jobs = groups.map(g => {
      const r = rowSection(g.title, g.style);
      view.append(r.s);
      return directory(searchPath(g.type, query))
        .then(items => {
          if (token !== navToken) return;
          total += items.length;
          if (!items.length) { r.strip.classList.remove('loading'); r.strip.replaceChildren(el('p', 'empty', 'No matches.')); return; }
          fill(r, items, openItem);
        })
        .catch(() => { if (token === navToken) { r.strip.classList.remove('loading'); r.strip.replaceChildren(el('p', 'empty', 'Search unavailable.')); } });
    });
    // Streaming catalogues: pick a title here; the TV only opens to play it (and to pick a source if the add-on asks).
    for (const k of STREAM_SEARCH) {
      const r = rowSection(k.title, 'poster');
      view.append(r.s);
      jobs.push(queued(() => token === navToken ? directory(k.path(query), 30) : Promise.resolve(null)).then(items => {
        if (!items || token !== navToken) return;
        items = items.filter(it => !/^(next page|no matching)/i.test(clean(it.label)));
        total += items.length;
        if (!items.length) { r.s.remove(); return; }
        fill(r, items, openItem);
      }).catch(() => { if (token === navToken) r.s.remove(); }));
    }
    const tv = rowSection('On TV now', 'channel');
    view.append(tv.s);
    jobs.push(channels().then(list => {
      if (token !== navToken) return;
      const q = query.toLowerCase();
      const hits = list.filter(c => [c.label, (c.broadcastnow || {}).title, (c.broadcastnext || {}).title].join(' ').toLowerCase().includes(q))
        .slice(0, 40).map(c => Object.assign({__channel: true}, c));
      total += hits.length;
      if (!hits.length) { tv.s.remove(); return; }
      fill(tv, hits, openItem);
    }).catch(() => tv.s.remove()));
    await Promise.all(jobs);
    if (token === navToken) setHero('Search: ' + query, total ? total + ' results' : 'Nothing found. Try Find streams in Jacktook.', '', '');
  }

  // ---------- Advanced search: filter the Jellyfin library by words, genre, year, rating, age rating and more ----------
  // Every filter is a Jellyfin Items query, listed by JellyCon (GET_CONTENT) like the rows above. The settings live in the
  // address (#adv/type=movie&g=Comedy|Horror…), so a search can be bookmarked, and the last one is kept in this browser.
  const ADV_KINDS = {
    movie: {title: 'Movies', type: 'Movie', media: 'movies', style: 'poster'},
    show: {title: 'TV shows', type: 'Series', media: 'tvshows', style: 'poster'},
    episode: {title: 'Episodes', type: 'Episode', media: 'episodes', style: 'episode'}
  };
  const ADV_TYPES = [['all', 'Movies + shows'], ['movie', 'Movies'], ['show', 'TV shows'], ['episode', 'Episodes']];
  const ADV_SORTS = [['name', 'Name A-Z', 'SortName', 'Ascending'], ['new', 'Newest first', 'ProductionYear', 'Descending'],
    ['old', 'Oldest first', 'ProductionYear', 'Ascending'], ['rating', 'Highest rated', 'CommunityRating', 'Descending'],
    ['added', 'Recently added', 'DateCreated', 'Descending'], ['random', 'Random', 'Random', 'Ascending']];
  const ADV_RATINGS = [['', 'Any'], ['5', '5+'], ['6', '6+'], ['7', '7+'], ['8', '8+']];
  // Age ratings, each level includes the ones before it.
  const ADV_AGES = [['', 'Any', []], ['kids', 'Kids (G, TV-Y, TV-G)', ['G', 'TV-Y', 'TV-Y7', 'TV-Y7-FV', 'TV-G']],
    ['family', 'Family (up to PG)', ['PG', 'TV-PG']], ['teen', 'Teens (up to PG-13)', ['PG-13', 'TV-14']]];
  const ADV_SEEN = [['', 'Any'], ['no', 'Not watched'], ['yes', 'Watched']];
  const ADV_LIMIT = 120;
  const thisYear = new Date().getFullYear();
  function advRead(arg) {
    const p = new URLSearchParams(arg || '');
    const year = v => { const n = parseInt(v, 10); return n >= 1900 && n <= thisYear + 1 ? n : ''; };
    const one = (list, v) => list.some(o => o[0] === v) ? v : list[0][0];
    return {
      q: (p.get('q') || '').slice(0, 120), type: one(ADV_TYPES, p.get('type') || ''),
      genres: (p.get('g') || '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 12), all: p.get('gm') === 'all',
      from: year(p.get('from')), to: year(p.get('to')), rating: one(ADV_RATINGS, p.get('r') || ''),
      age: one(ADV_AGES, p.get('age') || ''), seen: one(ADV_SEEN, p.get('seen') || ''), fav: p.get('fav') === '1',
      sort: one(ADV_SORTS, p.get('sort') || '')
    };
  }
  function advWrite(f) {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.type !== 'all') p.set('type', f.type);
    if (f.genres.length) p.set('g', f.genres.join('|'));
    if (f.all && f.genres.length > 1) p.set('gm', 'all');
    if (f.from) p.set('from', f.from);
    if (f.to) p.set('to', f.to);
    if (f.rating) p.set('r', f.rating);
    if (f.age) p.set('age', f.age);
    if (f.seen) p.set('seen', f.seen);
    if (f.fav) p.set('fav', '1');
    if (f.sort !== 'name') p.set('sort', f.sort);
    return p.toString();
  }
  const advEmpty = f => !f.q && !f.genres.length && !f.from && !f.to && !f.rating && !f.age && !f.seen && !f.fav;
  // One Jellyfin query for one kind. Values are encoded once here and once more with the whole address, as JellyCon expects.
  function advPath(kind, f) {
    const k = ADV_KINDS[kind];
    const sort = ADV_SORTS.find(s => s[0] === f.sort);
    const e = encodeURIComponent;
    const q = [];
    // JellyCon unquotes the address once more before asking Jellyfin, so a "&" or "#" in a value would split the query.
    if (f.q) q.push('SearchTerm=' + e(f.q.replace(/[&#?=+%]/g, ' ').replace(/\s+/g, ' ').trim()));
    q.push('IncludeItemTypes=' + k.type, 'Recursive=True', 'IsMissing=False');
    // Genres by id where known ("Action & Adventure" can't travel by name, see above).
    if (f.genres.length) {
      const ids = f.genres.map(g => genreIds[g]);
      if (ids.every(Boolean)) q.push('GenreIds=' + ids.join('%2C'));
      else q.push('Genres=' + f.genres.map(g => e(g.replace(/[&#?=+%]/g, ' '))).join('%7C'));
    }
    if (f.from || f.to) {
      const a = f.from || 1900, b = f.to || thisYear + 1;
      const years = [];
      for (let y = Math.min(a, b); y <= Math.max(a, b); y++) years.push(y);
      q.push('Years=' + years.join('%2C'));
    }
    if (f.rating) q.push('MinCommunityRating=' + f.rating);
    if (f.seen) q.push('IsPlayed=' + (f.seen === 'yes' ? 'True' : 'False'));
    if (f.fav) q.push('IsFavorite=True');
    q.push('SortBy=' + sort[2] + (sort[2] === 'SortName' || sort[2] === 'Random' ? '' : '%2CSortName'), 'SortOrder=' + sort[3],
      'Limit=' + ((f.all && f.genres.length > 1) || f.age ? 400 : ADV_LIMIT), 'Fields=' + decodeURIComponent(FIELDS), 'ImageTypeLimit=1', 'format=json');
    return JC + 'url=' + e('/Users/{userid}/Items?' + q.join('&')) + '&mode=GET_CONTENT&media_type=' + k.media;
  }
  const GENRES_PATH = JC + 'url=' + encodeURIComponent('/Genres?IncludeItemTypes=Movie%2CSeries&Recursive=True&SortBy=SortName&format=json') + '&mode=GET_CONTENT&media_type=movies';
  // Genre name -> Jellyfin id, from the /Genres list (each item's file is …?item_id=<id>&mode=PLAY).
  const genreIds = {};
  function learnGenres(list) {
    const names = [];
    for (const g of list || []) {
      const name = typeof g === 'string' ? g : g.name;
      if (!name) continue;
      names.push(name);
      if (g.id) genreIds[name] = g.id;
    }
    return [...new Set(names)].sort(byName);
  }
  async function libraryGenres() {
    const list = (await queued(() => directory(GENRES_PATH))).map(g => ({name: clean(g.label), id: (/[?&]item_id=([0-9a-f]{32})/i.exec(g.file || '') || [])[1] || ''}))
      .filter(g => g.name);
    cachePut(GENRES_PATH, list);
    return learnGenres(list);
  }
  function advSummary(f) {
    const bits = [];
    if (f.q) bits.push('“' + f.q + '”');
    if (f.genres.length) bits.push(f.genres.join(f.all ? ' + ' : ' or '));
    if (f.from || f.to) bits.push(f.from && f.to ? (f.from === f.to ? f.from : f.from + '–' + f.to) : f.from ? f.from + ' or later' : f.to + ' or earlier');
    if (f.rating) bits.push('★ ' + f.rating + '+');
    if (f.age) bits.push(ADV_AGES.find(a => a[0] === f.age)[1].replace(/ \(.*/, ''));
    if (f.seen) bits.push(f.seen === 'yes' ? 'watched' : 'not watched');
    if (f.fav) bits.push('favorites');
    return bits.join('  •  ');
  }

  async function renderAdvanced(arg, token) {
    let saved = null;
    if (!arg) { try { saved = localStorage.getItem('jmb-adv'); } catch { /* storage blocked */ } }
    const f = advRead(arg || saved || '');
    const run = !!arg && !advEmpty(f);
    setHero('Advanced search', 'Find movies and shows in your library by genre, year, rating and more', '', '');
    const {head} = pageHead('Advanced search', false);
    const quick = el('button', 'action secondary', 'Quick search');
    quick.type = 'button';
    quick.addEventListener('click', () => go('#search' + (f.q ? '/' + encodeURIComponent(f.q) : '')));
    head.append(quick);

    const form = el('form', 'adv-form');
    form.setAttribute('role', 'search');
    const words = el('div', 'search-box');
    const input = el('input');
    input.type = 'search';
    input.placeholder = 'Words in the title (optional)';
    input.setAttribute('aria-label', 'Words in the title');
    input.value = f.q;
    words.append(input);
    const group = (label, cls) => {
      const g = el('fieldset', 'adv-group' + (cls ? ' ' + cls : ''));
      g.append(el('legend', null, label));
      form.append(g);
      return g;
    };
    const chip = (text, on, click) => {
      const b = el('button', 'chip', text);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(!!on));
      b.addEventListener('click', click);
      return b;
    };
    form.append(words);

    // What to look for
    const typeBox = group('Look for');
    const typeChips = ADV_TYPES.map(([v, text]) => {
      const b = chip(text, f.type === v, () => { f.type = v; for (const c of typeChips) c.setAttribute('aria-pressed', String(c.__v === f.type)); showGenreNote(); });
      b.__v = v;
      return b;
    });
    typeBox.append(...typeChips);

    // Genres from your library
    const genreBox = group('Genres', 'genres');
    const genreChips = el('div', 'chips');
    const genreTools = el('div', 'chip-tools');
    const modeAny = chip('Any of these', !f.all, () => setMode(false));
    const modeAll = chip('All of these', f.all, () => setMode(true));
    const clearGenres = el('button', 'action secondary small', 'Clear genres');
    clearGenres.type = 'button';
    const note = el('p', 'adv-note');
    genreTools.append(modeAny, modeAll, clearGenres);
    genreBox.append(genreChips, genreTools, note);
    const setMode = all => { f.all = all; modeAny.setAttribute('aria-pressed', String(!all)); modeAll.setAttribute('aria-pressed', String(all)); };
    const paintGenres = names => {
      const list = [...new Set(names.concat(f.genres))].sort(byName);
      genreChips.replaceChildren(...list.map(name => {
        const b = chip(name, f.genres.includes(name), () => {
          f.genres = f.genres.includes(name) ? f.genres.filter(x => x !== name) : f.genres.concat(name);
          b.setAttribute('aria-pressed', String(f.genres.includes(name)));
          showGenreNote();
        });
        return b;
      }));
      if (!list.length) genreChips.append(el('p', 'empty', 'Loading genres…'));
    };
    const showGenreNote = () => {
      note.textContent = f.genres.length && f.type === 'episode' ? 'Episodes usually have no genres of their own; pick TV shows to search by genre.'
        : f.genres.length > 1 ? (f.all ? 'Shows titles that have every picked genre.' : 'Shows titles that have any picked genre.') : '';
    };
    clearGenres.addEventListener('click', () => { f.genres = []; for (const c of genreChips.querySelectorAll('.chip')) c.setAttribute('aria-pressed', 'false'); showGenreNote(); });
    paintGenres(learnGenres(cacheGet(GENRES_PATH)));
    showGenreNote();
    const genresReady = libraryGenres();
    genresReady.then(names => { if (token === navToken) paintGenres(names); })
      .catch(() => { if (token === navToken && !genreChips.querySelector('.chip')) genreChips.replaceChildren(el('p', 'empty', 'Could not load genres from Jellyfin.')); });

    // Year, rating, age rating, watched, sort
    const more = group('More filters', 'more');
    const pick = (label, options, value, change) => {
      const wrap = el('label', 'view-pick');
      wrap.append(el('span', null, label));
      const sel = el('select');
      sel.setAttribute('aria-label', label);
      for (const [v, text] of options) { const o = el('option', null, text); o.value = v; sel.append(o); }
      sel.value = String(value);
      sel.addEventListener('change', () => change(sel.value));
      wrap.append(sel);
      more.append(wrap);
      return sel;
    };
    const yearOptions = first => {
      const out = [['', first]];
      for (let y = thisYear + 1; y >= 1920; y--) out.push([String(y), String(y)]);
      return out;
    };
    const fromSel = pick('From year', yearOptions('Any'), f.from, v => { f.from = v ? +v : ''; });
    const toSel = pick('To year', yearOptions('Any'), f.to, v => { f.to = v ? +v : ''; });
    const decades = el('div', 'chips decades');
    for (const d of [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020]) {
      decades.append(chip(d + 's', false, () => { f.from = d; f.to = Math.min(d + 9, thisYear + 1); fromSel.value = String(f.from); toSel.value = String(f.to); }));
    }
    more.append(decades);
    pick('Rating', ADV_RATINGS, f.rating, v => { f.rating = v; });
    pick('Age rating', ADV_AGES.map(a => [a[0], a[1]]), f.age, v => { f.age = v; });
    pick('Watched', ADV_SEEN, f.seen, v => { f.seen = v; });
    pick('Sort', ADV_SORTS.map(s => [s[0], s[1]]), f.sort, v => { f.sort = v; });
    const favWrap = el('label', 'view-pick adv-check');
    const fav = el('input');
    fav.type = 'checkbox';
    fav.checked = f.fav;
    fav.addEventListener('change', () => { f.fav = fav.checked; });
    favWrap.append(fav, el('span', null, 'Jellyfin favorites only'));
    more.append(favWrap);

    const buttons = el('div', 'adv-buttons');
    const submit = el('button', 'action', 'Search');
    submit.type = 'submit';
    const reset = el('button', 'action secondary', 'Reset');
    reset.type = 'button';
    reset.addEventListener('click', () => { try { localStorage.removeItem('jmb-adv'); } catch { /* storage blocked */ } go('#adv/', true); });
    buttons.append(submit, reset);
    form.append(buttons);
    form.addEventListener('submit', e => {
      e.preventDefault();
      f.q = input.value.trim().slice(0, 120);
      if (advEmpty(f)) { toast('Pick a genre, a year or another filter first, or type some words.'); return; }
      const s = advWrite(f);
      try { localStorage.setItem('jmb-adv', s); } catch { /* storage blocked */ }
      go('#adv/' + s, true);
    });

    const results = el('div', 'adv-results');
    view.replaceChildren(head, form, results);
    if (!run) { autofocus(input); return; }
    // Results first on a phone; the filters stay above to change.
    const summary = advSummary(f);
    setHero('Advanced search', 'Searching…  •  ' + summary, '', '');
    if (f.genres.length && !f.genres.every(g => genreIds[g])) await genresReady.catch(() => null);
    if (token !== navToken) return;
    const ages = f.age ? new Set(ADV_AGES.slice(1, ADV_AGES.findIndex(a => a[0] === f.age) + 1).flatMap(a => a[2])) : null;
    const kinds = f.type === 'all' ? ['movie', 'show'] : [f.type];
    let total = 0, capped = false;
    const jobs = kinds.map(kind => {
      const k = ADV_KINDS[kind];
      const s = el('section', 'row adv-section');
      const h = el('div', 'row-head');
      const count = el('span', 'count');
      h.append(el('h2', null, k.title), count);
      const grid = el('div', 'grid ' + k.style);
      grid.dataset.nav = 'grid';
      grid.append(el('p', 'empty', 'Searching…'));
      s.append(h, grid);
      results.append(s);
      return queued(() => token === navToken ? directory(advPath(kind, f)) : Promise.resolve(null)).then(items => {
        if (!items || token !== navToken) return;
        // Age ratings are checked here: Jellyfin's own filter was unreliable for shows (2026-12 test).
        if (ages) items = items.filter(it => ages.has(String(it.mpaa || '').trim().toUpperCase()));
        if (f.all && f.genres.length > 1) {
          const want = f.genres.map(g => g.toLowerCase());
          items = items.filter(it => { const have = (Array.isArray(it.genre) ? it.genre : [it.genre]).map(g => String(g || '').toLowerCase()); return want.every(g => have.includes(g)); });
        }
        if (items.length > ADV_LIMIT) items = items.slice(0, ADV_LIMIT);
        if (items.length >= ADV_LIMIT) capped = true;
        total += items.length;
        count.textContent = items.length ? plural(items.length, 'item') + (items.length >= ADV_LIMIT ? ' (first ' + ADV_LIMIT + ')' : '') : '';
        if (!items.length) { grid.replaceChildren(el('p', 'empty', 'No matches.')); return; }
        grid.replaceChildren(...items.map(it => tile(it, k.style, openItem)));
      }).catch(e => { if (token === navToken) grid.replaceChildren(el('p', 'empty', 'Search unavailable: ' + e.message)); });
    });
    if (!tvStyle) results.scrollIntoView({block: 'start'});
    await Promise.all(jobs);
    if (token !== navToken) return;
    setHero('Advanced search', (total ? plural(total, 'result') + (capped ? ' (narrow it down to see more)' : '') : 'Nothing matches. Try fewer filters.') + '  •  ' + summary, '', '');
  }

  // Search inside one streaming add-on, with the words typed on the phone.
  async function renderFind(id, query, token) {
    const finder = FINDERS[id];
    setHero('Search ' + finder.name, 'Type here; results open on the phone first', '', '');
    const {head} = pageHead(finder.name, false);
    const form = el('form', 'search-box');
    form.setAttribute('role', 'search');
    const input = el('input');
    input.type = 'search';
    input.placeholder = 'Search ' + finder.name;
    input.setAttribute('aria-label', input.placeholder);
    input.value = query;
    const submit = el('button', null, 'Search');
    submit.type = 'submit';
    form.append(input, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim().slice(0, 120);
      if (q) go('#find/' + encodeFind(id, q), true);
    });
    view.replaceChildren(head, form);
    if (!query) { input.focus(); return; }
    setHero('Search ' + finder.name + ': ' + query, 'Searching…', '', '');
    let total = 0;
    await Promise.all(finder.kinds.map(k => {
      const r = rowSection(k.title, 'poster');
      view.append(r.s);
      return queued(() => token === navToken ? directory(k.path(query)) : Promise.resolve(null)).then(items => {
        if (!items || token !== navToken) return;
        total += items.length;
        if (!items.length) { r.strip.classList.remove('loading'); r.strip.replaceChildren(el('p', 'empty', 'No matches.')); return; }
        r.style = guessStyle(items) === 'wide' ? 'wide' : 'poster';
        fill(r, items, openItem);
      }).catch(e => { if (token === navToken) { r.strip.classList.remove('loading'); r.strip.replaceChildren(el('p', 'empty', 'Search unavailable: ' + e.message)); } });
    }));
    if (token === navToken) setHero('Search ' + finder.name + ': ' + query, total ? total + ' results  •  pick one to see what it offers' : 'Nothing found', '', '');
  }

  function renderRemote() {
    setHero('Remote', 'Steers the TV like the remote does. Arrow keys work here too.', '', '');
    const {head} = pageHead('Remote', false);
    const wrap = el('div', 'remote');
    const padBox = el('div', 'pad');
    const cell = (label, method, cls, aria) => {
      const b = el('button', cls || '', label);
      b.type = 'button';
      if (aria) b.setAttribute('aria-label', aria);
      b.addEventListener('click', () => rpc(method.m, method.p).catch(e => toast(e.message, true)));
      return b;
    };
    padBox.append(
      cell('ⓘ', {m: 'Input.Info'}, '', 'Info'), cell('▲', {m: 'Input.Up'}, '', 'Up'), cell('☰', {m: 'Input.ContextMenu'}, '', 'Menu'),
      cell('◀', {m: 'Input.Left'}, '', 'Left'), cell('OK', {m: 'Input.Select'}, 'ok'), cell('▶', {m: 'Input.Right'}, '', 'Right'),
      cell('↩', {m: 'Input.Back'}, '', 'Back'), cell('▼', {m: 'Input.Down'}, '', 'Down'), cell('⌂', {m: 'Input.Home'}, '', 'Home'));
    const keys = el('div', 'keys');
    keys.append(
      (() => { const b = el('button', '', 'Play / Pause'); b.type = 'button'; b.addEventListener('click', playPauseKey); return b; })(),
      cell('Stop', {m: 'Input.ExecuteAction', p: {action: 'stop'}}),
      cell('Player menu', {m: 'Input.ShowOSD'}),
      cell('Volume −', {m: 'Application.SetVolume', p: {volume: 'decrement'}}),
      cell('Mute', {m: 'Application.SetMute', p: {mute: 'toggle'}}),
      cell('Volume +', {m: 'Application.SetVolume', p: {volume: 'increment'}}),
      cell('Subtitles', {m: 'Input.ExecuteAction', p: {action: 'nextsubtitle'}}),
      cell('Audio track', {m: 'Input.ExecuteAction', p: {action: 'audionextlanguage'}}),
      cell('TV guide', {m: 'GUI.ActivateWindow', p: {window: 'tvguide'}}),
      cell('Kodi settings', {m: 'GUI.ActivateWindow', p: {window: 'settings'}}),
      cell('Home rows…', {m: 'Addons.ExecuteAddon', p: {addonid: 'script.jmediabox.tools', params: ['rows']}}),
      cell('TV home', {m: 'GUI.ActivateWindow', p: {window: 'home'}}));
    wrap.append(padBox, keys);
    view.replaceChildren(head, wrap);
    autofocus(padBox.querySelector('.ok'));
  }

  // ---------- What's on now, for channel favorites ----------
  // A channel favorite's path ends in <instance>@<addon>_<uniqueid>.pvr; match it to the guide's channel.
  async function channelForFavorites() {
    const [list, clients] = await Promise.all([channels(), pvrClients ? Promise.resolve(null) : rpc('PVR.GetClients')]);
    if (clients) pvrClients = Object.fromEntries(((clients && clients.clients) || []).map(c => [c.clientid, c]));
    const byKey = new Map(), byName = new Map();
    for (const c of list) {
      const cl = pvrClients[c.clientid];
      if (cl && c.uniqueid != null) byKey.set((cl.instanceid != null ? cl.instanceid : cl.clientid) + '@' + cl.addonid + '_' + c.uniqueid, c);
      if (!byName.has(c.label)) byName.set(c.label, c);
    }
    return f => {
      const m = /\/(\d+)@([\w.]+)_(-?\d+)\.pvr$/.exec(f.path || '');
      return (m && byKey.get(m[1] + '@' + m[2] + '_' + m[3])) || byName.get(f.title) || null;
    };
  }
  const nowLine = c => { const n = c && c.broadcastnow; return n && n.title ? 'Now: ' + n.title : c ? 'No guide info' : ''; };
  async function showNowOnFavorites(tiles, token) {
    let find;
    try { find = await channelForFavorites(); } catch { return; }
    if (token !== navToken) return;
    for (const t of tiles) {
      const c = find(t.it.__spec);
      t.it.__now = c;
      let line = t.node.querySelector('.t2');
      if (!line) { line = el('div', 't2'); t.node.append(line); }
      line.textContent = nowLine(c);
      const n = c && c.broadcastnow, nx = c && c.broadcastnext;
      t.node.title = [nowLine(c), nx && nx.title ? 'Next: ' + nx.title : ''].filter(Boolean).join('  •  ');
      const a = t.node.querySelector('.art');
      a.style.position = 'relative';
      let bar = a.querySelector('.prog');
      if (n && n.progresspercentage > 0) {
        if (!bar) { bar = el('div', 'prog'); a.append(bar); }
        bar.style.width = n.progresspercentage + '%';
      } else if (bar) bar.remove();
    }
    // Keep it current while this page is open.
    setTimeout(() => { if (token === navToken) { channelsCache = null; showNowOnFavorites(tiles, token); } }, 60000);
  }

  // ---------- Sort and tile size, remembered per page in this browser ----------
  const SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']];
  // "55.4 MeTV+" -> 55.004; titles without a leading number sort after the numbered ones.
  const leadNumber = t => { const m = /^\s*(\d+)(?:[.\-](\d+))?\b/.exec(t || ''); return m ? +m[1] + (m[2] ? +m[2] / 1000 : 0) : Infinity; };
  const byName = (a, b) => a.localeCompare(b, undefined, {sensitivity: 'base', numeric: true});
  function viewControls(key, sorts, grid, onSort) {
    const store = 'jmb-view:' + key;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(store) || '{}') || {}; } catch { saved = {}; }
    const state = {sort: sorts.some(o => o[0] === saved.sort) ? saved.sort : sorts[0][0], size: SIZES.some(o => o[0] === saved.size) ? saved.size : 'm'};
    const box = el('div', 'view-controls');
    const pick = (label, options, value, change) => {
      const wrap = el('label', 'view-pick');
      wrap.append(el('span', null, label));
      const sel = el('select');
      sel.setAttribute('aria-label', label);
      for (const [v, text] of options) { const o = el('option', null, text); o.value = v; sel.append(o); }
      sel.value = value;
      sel.addEventListener('change', () => change(sel.value));
      wrap.append(sel);
      box.append(wrap);
    };
    const save = () => { try { localStorage.setItem(store, JSON.stringify(state)); } catch { /* storage blocked */ } };
    const applySize = () => { for (const [v] of SIZES) grid.classList.toggle('size-' + v, state.size === v); };
    pick('Sort', sorts, state.sort, v => { state.sort = v; save(); onSort(v); });
    pick('Size', SIZES, state.size, v => { state.size = v; save(); applySize(); });
    applySize();
    return {box, state};
  }

  // Favorites are split into two groups: live TV channels, and everything else.
  const isChannelFav = f => /^pvr:\/\//.test(f.path || '') || /^pvr:\/\//.test(f.windowparameter || '') || /^(tvchannels|tvguide)$/i.test(f.window || '');
  const FAV_GROUPS = {
    channels: {label: 'TV Channel Favorites', card: 'channels', test: isChannelFav, none: 'No channel favorites yet. Open a channel and choose ☆ Add to favorites.'},
    random: {label: 'Random Favorites', card: 'favorites', test: f => !isChannelFav(f), none: 'Nothing here yet. Open a movie, show or episode and choose ☆ Add to favorites.'}
  };
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  async function renderFavoriteGroups(token) {
    setHero('Favorites', 'Loading…', '', '');
    const {head} = pageHead('Favorites', false);
    const cards = el('nav', 'cards fav-groups');
    cards.dataset.nav = 'row';
    cards.setAttribute('aria-label', 'Favorite groups');
    view.replaceChildren(head, cards);
    let list;
    try { list = await favorites(true); } catch (e) {
      if (token === navToken) setHero('Favorites', 'Could not load favorites: ' + e.message, '', '');
      return;
    }
    if (token !== navToken) return;
    for (const [id, g] of Object.entries(FAV_GROUPS)) {
      const n = list.filter(g.test).length;
      const b = el('button', 'card');
      b.type = 'button';
      b.dataset.card = g.card;
      b.append(el('strong', null, g.label), el('span', null, plural(n, 'favorite')));
      b.addEventListener('click', () => go('#favorites/' + id));
      const hero = () => setHero(g.label, plural(n, 'favorite'), '', '');
      b.addEventListener('focus', hero);
      b.addEventListener('mouseenter', hero);
      cards.append(b);
    }
    setHero('Favorites', list.length ? plural(list.length, 'favorite') + '  •  the same list as the TV' : 'No favorites yet', '', '');
    autofocus(cards.querySelector('.card'));
  }

  async function renderFavorites(token, groupId) {
    const group = FAV_GROUPS[groupId];
    if (!group) return renderFavoriteGroups(token);
    const title = group.label;
    setHero(title, 'Loading…', '', '');
    const {head, filter} = pageHead(title, true);
    head.querySelector('.back').textContent = '‹ Favorites';
    const grid = el('div', 'grid wide');
    grid.dataset.nav = 'grid';
    view.replaceChildren(head, grid);
    autofocus(head.querySelector('.back'));
    let list;
    try { list = await favorites(true); } catch (e) {
      if (token === navToken) setHero(title, 'Could not load favorites: ' + e.message, '', '');
      return;
    }
    if (token !== navToken) return;
    list = list.filter(group.test);
    let logos = null;
    if (groupId === 'channels') {
      const add = el('button', 'action secondary', '＋ Pick channels');
      add.type = 'button';
      add.addEventListener('click', () => go('#channels/pick'));
      head.append(add);
      // Logo mode: tapping a channel opens the logo search for it.
      logos = el('button', 'action secondary', '🖼 Fix logos');
      logos.type = 'button';
      logos.hidden = !list.length;
      logos.addEventListener('click', () => {
        const on = !grid.classList.contains('logos');
        grid.classList.toggle('logos', on);
        if (on && removing) rm.click();
        logos.textContent = on ? '✓ Done' : '🖼 Fix logos';
        logos.setAttribute('aria-pressed', String(on));
        setHero(title, on ? 'Tap a channel to search for its proper logo' : plural(list.length, 'favorite') + '  •  the same list as the TV', '', '');
      });
      head.append(logos);
    }
    // Remove mode: each tile shows ✕ and a tap takes it out of favorites.
    let removing = false;
    const rm = el('button', 'action secondary remove-toggle', '✕ Remove favorites');
    rm.type = 'button';
    rm.hidden = !list.length;
    head.append(rm);
    rm.addEventListener('click', () => {
      removing = !removing;
      if (removing && logos && grid.classList.contains('logos')) logos.click();
      grid.classList.toggle('removing', removing);
      rm.textContent = removing ? '✓ Done removing' : '✕ Remove favorites';
      rm.setAttribute('aria-pressed', String(removing));
      setHero(title, removing ? 'Tap a favorite to remove it' : plural(list.length, 'favorite') + '  •  the same list as the TV', '', '');
    });
    const onFav = async (it, node) => {
      if (grid.classList.contains('logos') && it.__spec.type === 'media') return go('#logo/' + encodeURIComponent(it.__spec.path));
      if (!removing) return openItem(it);
      if (!window.confirm('Remove "' + it.title + '" from favorites?')) return;
      node.disabled = true;
      try {
        if (await flipFavorite(it)) throw new Error('Kodi kept it');
        node.remove();
        list = list.filter(f => f !== it.__spec);
        if (!list.length) { grid.append(el('p', 'empty', group.none)); rm.hidden = true; }
        setHero(title, 'Tap a favorite to remove it  •  ' + plural(list.length, 'favorite') + ' left', '', '');
      } catch (e) { node.disabled = false; toast('Could not remove it: ' + e.message, true); }
    };
    const tiles = list.map(favItem).map((it, i) => { const node = tile(it, 'wide', () => onFav(it, node)); node.querySelector('.art').append(el('span', 'rm-x', '✕')); return {it, node, i}; });
    const FAV_SORTS = [['saved', 'TV order'], ['name', 'Name A–Z'], ['name-desc', 'Name Z–A']];
    if (groupId === 'channels') FAV_SORTS.push(['number', 'Channel number']);
    const sortTiles = how => {
      const order = tiles.slice();
      if (how === 'name') order.sort((a, b) => byName(a.it.title, b.it.title));
      else if (how === 'name-desc') order.sort((a, b) => byName(b.it.title, a.it.title));
      else if (how === 'number') order.sort((a, b) => (leadNumber(a.it.title) - leadNumber(b.it.title)) || byName(a.it.title, b.it.title));
      else order.sort((a, b) => a.i - b.i);
      grid.replaceChildren(...order.map(t => t.node));
    };
    const vc = viewControls('fav-' + groupId, FAV_SORTS, grid, sortTiles);
    if (list.length) head.append(vc.box);
    sortTiles(vc.state.sort);
    if (groupId === 'channels' && list.length) showNowOnFavorites(tiles, token);
    setHero(title, list.length ? plural(list.length, 'favorite') + '  •  the same list as the TV' : 'None yet', '', '');
    if (!list.length) grid.append(el('p', 'empty', group.none));
    filter.addEventListener('input', () => {
      const q = filter.value.trim().toLowerCase();
      for (const t of tiles) t.node.hidden = q !== '' && !t.it.title.toLowerCase().includes(q);
    });
  }

  function renderPower() {
    setHero('Power', 'These act on the Kodi box itself.', '', '');
    const {head} = pageHead('Power', false);
    const keys = el('div', 'keys');
    keys.style.maxWidth = '520px';
    const ask = (label, method, warn) => {
      const b = el('button', 'danger', label);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (!window.confirm(warn)) return;
        rpc(method).then(() => toast(label + ' sent to the Kodi box')).catch(e => toast(e.message, true));
      });
      return b;
    };
    keys.append(
      ask('Restart Kodi box', 'System.Reboot', 'Restart the Kodi box now? Playback stops and the menu is back in about a minute.'),
      ask('Shut down', 'System.Shutdown', 'Shut down the Kodi box? You will need to press its power button to turn it back on.'));
    const note = el('p', 'empty', 'Shutting down takes the box offline until someone presses its power button.');
    view.replaceChildren(head, keys, note);
    autofocus(head.querySelector('.back'));
  }

  // ---------- Games (Kodi's built-in game player, libretro cores) ----------
  // Game files live in one folder per system under GAMES_ROOT on the box (SMB share "Emulators").
  const GAMES_ROOT = '/storage/emulators/roms/';
  const GAME_SYSTEMS = {arcade: 'Arcade', nes: 'NES', snes: 'Super NES', genesis: 'Genesis', gb: 'Game Boy', gba: 'Game Boy Advance', ps1: 'PlayStation'};
  async function renderGames(sub, token) {
    sub = GAME_SYSTEMS[sub] ? sub : '';
    const title = sub ? GAME_SYSTEMS[sub] : 'Games';
    setHero(title, 'Loading…', '', '');
    const {head} = pageHead(title, false);
    const onTv = el('button', null, 'Open Games on the TV');
    onTv.type = 'button';
    onTv.addEventListener('click', () => rpc('GUI.ActivateWindow', {window: 'games'})
      .then(() => toast('Games opened on the TV')).catch(e => toast(e.message, true)));
    view.replaceChildren(head);
    let files = [];
    try {
      const r = await rpc('Files.GetDirectory', {directory: GAMES_ROOT + (sub ? sub + '/' : ''), media: 'files'});
      files = (r && r.files) || [];
    } catch (e) {
      if (token !== navToken) return;
      setHero(title, 'Could not read the games folder: ' + e.message, '', '');
      return;
    }
    if (token !== navToken) return;
    const keys = el('div', 'keys');
    keys.append(onTv);
    const name = f => (f.label || '').replace(/\.[^.]+$/, '');
    if (!sub) {
      for (const [id, label] of Object.entries(GAME_SYSTEMS)) {
        const n = files.find(f => f.filetype === 'directory' && f.label === id);
        if (!n) continue;
        const b = el('button', null, label);
        b.type = 'button';
        b.addEventListener('click', () => go('#games/' + id));
        keys.append(b);
      }
    } else {
      for (const f of files.filter(f => f.filetype !== 'directory' && !/\.(txt|md|nfo|jpg|png)$/i.test(f.label || ''))) {
        const b = el('button', null, name(f));
        b.type = 'button';
        b.addEventListener('click', () => rpc('Player.Open', {item: {file: f.file}})
          .then(() => toast('Starting ' + name(f) + ' on the TV')).catch(e => toast(e.message, true)));
        keys.append(b);
      }
    }
    const count = keys.children.length - 1;
    setHero(title, sub ? (count ? plural(count, 'game') + '  •  plays on the TV with a controller' : 'No games here yet')
      : 'Pick a system. Games play on the TV with a controller.', '', '');
    const note = el('p', 'empty', sub && !count
      ? 'Copy your own game files into the ' + sub + ' folder of the Emulators share on the Kodi box.'
      : 'Add your own game files over the network: \\\\<kodi box>\\Emulators\\roms\\<system>.');
    view.replaceChildren(head, keys, note);
    autofocus(keys.children[1] || onTv);
  }

  // ---------- Router ----------
  function go(hash, replace) {
    if (location.hash === hash) return route();
    if (replace) { history.replaceState(null, '', hash); route(); } else location.hash = hash;
  }
  function route() {
    const token = ++navToken;
    closeSheet();
    const h = location.hash.replace(/^#/, '');
    const [name, ...rest] = h.split('/');
    const arg = rest.join('/');
    window.scrollTo(0, 0);
    if (name === 'browse' && Object.hasOwn(LIBRARY, arg)) {
      const titles = {movies: 'Movies', shows: 'TV Shows', streaming: 'Streaming'};
      return renderGrid(titles[arg], LIBRARY[arg], token);
    }
    if (name === 'dir') {
      const d = decodePath(arg);
      if (d && typeof d.p === 'string' && /^(plugin|pvr|videodb):\/\//.test(d.p)) {
        return renderGrid(d.t || 'Browse', d.p, token, typeof d.tv === 'string' && d.tv.startsWith('plugin://') ? d.tv : '');
      }
    }
    if (name === 'find' && Object.hasOwn(FINDERS, decodeURIComponent(rest[0] || ''))) {
      return renderFind(decodeURIComponent(rest[0]), decodeURIComponent(rest.slice(1).join('/')), token);
    }
    if (name === 'channels') return renderChannels(token, arg === 'pick', rest[0] === 'genre' ? rest[1] || '' : '');
    if (name === 'search') return renderSearch(decodeURIComponent(arg || ''), token);
    if (name === 'adv') return renderAdvanced(arg, token);
    if (name === 'remote') return renderRemote();
    if (name === 'power') return renderPower();
    if (name === 'games') return renderGames(arg, token);
    if (name === 'favorites') return renderFavorites(token, arg);
    if (name === 'logo' && rest[0]) return renderLogo(decodeURIComponent(rest[0]), decodeURIComponent(rest.slice(1).join('/')), token);
    return renderHome(token);
  }

  // ---------- TV-style keyboard navigation ----------
  function focusables(container) {
    return [...container.querySelectorAll(':scope > button:not([hidden]), :scope > a')];
  }
  function moveVertical(dir) {
    const cur = document.activeElement;
    const groups = [...view.querySelectorAll('[data-nav="row"]')].filter(g => focusables(g).length);
    const inRow = cur && cur.parentElement && cur.parentElement.dataset.nav === 'row' ? cur.parentElement : null;
    if (!inRow) return false;
    const i = groups.indexOf(inRow);
    const target = groups[i + dir];
    if (!target) { if (dir < 0) window.scrollTo({top: 0, behavior: 'smooth'}); return true; }
    const x = cur.getBoundingClientRect().left;
    let best = null, bestD = Infinity;
    for (const n of focusables(target)) {
      const d = Math.abs(n.getBoundingClientRect().left - x);
      if (d < bestD) { best = n; bestD = d; }
    }
    if (best) { best.focus({preventScroll: true}); best.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'smooth'}); }
    return true;
  }
  function moveGrid(cur, key) {
    const items = focusables(cur.parentElement);
    const i = items.indexOf(cur);
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const n = items[i + (key === 'ArrowLeft' ? -1 : 1)];
      if (n) { n.focus({preventScroll: true}); n.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'}); }
      return true;
    }
    if (cur.parentElement.dataset.nav !== 'grid') return false;
    const r = cur.getBoundingClientRect();
    const dir = key === 'ArrowDown' ? 1 : -1;
    let best = null, bestD = Infinity;
    for (const n of items) {
      const nr = n.getBoundingClientRect();
      if (dir > 0 ? nr.top <= r.top + 5 : nr.top >= r.top - 5) continue;
      const d = Math.abs(nr.top - r.top) * 4 + Math.abs(nr.left - r.left);
      if (d < bestD) { best = n; bestD = d; }
    }
    if (best) { best.focus({preventScroll: true}); best.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    else if (dir < 0) { const b = view.querySelector('.back'); if (b) b.focus(); }
    return true;
  }
  // jmb-nav: move focus to the nearest visible control in the arrow's direction.
  function spatialMove(key, scope) {
    const cur = document.activeElement;
    const els = [...scope.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(n =>
      n !== cur && !n.disabled && n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden' && !n.closest('[hidden]'));
    if (!els.length) return false;
    if (!cur || cur === document.body || !scope.contains(cur)) {
      els[0].focus({preventScroll: true}); els[0].scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'});
      return true;
    }
    const r = cur.getBoundingClientRect();
    const horiz = key === 'ArrowLeft' || key === 'ArrowRight';
    const sign = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
    let best = null, bestD = Infinity;
    for (const n of els) {
      const nr = n.getBoundingClientRect();
      if (!nr.width && !nr.height) continue;
      // gap along the arrow's direction; must be ahead of the current control
      const ahead = horiz ? (sign > 0 ? nr.left - r.right : r.left - nr.right) : (sign > 0 ? nr.top - r.bottom : r.top - nr.bottom);
      const centre = horiz ? (sign > 0 ? nr.left - r.left : r.right - nr.right) : (sign > 0 ? nr.top - r.top : r.bottom - nr.bottom);
      if (ahead < -4 && centre <= 4) continue;
      if (centre <= 4) continue;
      const overlap = horiz ? Math.min(r.bottom, nr.bottom) - Math.max(r.top, nr.top) : Math.min(r.right, nr.right) - Math.max(r.left, nr.left);
      const side = overlap > 0 ? 0 : -overlap;
      const d = Math.max(ahead, 0) + side * 3 + (overlap > 0 ? 0 : 40);
      if (d < bestD) { best = n; bestD = d; }
    }
    if (!best) return false;
    best.focus({preventScroll: true});
    best.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'});
    return true;
  }
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      if (!$('sheet').hidden) { closeSheet(); e.preventDefault(); return; }
      if (location.hash && location.hash !== '#home') { history.back(); e.preventDefault(); }
      return;
    }
    if (!/^Arrow/.test(e.key)) return;
    const sheetOpen = !$('sheet').hidden;
    const cur = document.activeElement;
    // Text boxes keep left/right for the cursor; up/down move out of them.
    if (cur && (cur.tagName === 'INPUT' || cur.tagName === 'TEXTAREA') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
    if (cur && cur.tagName === 'SELECT') return;
    if (!sheetOpen && location.hash === '#remote') {
      // On the Remote page the arrow keys steer the TV, like the remote's d-pad.
      rpc('Input.' + e.key.slice(5)).catch(err => toast(err.message, true));
      e.preventDefault();
      return;
    }
    // jmb-nav: rows and grids keep their own moves; anything else (detail card, header, search, edges) uses nearest-in-direction.
    const before = document.activeElement;
    const parentNav = !sheetOpen && cur && cur.parentElement && cur.parentElement.dataset.nav;
    if (parentNav) {
      if (parentNav === 'row' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) moveVertical(e.key === 'ArrowDown' ? 1 : -1);
      else moveGrid(cur, e.key);
    }
    if (document.activeElement !== before || spatialMove(e.key, sheetOpen ? $('sheet') : document.body)) e.preventDefault();
  });

  // ---------- Header: clock, weather, now playing ----------
  function tickClock() {
    const d = new Date();
    $('clock').textContent = d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) + '  •  ' +
      d.toLocaleDateString([], {weekday: 'long', month: 'short', day: 'numeric'});
  }
  async function loadWeather() {
    try {
      const w = await rpc('XBMC.GetInfoLabels', {labels: ['Weather.Temperature', 'Weather.Conditions', 'Weather.Location', 'System.FriendlyName']});
      if (w['System.FriendlyName']) $('device-name').textContent = w['System.FriendlyName'];
      if (!w['Weather.Temperature'] || /busy/i.test(w['Weather.Temperature'])) return;
      $('weather-temp').textContent = w['Weather.Temperature'];
      $('weather-text').textContent = [w['Weather.Conditions'], w['Weather.Location']].filter(Boolean).join('  •  ');
      $('weather').hidden = false;
    } catch { /* weather is optional */ }
  }
  let nowPlayer = null;
  // jmb-queue: a shuffle leaves its episode queue in Kodi's video playlist. Pressing Play with nothing on later
  // restarts that old queue from its first episode, so the same episodes come back. Clear it once the TV is idle.
  let idleSince = 0;
  async function clearOldQueue() {
    try {
      const players = await rpc('Player.GetActivePlayers');
      if ((players || []).length) return false;
      const r = await rpc('Playlist.GetItems', {playlistid: 1, limits: {start: 0, end: 1}});
      if (!r || !r.limits || !r.limits.total) return false;
      await rpc('Playlist.Clear', {playlistid: 1});
      return true;
    } catch { return false; }
  }
  async function playPauseKey() {
    if (await clearOldQueue()) return toast('Nothing is playing, so there is nothing to pause or resume.');
    rpc('Input.ExecuteAction', {action: 'playpause'}).catch(e => toast(e.message, true));
  }
  async function pollNow() {
    try {
      const players = await rpc('Player.GetActivePlayers');
      const p = (players || []).find(x => x.type === 'video') || (players || [])[0];
      if (!p) {
        nowPlayer = null; $('now').hidden = true; document.body.classList.remove('has-now');
        // Wait out the short gap between two episodes of a queue before treating the TV as idle.
        if (!idleSince) idleSince = Date.now();
        else if (idleSince > 0 && Date.now() - idleSince > 15000) { idleSince = -1; clearOldQueue(); }
        return;
      }
      idleSince = 0;
      nowPlayer = p.playerid;
      const [{item}, props] = await Promise.all([
        rpc('Player.GetItem', {playerid: p.playerid, properties: ['title', 'showtitle', 'season', 'episode', 'thumbnail', 'art', 'channel']}),
        rpc('Player.GetProperties', {playerid: p.playerid, properties: ['percentage', 'speed', 'time', 'totaltime', 'live']})
      ]);
      const title = item.showtitle || item.title || item.label || 'Playing';
      const sub = item.channel ? item.channel : item.episode > 0 ? 'S' + item.season + 'E' + item.episode + '  •  ' + (item.title || '') : item.title !== title ? item.title : '';
      $('now-title').textContent = title;
      const t = props.time, tt = props.totaltime;
      const clock = t && tt && tt.hours + tt.minutes + tt.seconds > 0
        ? (t.hours ? t.hours + ':' : '') + pad(t.minutes) + ':' + pad(t.seconds) + ' / ' + (tt.hours ? tt.hours + ':' : '') + pad(tt.minutes) + ':' + pad(tt.seconds) : '';
      $('now-sub').textContent = ['Now on the TV', sub, clock].filter(Boolean).join('  •  ');
      $('now-progress').style.width = (props.percentage || 0) + '%';
      $('now-toggle').textContent = props.speed === 0 ? '▶' : '❚❚';
      const pic = art(item, 'poster', 'tvshow.poster', 'thumb', 'thumbnail');
      if (pic) $('now-art').src = pic; else $('now-art').removeAttribute('src');
      $('now').hidden = false;
      document.body.classList.add('has-now');
    } catch { /* keep last state */ }
  }
  document.querySelectorAll('[data-player]').forEach(b => b.addEventListener('click', async () => {
    if (nowPlayer == null) return;
    const a = b.dataset.player;
    try {
      if (a === 'toggle') await rpc('Player.PlayPause', {playerid: nowPlayer});
      if (a === 'stop') await rpc('Player.Stop', {playerid: nowPlayer});
      if (a === 'back') await rpc('Player.Seek', {playerid: nowPlayer, value: {seconds: -30}});
      if (a === 'forward') await rpc('Player.Seek', {playerid: nowPlayer, value: {seconds: 30}});
    } catch (e) { toast(e.message, true); }
    setTimeout(pollNow, 400);
  }));

  // ---------- Start ----------
  $('sheet-close').addEventListener('click', closeSheet);
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });
  if (!live) {
    const device = params.get('device');
    const banner = $('banner');
    banner.hidden = false;
    banner.append(el('strong', null, 'Preview with sample titles. '));
    banner.append('This page is running from GitHub, which can\'t reach Kodi directly. ');
    if (Object.hasOwn(DEVICES, device)) {
      const a = el('a', null, 'Open the live Enhanced menu on your Kodi');
      a.href = 'http://' + DEVICES[device] + ':' + KODI_PORT + '/addons/webinterface.jmediabox/';
      banner.append(a, ' (Tailscale must be on).');
    } else banner.append('Open it from Connect → Enhanced menu to control your TV.');
    $('device-name').textContent = 'Preview';
  }

  // ---------- jmb-mini: compact TV remote in the header ----------
  function buildMini() {
    const box = $('mini');
    if (!box) return;
    const send = (m, p) => rpc(m, p).catch(e => toast(e.message, true));
    const act = a => () => send('Input.ExecuteAction', {action: a});
    const btn = (label, fn, cls, aria, sub) => {
      const b = el('button', 'm ' + (cls || ''));
      b.type = 'button';
      b.append(el('span', 'mi', label));
      if (sub) b.append(el('small', '', sub));
      if (aria) { b.setAttribute('aria-label', aria); b.title = aria; }
      b.addEventListener('click', fn);
      return b;
    };
    const pad = el('div', 'mini-pad');
    pad.append(
      btn('+', () => send('Application.SetVolume', {volume: 'increment'}), '', 'Volume up'),
      btn('⏯', playPauseKey, '', 'Play or pause'),
      btn('▲', () => send('Input.Up'), '', 'Up'),
      btn('☰', () => send('Input.ContextMenu'), '', 'Menu'),
      btn('+', act('channelup'), '', 'Channel up'),
      btn('🔇', () => send('Application.SetMute', {mute: 'toggle'}), '', 'Mute', 'VOL'),
      btn('◀', () => send('Input.Left'), '', 'Left'),
      btn('OK', () => send('Input.Select'), 'ok', 'OK'),
      btn('▶', () => send('Input.Right'), '', 'Right'),
      btn('▦', () => send('GUI.ActivateWindow', {window: 'tvguide'}), '', 'TV guide', 'CH'),
      btn('−', () => send('Application.SetVolume', {volume: 'decrement'}), '', 'Volume down'),
      btn('↩', () => send('Input.Back'), '', 'Back'),
      btn('▼', () => send('Input.Down'), '', 'Down'),
      btn('ⓘ', () => send('Input.Info'), '', 'Info'),
      btn('−', act('channeldown'), '', 'Channel down'));
    const wide = el('div', 'mini-wide');
    wide.append(
      btn('⌂', () => send('Input.Home'), '', 'TV home', 'Home'),
      btn('⏪', act('rewind'), '', 'Rewind', 'Rewind'),
      btn('⏩', act('fastforward'), '', 'Fast forward', 'Fast forward'));
    const kb = el('form', 'mini-kb');
    const input = el('input');
    input.type = 'text'; input.placeholder = 'Type here, Enter sends to the TV'; input.setAttribute('aria-label', 'Text for the TV keyboard');
    kb.append(input); kb.hidden = true;
    kb.addEventListener('submit', e => {
      e.preventDefault();
      send('Input.SendText', {text: input.value, done: true}).then(() => { input.value = ''; kb.hidden = true; toast('Sent to the TV'); });
    });
    const kbBtn = btn('⌨', () => { kb.hidden = !kb.hidden; if (!kb.hidden) input.focus(); }, 'kbbtn', 'Phone keyboard', 'Phone keyboard');
    const toggle = el('button', 'mini-toggle');
    toggle.type = 'button';
    let collapsed = false;
    try { collapsed = localStorage.getItem('jmbMiniHidden') === '1'; } catch {}
    const apply = () => {
      box.classList.toggle('collapsed', collapsed);
      toggle.textContent = collapsed ? '🎮 Remote' : 'Hide remote';
      toggle.setAttribute('aria-expanded', String(!collapsed));
    };
    toggle.addEventListener('click', () => { collapsed = !collapsed; try { localStorage.setItem('jmbMiniHidden', collapsed ? '1' : '0'); } catch {} apply(); });
    const body = el('div', 'mini-body');
    body.append(pad, wide, kbBtn, kb);
    box.replaceChildren(body, toggle);
    apply();
  }
  buildMini();
  tickClock();
  setInterval(tickClock, 15000);
  loadWeather();
  pollNow();
  setInterval(() => { if (!document.hidden) pollNow(); }, 4000);
  window.addEventListener('hashchange', route);
  route();
})();
