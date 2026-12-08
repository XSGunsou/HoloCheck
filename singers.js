/* ------------------------------------------------------------------
   SINGER ROSTER  (add a singer once, then reuse the id in songs.js)

   id       short unique id, used by songs.js
   branch   'JP' | 'EN' | 'ID'  (used by the "Singers from" filter; any text works)
   en       English name, family name first as in her credits: 'Usada Pekora'
   jp       Japanese name split into parts: ['兎田', 'ぺこら']
   aliases  optional extra spellings that should also be accepted
   color    avatar color on the answer screen

   Accepted automatically: full name (both orders, English and Japanese), each part alone,
   hiragana/katakana mixed freely, case and spacing ignored.
   ------------------------------------------------------------------ */
window.QUIZ_SINGERS = [
  // hololive Japan
  { id: 'sora',    branch: 'JP', en: 'Tokino Sora',      jp: ['ときの', 'そら'],     color: '#3b82f6' },
  { id: 'azki',    branch: 'JP', en: 'AZKi',             jp: ['アズキ'],             color: '#ec4899', aliases: ['あずき'] },
  { id: 'suisei',  branch: 'JP', en: 'Hoshimachi Suisei', jp: ['星街', 'すいせい'],   color: '#4f6df5', aliases: ['sui'] },
  { id: 'fubuki',  branch: 'JP', en: 'Shirakami Fubuki', jp: ['白上', 'フブキ'],     color: '#38bdf8' },
  { id: 'miko',    branch: 'JP', en: 'Sakura Miko',      jp: ['さくら', 'みこ'],     color: '#f472b6' },
  { id: 'aqua',    branch: 'JP', en: 'Minato Aqua',      jp: ['湊', 'あくあ'],       color: '#ec4899' },
  { id: 'marine',  branch: 'JP', en: 'Houshou Marine',   jp: ['宝鐘', 'マリン'],     color: '#dc2626' },
  { id: 'pekora',  branch: 'JP', en: 'Usada Pekora',     jp: ['兎田', 'ぺこら'],     color: '#60a5fa', aliases: ['peko'] },
  { id: 'rushia',  branch: 'JP', en: 'Uruha Rushia',     jp: ['潤羽', 'るしあ'],     color: '#10b981' },
  { id: 'noel',    branch: 'JP', en: 'Shirogane Noel',   jp: ['白銀', 'ノエル'],     color: '#94a3b8' },
  { id: 'flare',   branch: 'JP', en: 'Shiranui Flare',   jp: ['不知火', 'フレア'],   color: '#f59e0b' },
  { id: 'kanata',  branch: 'JP', en: 'Amane Kanata',     jp: ['天音', 'かなた'],     color: '#8b9cf7' },
  { id: 'subaru',  branch: 'JP', en: 'Oozora Subaru',    jp: ['大空', 'スバル'],     color: '#eab308' },
  { id: 'ayame',   branch: 'JP', en: 'Nakiri Ayame',     jp: ['百鬼', 'あやめ'],     color: '#e11d48' },
  { id: 'shion',   branch: 'JP', en: 'Murasaki Shion',   jp: ['紫咲', 'シオン'],     color: '#7c3aed' },
  { id: 'lamy',    branch: 'JP', en: 'Yukihana Lamy',    jp: ['雪花', 'ラミィ'],     color: '#22d3ee' },
  { id: 'botan',   branch: 'JP', en: 'Shishiro Botan',   jp: ['獅白', 'ぼたん'],     color: '#64748b' },
  { id: 'polka',   branch: 'JP', en: 'Omaru Polka',      jp: ['尾丸', 'ポルカ'],     color: '#d946ef' },
  { id: 'nene',    branch: 'JP', en: 'Momosuzu Nene',    jp: ['桃鈴', 'ねね'],       color: '#fb923c' },
  { id: 'koyori',  branch: 'JP', en: 'Hakui Koyori',     jp: ['博衣', 'こより'],     color: '#f43f5e' },

  // more hololive Japan
  { id: 'watame',  branch: 'JP', en: 'Tsunomaki Watame', jp: ['角巻', 'わため'],     color: '#f5c542' },
  { id: 'towa',    branch: 'JP', en: 'Tokoyami Towa',    jp: ['常闇', 'トワ'],       color: '#8b5cf6' },
  { id: 'roboco',  branch: 'JP', en: 'Roboco',           jp: ['ロボ子'],           color: '#e11d74', aliases: ['robocosan', 'ロボ子さん'] },
  { id: 'chloe',   branch: 'JP', en: 'Sakamata Chloe',   jp: ['沙花叉', 'クロヱ'],   color: '#334155' },
  { id: 'laplus',  branch: 'JP', en: 'La+ Darknesss',    jp: ['ラプラス', 'ダークネス'], color: '#7c3aed', aliases: ['laplus', 'laplus darknesss'] },
  { id: 'lui',     branch: 'JP', en: 'Takane Lui',       jp: ['鷹嶺', 'ルイ'],       color: '#be123c' },
  { id: 'iroha',   branch: 'JP', en: 'Kazama Iroha',     jp: ['風真', 'いろは'],     color: '#0ea5e9' },
  { id: 'matsuri', branch: 'JP', en: 'Natsuiro Matsuri', jp: ['夏色', 'まつり'],     color: '#f97316' },
  { id: 'haato',   branch: 'JP', en: 'Akai Haato',       jp: ['赤井', 'はあと'],     color: '#ef4444' },
  { id: 'aki',     branch: 'JP', en: 'Aki Rosenthal',    jp: ['アキ', 'ローゼンタール'], color: '#f59e0b' },
  { id: 'mel',     branch: 'JP', en: 'Yozora Mel',       jp: ['夜空', 'メル'],       color: '#eab308' },
  { id: 'mio',     branch: 'JP', en: 'Ookami Mio',       jp: ['大神', 'ミオ'],       color: '#dc2626' },
  { id: 'okayu',   branch: 'JP', en: 'Nekomata Okayu',   jp: ['猫又', 'おかゆ'],     color: '#8b5cf6' },
  { id: 'korone',  branch: 'JP', en: 'Inugami Korone',   jp: ['戌神', 'ころね'],     color: '#d97706' },
  { id: 'choco',   branch: 'JP', en: 'Yuzuki Choco',     jp: ['癒月', 'ちょこ'],     color: '#c026d3' },
  { id: 'ririka',  branch: 'JP', en: 'Ichijou Ririka',   jp: ['一条', '莉々華'],     color: '#be185d' },
  { id: 'kanade',  branch: 'JP', en: 'Otonose Kanade',   jp: ['音乃瀬', '奏'],       color: '#db2777' },
  { id: 'raden',   branch: 'JP', en: 'Juufuutei Raden',  jp: ['儒烏風亭', 'らでん'], color: '#0f766e' },
  { id: 'hajime',  branch: 'JP', en: 'Todoroki Hajime',  jp: ['轟', 'はじめ'],       color: '#6366f1' },
  { id: 'ao',      branch: 'JP', en: 'Hiodoshi Ao',      jp: ['火威', '青'],         color: '#1d4ed8' },

  // hololive English
  { id: 'calli',   branch: 'EN', en: 'Mori Calliope',    jp: ['森', 'カリオペ'],     color: '#be123c', aliases: ['calli'] },
  { id: 'kiara',   branch: 'EN', en: 'Takanashi Kiara',  jp: ['小鳥遊', 'キアラ'],   color: '#ea580c' },
  { id: 'ina',     branch: 'EN', en: "Ninomae Ina'nis",  jp: ['一伊那尓栖'],         color: '#7e22ce', aliases: ['ina'] },
  { id: 'gura',    branch: 'EN', en: 'Gawr Gura',        jp: ['ガウル', 'グラ'],     color: '#2563eb' },
  { id: 'ame',     branch: 'EN', en: 'Watson Amelia',    jp: ['ワトソン', 'アメリア'], color: '#ca8a04', aliases: ['ame'] },

  { id: 'irys',    branch: 'EN', en: 'IRyS',             jp: ['アイリス'],           color: '#c026d3' },
  { id: 'fauna',   branch: 'EN', en: 'Ceres Fauna',      jp: ['セレス', 'ファウナ'], color: '#16a34a' },
  { id: 'kronii',  branch: 'EN', en: 'Ouro Kronii',      jp: ['オーロ', 'クロニー'], color: '#1e40af' },
  { id: 'mumei',   branch: 'EN', en: 'Nanashi Mumei',    jp: ['七詩', 'ムメイ'],     color: '#a16207' },
  { id: 'baelz',   branch: 'EN', en: 'Hakos Baelz',      jp: ['ハコス', 'ベールズ'], color: '#dc2626' },
  { id: 'sana',    branch: 'EN', en: 'Tsukumo Sana',     jp: ['九十九', '佐命'],     color: '#f59e0b' },
  { id: 'shiori',  branch: 'EN', en: 'Shiori Novella',   jp: ['シオリ', 'ノヴェラ'], color: '#4338ca' },
  { id: 'bijou',   branch: 'EN', en: 'Koseki Bijou',     jp: ['古石', 'ビジュー'],   color: '#a855f7' },
  { id: 'nerissa', branch: 'EN', en: 'Nerissa Ravencroft', jp: ['ネリッサ', 'レイヴンクロフト'], color: '#be123c' },

  // hololive Indonesia
  { id: 'moona',   branch: 'ID', en: 'Moona Hoshinova',  jp: ['ムーナ', 'ホシノヴァ'], color: '#a855f7' },
  { id: 'iofi',    branch: 'ID', en: 'Airani Iofifteen', jp: ['アイラニ', 'イオフィフティーン'], color: '#16a34a', aliases: ['iofi'] },
  { id: 'ollie',   branch: 'ID', en: 'Kureiji Ollie',    jp: ['クレイジー', 'オリー'], color: '#dc2626' },
  { id: 'risu',    branch: 'ID', en: 'Ayunda Risu',      jp: ['アユンダ', 'リス'],   color: '#d97706' },
  { id: 'reine',   branch: 'ID', en: 'Pavolia Reine',    jp: ['パヴォリア', 'レイネ'], color: '#0891b2' },
  { id: 'anya',    branch: 'ID', en: 'Anya Melfissa',    jp: ['アーニャ', 'メルフィッサ'], color: '#f59e0b' }
];
