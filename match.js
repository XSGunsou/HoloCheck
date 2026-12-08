/* Answer matching. Pure functions, no DOM, so it can be tested in Node. */
(function (root) {
  'use strict';

  // Lowercase, unify width, turn katakana into hiragana, drop everything that is not a letter or digit.
  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); })
      .replace(/[^\p{L}\p{N}]/gu, '');
  }

  var KANA_MAP = {
    きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',
    にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',
    りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',
    びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo',
    ふぁ:'fa',ふぃ:'fi',ふぇ:'fe',ふぉ:'fo',てぃ:'ti',でぃ:'di',うぃ:'wi',うぇ:'we',うぉ:'wo',
    ゔぁ:'va',ゔぃ:'vi',ゔぇ:'ve',ゔぉ:'vo',しぇ:'she',じぇ:'je',ちぇ:'che',
    あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',
    さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',
    な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',
    ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',
    ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'wo',ん:'n',
    が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',
    だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',
    ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',ゔ:'vu',
    ぁ:'a',ぃ:'i',ぅ:'u',ぇ:'e',ぉ:'o',ゃ:'ya',ゅ:'yu',ょ:'yo'
  };

  function kanaToRomaji(s) {
    var h = String(s == null ? '' : s)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    if (!/[ぁ-んー]/.test(h)) return '';
    var out = '';
    for (var i = 0; i < h.length; i++) {
      var c = h[i];
      if (c === 'ー') {
        var m = out.match(/[aeiou]$/);
        if (m) out += m[0];
        continue;
      }
      if (c === 'っ') {
        var next2 = KANA_MAP[h.slice(i + 1, i + 3)] || KANA_MAP[h[i + 1]] || '';
        if (next2 && /^[a-z]/.test(next2)) out += next2[0];
        continue;
      }
      var two = h.slice(i, i + 2);
      if (KANA_MAP[two]) { out += KANA_MAP[two]; i++; continue; }
      if (KANA_MAP[c]) { out += KANA_MAP[c]; continue; }
      if (/[a-z0-9]/.test(c)) out += c;
    }
    return out;
  }

  function foldRomaji(s) {
    var n = norm(s);
    var rm = n.match(/^(.*?)(iii|ii)$/);
    var head = rm ? rm[1] : n;
    var tail = rm ? rm[2] : '';
    return head
      .replace(/si/g, 'shi').replace(/ti/g, 'chi').replace(/tu/g, 'tsu').replace(/hu/g, 'fu')
      .replace(/zi/g, 'ji').replace(/sy/g, 'sh').replace(/ty/g, 'ch').replace(/zy/g, 'j')
      .replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/oh/g, 'o')
      .replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/uu/g, 'u').replace(/ee/g, 'e') + tail;
  }

  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      var cur = [i];
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function typoBudget(len) { return len >= 10 ? 2 : len >= 5 ? 1 : 0; }

  /* Every accepted spelling of a singer: full name in both orders, each part alone, JP and EN, romaji, plus extras. */
  function singerAliases(s) {
    var set = new Set();
    function add(t) {
      var n = norm(t); if (n) set.add(n);
      var r = kanaToRomaji(t); if (r) { set.add(r); set.add(foldRomaji(r)); }
      if (/^[a-z0-9\s\-']+$/i.test(String(t || ''))) {
        var f = foldRomaji(t); if (f) set.add(f);
      }
    }
    var en = String(s.en || '').split(/\s+/).filter(Boolean);
    var jp = Array.isArray(s.jp) ? s.jp : (s.jp ? [s.jp] : []);
    add(en.join(' '));
    add(en.slice().reverse().join(' '));
    en.forEach(add);
    add(jp.join(''));
    add(jp.slice().reverse().join(''));
    jp.forEach(add);
    (s.aliases || []).forEach(add);
    return Array.from(set);
  }

  /* Every accepted spelling of a song title, with and without bracketed text such as "(Cover)", plus romaji. */
  function songCandidates(song) {
    var set = new Set();
    function add(t) {
      if (!t) return;
      var raw = String(t);
      var clean = raw.replace(/[(（\[【][^)）\]】]*[)）\]】]/g, '');
      [raw, clean].forEach(function (v) {
        var n = norm(v); if (n) set.add(n);
        var r = kanaToRomaji(v); if (r) { set.add(r); set.add(foldRomaji(r)); }
        if (/^[a-z0-9\s\-']+$/i.test(v)) {
          var f = foldRomaji(v); if (f) set.add(f);
        }
      });
    }
    var t = song.title || {};
    add(t.en); add(t.jp);
    (song.aliases || []).forEach(add);
    return Array.from(set);
  }

  function trailingVer(s) {
    var m = String(s || '').match(/(iii|ii|\d+)$/);
    if (!m) return '';
    return m[1] === 'iii' ? '3' : (m[1] === 'ii' ? '2' : m[1]);
  }

  /* guess: raw text. cands: normalized candidates.
     opts.typo: allow small typos (default true). opts.partial: accept a long enough piece of a title. */
  function matches(guess, cands, opts) {
    opts = opts || {};
    var typo = opts.typo !== false;
    var g = norm(guess);
    if (!g) return false;
    var gf = /^[a-z0-9]+$/.test(g) ? foldRomaji(g) : g;
    var vg = trailingVer(g);
    return cands.some(function (c) {
      if (g === c || gf === c) return true;
      var vc = trailingVer(c);
      if ((vc || vg) && vg !== vc) return false;
      if (opts.partial && g.length >= 4 && g.length >= c.length * 0.6 && (c.indexOf(g) !== -1 || c.indexOf(gf) !== -1)) return true;
      if (!typo) return false;
      var t = typoBudget(c.length);
      return t > 0 && Math.abs(g.length - c.length) <= t && (lev(g, c) <= t || lev(gf, c) <= t);
    });
  }

  /* Search songs by title (EN/JP/romaji/aliases), Hololive singer(s), or original artist. */
  function searchSongs(query, songs, singerById, limit) {
    var tokens = String(query || '').trim().split(/\s+/).map(norm).filter(Boolean);
    if (!tokens.length) return [];
    var scored = [];
    songs.forEach(function (song) {
      var sg = singerById[song.singer];
      var extra = Array.isArray(song.extraSingers) ? song.extraSingers : [];
      var titles = song._cands || songCandidates(song);
      var sAliases = sg ? (sg._aliases || singerAliases(sg)) : [];
      extra.forEach(function (eid) {
        var esg = singerById[eid];
        if (esg) sAliases = sAliases.concat(esg._aliases || singerAliases(esg));
      });
      if (song.artist) {
        [song.artist, song.artistJp].concat(song.artistAliases || []).forEach(function (a) {
          var na = norm(a); if (na) sAliases.push(na);
          var r = kanaToRomaji(a); if (r) { sAliases.push(r); sAliases.push(foldRomaji(r)); }
        });
      }
      if (song.feat) {
        var nf = norm(song.feat); if (nf) sAliases.push(nf);
      }
      if (Array.isArray(song.tags)) {
        song.tags.forEach(function (tg) { var nt = norm(tg); if (nt) sAliases.push(nt); });
      }
      var orig = norm(song.original);
      var allFields = titles.concat(sAliases).concat(orig ? [orig] : []);
      var bestRank = 999;
      var ok = tokens.every(function (tok) {
        var tokF = /^[a-z0-9]+$/.test(tok) ? foldRomaji(tok) : tok;
        var matched = false;
        allFields.forEach(function (f, idx) {
          var pos = f.indexOf(tok);
          if (pos < 0 && tokF !== tok) pos = f.indexOf(tokF);
          if (pos >= 0) {
            matched = true;
            var rank = (pos === 0 ? 0 : 2) + (idx < titles.length ? 0 : 1);
            if (rank < bestRank) bestRank = rank;
          }
        });
        return matched;
      });
      if (ok) scored.push({ song: song, rank: bestRank });
    });
    scored.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      var ta = (a.song.title.en || a.song.title.jp || '');
      var tb = (b.song.title.en || b.song.title.jp || '');
      return ta.localeCompare(tb);
    });
    return scored.slice(0, limit || 12).map(function (x) { return x.song; });
  }

  var api = { norm: norm, lev: lev, kanaToRomaji: kanaToRomaji, singerAliases: singerAliases, songCandidates: songCandidates, matches: matches, searchSongs: searchSongs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuizMatch = api;
})(typeof window !== 'undefined' ? window : globalThis);
