/* ------------------------------------------------------------------
   SONG LIST  (this is the file you edit to add songs)

   Copy one block, change the values, done:

   {
     id: 'pekora-xyz',                     // unique, no spaces
     singer: 'pekora',                     // an id from singers.js
     title: { en: 'Song Title', jp: '曲名' },
     aliases: ['other spelling'],          // optional extra accepted answers
     original: 'Original Artist',          // optional, shown on the answer screen
     file: 'audio/pekora-xyz.mp3',         // your audio file, relative to index.html
     start: 42                             // optional: second where the clips begin (try the chorus)
   },

   A song with NO `file` plays a generated demo melody, so the game works before you add audio.
   The entries below are demo placeholders. Delete them once you have real songs.
   ------------------------------------------------------------------ */
window.QUIZ_SONGS = [
  { id: "towa-001", singer: "towa", title: { en: "-ERROR" }, aliases: ["ERROR"], original: "niki", youtube: "3UV8OZj2olg", file: "audio/towa-001.mp3" },
  { id: "towa-002", singer: "towa", title: { en: "brilliant" }, original: "niki", youtube: "2D0B3wTjE20", file: "audio/towa-002.mp3" },
  { id: "sora-001", singer: "sora", extraSingers: ["suisei"], title: { en: "Hanamuke no Tori", jp: "餞の鳥" }, aliases: ["Bird of Farewell"], original: "D/Zeal", youtube: "5yDNEmcKQFY", file: "audio/sora-001.mp3" },
  { id: "haato-001", singer: "haato", title: { en: "ECHO" }, original: "Crusher-P", youtube: "Z8TnOhIxN90", file: "audio/haato-001.mp3" },
  { id: "haato-002", singer: "haato", title: { en: "Shape Of You" }, original: "Ed Sheeran", youtube: "3AK-z5bxVRs", file: "audio/haato-002.mp3" },
  { id: "okayu-001", singer: "okayu", title: { en: "flos" }, original: "R Sound Design", youtube: "4muYzftomAE", file: "audio/okayu-001.mp3" },
  { id: "shion-001", singer: "shion", title: { en: "KING" }, original: "Kanaria", youtube: "OXAkx5_A9rE", file: "audio/shion-001.mp3" },
  { id: "matsuri-001", singer: "matsuri", title: { en: "Preserved Roses" }, original: "T.M.Revolution × Nana Mizuki", youtube: "1KyLE_Ejf-U", file: "audio/matsuri-001.mp3" },
  { id: "fubuki-001", singer: "fubuki", title: { en: "StaRt" }, original: "Mrs. GREEN APPLE", youtube: "R_gGlLTA3VM", file: "audio/fubuki-001.mp3" },
  { id: "mio-001", singer: "mio", title: { en: "Sparkle", jp: "スパークル" }, original: "RADWIMPS", youtube: "2l_6oIGTrbg", file: "audio/mio-001.mp3" },
  { id: "roboco-003", singer: "roboco", extraSingers: ["mel", "matsuri", "fubuki", "aki", "aqua", "ayame", "subaru", "mio", "shion", "miko", "okayu", "pekora", "rushia", "marine", "flare", "noel"], title: { en: "Onegai Muscle", jp: "お願いマッスル" }, aliases: ["Please Muscle"], original: "Hibiki Sakura & Naruzo Machio", youtube: "O-SXhtYjprc", file: "audio/roboco-003.mp3" },
  { id: "sora-007", singer: "sora", extraSingers: ["suisei", "marine", "flare", "kanata"], title: { en: "Alice in N.Y." }, original: "Hitoshizuku × Yama△", youtube: "Ur0K2WA67jw", file: "audio/sora-007.mp3" },
  { id: "sora-002", singer: "sora", title: { en: "Solar System Disco", jp: "太陽系デスコ" }, aliases: ["Taiyoukei Disco", "Taiyokei Disco", "Taiyoukei Desuko"], original: "Nayutalien", youtube: "wHw3jSvZxNI", file: "audio/sora-002.mp3" },
  { id: "roboco-001", singer: "roboco", title: { en: "Onegai Darlin'", jp: "おねがいダーリン" }, aliases: ["Onegai Darling", "Please Darling"], original: "Nanahoshi Orchestra", youtube: "RJwpJIe5FmY", file: "audio/roboco-001.mp3" },
  { id: "sora-003", singer: "sora", extraSingers: ["azki"], title: { en: "Akatsuki no Kuruma", jp: "暁の車" }, aliases: ["Wheels of Dawn"], original: "FictionJunction YUUKA", youtube: "h7NE6BoTCIA", file: "audio/sora-003.mp3" },
  { id: "subaru-001", singer: "subaru", title: { en: "Koi no Mahou", jp: "恋の魔法" }, aliases: ["Magic of Love"], original: "Panaman (TOKOTOKO)", youtube: "t-Y-UnC2HQo", file: "audio/subaru-001.mp3" },
  { id: "sora-004", singer: "sora", extraSingers: ["roboco"], title: { en: "Remote Control", jp: "リモコン" }, aliases: ["Rimokon"], original: "Jesus-P", youtube: "K7FqZJS-ZwA", file: "audio/sora-004.mp3" },
  { id: "sora-005", singer: "sora", title: { en: "Comet Honeymoon", jp: "彗星ハネムーン" }, aliases: ["Suisei Honeymoon", "Suisei Hanemuun"], original: "Nayutalien", youtube: "ljIov4qdYic", file: "audio/sora-005.mp3" },
  { id: "azki-001", singer: "azki", title: { en: "Orange", jp: "オレンジ" }, aliases: ["Orenji"], original: "Rie Kugimiya, Yui Horie & Eri Kitamura", youtube: "7o_YL35T93w", file: "audio/azki-001.mp3" },
  { id: "fubuki-002", singer: "fubuki", title: { en: "Onegai Muscle", jp: "お願いマッスル" }, aliases: ["Please Muscle"], original: "Hibiki Sakura & Naruzo Machio", youtube: "V8aGtJURz88", file: "audio/fubuki-002.mp3" },
  { id: "suisei-001", singer: "suisei", feat: "+ Hololive 3rd Gen", title: { en: "Saga Jihen", jp: "佐賀事変" }, original: "FranChouChou", youtube: "-wNSFmqhQsU", file: "audio/suisei-001.mp3" },
  { id: "aqua-001", singer: "aqua", title: { en: "Indoor Kei Nara Trackmaker", jp: "インドア系ならトラックメイカー" }, original: "Yunomi & nicamoq", youtube: "-aB6MQU8l1s", file: "audio/aqua-001.mp3" },
  { id: "suisei-002", singer: "suisei", title: { en: "Kakusei", jp: "覚醒" }, aliases: ["Awakening"], original: "Superfly", youtube: "dPTeBvVJ_xY", file: "audio/suisei-002.mp3" },
  { id: "sora-006", singer: "sora", title: { en: "Alien Alien", jp: "エイリアンエイリアン" }, aliases: ["Eirian Eirian"], original: "Nayutalien", youtube: "NT6Pf28eCgQ", file: "audio/sora-006.mp3" },
  { id: "kanata-001", singer: "kanata", title: { en: "Soran Bushi", jp: "ソーラン節" }, original: "Japanese Folk Song", youtube: "b3jcNR2_PF4", file: "audio/kanata-001.mp3" },
  { id: "miko-001", singer: "miko", title: { en: "Ai Kotoba III", jp: "愛言葉Ⅲ" }, aliases: ["Love Words III", "Love Words 3", "Aikotoba 3", "Ai Kotoba 3", "愛言葉3"], ambiguous: ["Ai Kotoba", "Aikotoba", "愛言葉", "Love Words"], original: "DECO*27", youtube: "IZWuK1ljlS0", file: "audio/miko-001.mp3" },
  { id: "shion-002", singer: "shion", extraSingers: ["okayu"], title: { en: "Mrs. Pumpkin's Comical Dream", jp: "Mrs.Pumpkinの滑稽な夢" }, aliases: ["Mrs. Pumpkin no Kokkei na Yume"], original: "Hachi", youtube: "OtpqIXEkMQA", file: "audio/shion-002.mp3", start: 48 },
  { id: "korone-001", singer: "korone", title: { en: "Sweet Magic", jp: "スイートマジック" }, aliases: ["Suito Majikku"], original: "Junky", youtube: "OGYu6Kj3bL0", file: "audio/korone-001.mp3" },
  { id: "shion-003", singer: "shion", title: { en: "Otome Dissection", jp: "乙女解剖" }, aliases: ["Otome Kaibou"], original: "DECO*27", youtube: "5X8WDBEc_PE", file: "audio/shion-003.mp3" },
  { id: "rushia-001", singer: "rushia", title: { en: "Ghost in a Flower", jp: "花に亡霊" }, aliases: ["Hana ni Bourei"], original: "Yorushika", youtube: "eG3UhFBml6k", file: "audio/rushia-001.mp3" },
  { id: "aqua-002", singer: "aqua", title: { en: "Ubiquitous dB" }, original: "Yuna (Sayaka Kanda)", youtube: "0fTmEfBvp50", file: "audio/aqua-002.mp3" },
  { id: "aqua-003", singer: "aqua", title: { en: "Dadadada Tenshi", jp: "ダダダダ天使" }, aliases: ["Dadadada Angel"], original: "Nanawo Akari", youtube: "O8v5S1nhKzo", file: "audio/aqua-003.mp3" },
  { id: "aqua-004", singer: "aqua", title: { en: "One Room Sugar Life", jp: "ワンルームシュガーライフ" }, aliases: ["Wan Rumu Shuga Raifu"], original: "Nanawo Akari", youtube: "UXUn_ZqeM4Q", file: "audio/aqua-004.mp3" },
  { id: "okayu-002", singer: "okayu", title: { en: "Umiyuri Kaiteitan", jp: "ウミユリ海底譚" }, aliases: ["Tale of the Deep-sea Lily"], original: "n-buna", youtube: "0scxODT68X4", file: "audio/okayu-002.mp3" },
  { id: "aqua-005", singer: "aqua", extraSingers: ["okayu"], title: { en: "Turing Love", jp: "チューリングラブ" }, aliases: ["Churingu Rabu"], original: "Nanawo Akari feat. Sou", youtube: "0OtNQEpSeIA", file: "audio/aqua-005.mp3" },
  { id: "pekora-001", singer: "pekora", title: { en: "Discommunication Alien", jp: "ディスコミュ星人" }, aliases: ["Discommu Seijin", "Disukomyu Seijin"], original: "Nanawo Akari", youtube: "AAr2lHZLNyU", file: "audio/pekora-001.mp3" },
  { id: "watame-001", singer: "watame", title: { en: "Bubble Love", jp: "バブルラブ" }, aliases: ["Baburu Rabu"], original: "Linze Silhoueska (Junky)", youtube: "2I3oQIF6UaU", file: "audio/watame-001.mp3" },
  { id: "fubuki-003", singer: "fubuki", title: { en: "Bitter Choco Decoration", jp: "ビターチョコデコレーション" }, aliases: ["Bitaa Choko Dekoreeshon"], original: "syudou", youtube: "V6RROopwuOg", file: "audio/fubuki-003.mp3" },
  { id: "watame-002", singer: "watame", title: { en: "Melancholic", jp: "メランコリック" }, aliases: ["Melancholic -wataAme remix-", "Melancholic wataAme remix", "Merankorikku"], original: "Junky", youtube: "i6woCvMq5Xg", file: "audio/watame-002.mp3" },
  { id: "okayu-003", singer: "okayu", title: { en: "Otome Dissection", jp: "乙女解剖" }, aliases: ["Otome Kaibou"], original: "DECO*27", youtube: "kP08-jP1-7Y", file: "audio/okayu-003.mp3" },
  { id: "shion-004", singer: "shion", title: { en: "Racing into the Night", jp: "夜に駆ける" }, aliases: ["Yoru ni Kakeru"], original: "YOASOBI", youtube: "4X-eZH87BTw", file: "audio/shion-004.mp3" },
  { id: "roboco-002", singer: "roboco", title: { en: "KING" }, original: "Kanaria", youtube: "fY1CQ5kSRxY", file: "audio/roboco-002.mp3" },
  { id: "korone-002", singer: "korone", title: { en: "Love Trial", jp: "恋愛裁判" }, aliases: ["Renai Saiban"], original: "40mP", youtube: "G49bAinM6Lc", file: "audio/korone-002.mp3" },
  { id: "okayu-004", singer: "okayu", title: { en: "Planet Loop", jp: "惑星ループ" }, aliases: ["Wakusei Loop", "Wakusei Rupu"], original: "Nayutalien", youtube: "dXUJ0IDdX28", file: "audio/okayu-004.mp3" },
  { id: "matsuri-002", singer: "matsuri", title: { en: "Hakujitsu", jp: "白日" }, aliases: ["White Day"], original: "King Gnu", youtube: "j84IEsVYGyE", file: "audio/matsuri-002.mp3" },
  { id: "shion-005", singer: "shion", title: { en: "Hakujitsu", jp: "白日" }, aliases: ["White Day"], original: "King Gnu", youtube: "NO66dNMwmbU", file: "audio/shion-005.mp3" },
  { id: "kanata-002", singer: "kanata", title: { en: "Uma to Shika", jp: "馬と鹿" }, aliases: ["Horse and Deer"], original: "Kenshi Yonezu", youtube: "tGXZNHNhI0I", file: "audio/kanata-002.mp3" },
  { id: "korone-003", singer: "korone", extraSingers: ["okayu"], title: { en: "Hyadain no Joujou Yuujou", jp: "ヒャダインのじょーじょーゆーじょー" }, aliases: ["Hyadain no Jojo Yujo"], original: "Hyadain", youtube: "MiuFIzr8bR0", file: "audio/korone-003.mp3" }
];
