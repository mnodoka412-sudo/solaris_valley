window.GAME_DATA = {
  SEASONS: ["春", "夏", "秋", "冬"],
  CROPS: {
    turnip: { id: "turnip", name: "スカイ蕪", days: 2, seedCost: 15, sell: 45, seasons: [0,1,2,3], color: "#e8f4f8", icon: "🌱", desc: "どの季節でもすぐ育つ天空島の定番作物。" },
    strawberry: { id: "strawberry", name: "星苺", days: 3, seedCost: 35, sell: 110, seasons: [0,1], color: "#ff5c7c", icon: "🍓", desc: "朝露を吸って輝く甘い果実。住民に大人気。" },
    sunwheat: { id: "sunwheat", name: "太陽麦", days: 4, seedCost: 45, sell: 155, seasons: [1,2], color: "#f5c542", icon: "🌾", desc: "パンや魔導燃料にも使われる黄金の穂。" },
    moonberry: { id: "moonberry", name: "月光ベリー", days: 5, seedCost: 70, sell: 260, seasons: [2,3], color: "#9c7aff", icon: "🫐", desc: "夜に淡く発光する希少な果実。" },
    crystalflower: { id: "crystalflower", name: "虹結晶花", days: 6, seedCost: 120, sell: 480, seasons: [0,1,2,3], color: "#5be3ff", icon: "💎", desc: "浮遊島の核と共鳴して咲く伝説の花。" }
  },
  BUILDINGS: {
    house: { id: "house", name: "木造コテージ", costG: 180, costWood: 8, costStone: 4, dailyG: 20, pop: 1, icon: "🏠", desc: "島に温もりを与える家。毎日家賃収入 +20G。" },
    bakery: { id: "bakery", name: "風車ベーカリー", costG: 320, costWood: 12, costStone: 8, dailyG: 48, pop: 1, icon: "🥐", desc: "焼きたてパンの香りが漂う店。毎日 +48G。" },
    smithy: { id: "smithy", name: "星屑の鍛冶屋", costG: 480, costWood: 10, costStone: 18, dailyG: 75, pop: 1, icon: "⚒️", desc: "鉱石を加工して高値で売る。毎日 +75G・採掘効率UP。" },
    greenhouse: { id: "greenhouse", name: "ガラス温室", costG: 620, costWood: 14, costStone: 16, dailyG: 90, pop: 1, icon: "🏡", desc: "季節を問わず作物の成長が速まる。毎日 +90G。" },
    tower: { id: "tower", name: "天文台タワー", costG: 950, costWood: 18, costStone: 28, dailyG: 150, pop: 2, icon: "🔭", desc: "星空と風の軌道を観測する象徴塔。毎日 +150G。" },
    beacon: { id: "beacon", name: "ソラリス灯台", costG: 1600, costWood: 25, costStone: 35, dailyG: 280, pop: 3, icon: "🗼", desc: "雲海を越えて島同士を繋ぐ光の灯台。毎日 +280G。" }
  },
  VILLAGERS: [
    { id: "lyra", name: "ライラ", role: "空の郵便屋", color: "#5bc0eb", fav: "星苺", bio: "雲海を滑空して手紙を届ける少女。眠っていた島の記憶を調べている。" },
    { id: "ren", name: "レン", role: "見習い鍛冶師", color: "#e88d67", fav: "太陽麦", bio: "頑固だが面倒見が良い青年。星屑鉱石で伝説の道具を打つのが夢。" },
    { id: "mira", name: "ミラ", role: "植物学者", color: "#7ce8a5", fav: "虹結晶花", bio: "古代の浮遊生態系を研究する女性。温室を建てると大喜びする。" },
    { id: "sol", name: "ソル", role: "謎の灯台守", color: "#ffd86b", fav: "月光ベリー", bio: "かつてこの島に栄えた『ソラリス王朝』の最後の記録者。" }
  ],
  FISH_LIST: [
    { id: "cloud_minnow", name: "雲海メダカ", sell: 35, rarity: "★" },
    { id: "silver_carp", name: "銀翼コイ", sell: 85, rarity: "★★" },
    { id: "prism_trout", name: "虹マス", sell: 160, rarity: "★★★" },
    { id: "sky_whale_pup", name: "ミニ天空クジラ", sell: 420, rarity: "★★★★" }
  ],
  STORY_CHAPTERS: [
    {
      chapter: 1,
      title: "第1章：目覚めた浮遊島",
      goalText: "畑を3つ耕し、種をまいて、最初の作物を収穫しよう",
      check: (s) => s.stats.harvested >= 1,
      rewardG: 180,
      scenes: [
        { sp: "ライラ", txt: "あ、やっと目が覚めた！ここは雲海の上に浮かぶ忘れられた島『ソラリス・バレー』だよ。" },
        { sp: "ライラ", txt: "昔はたくさんの人が暮らす豊かな島だったらしいんだけど、今は荒れ果ててしまって…でも、あなたならきっと再生できる！" },
        { sp: "チュートリアル", txt: "まずは下のツールから『耕す』を選んで草地をタップし、『種まき』→『水やり』で最初の作物を育ててみよう。カメラはドラッグで回転、ピンチで拡大縮小できるよ！" }
      ]
    },
    {
      chapter: 2,
      title: "第2章：風とパンの香り",
      goalText: "コテージまたはベーカリーを1つ建築し、資源（木か石）を3回集めよう",
      check: (s) => s.stats.built >= 1 && s.stats.gathered >= 3,
      rewardG: 320,
      scenes: [
        { sp: "レン", txt: "よお、開拓者。畑が整い始めたって聞いて様子を見に来たぜ。いい土の匂いがするな。" },
        { sp: "レン", txt: "島に人が戻るには、まず『家』や『店』が必要だ。森の木や岩をタップして資材を集めて、建築メニューから建ててみな。" }
      ]
    },
    {
      chapter: 3,
      title: "第3章：雲海の釣り人と忘れられた手紙",
      goalText: "釣りか採掘を合計4回行い、合計所持金 600G 以上を達成しよう",
      check: (s) => (s.stats.fished + s.stats.mined) >= 4 && s.gold >= 600,
      rewardG: 450,
      scenes: [
        { sp: "ミラ", txt: "島の池、実は雲海と繋がっているのよ。水辺をタップすると珍しい天空魚が釣れることがあるわ。" },
        { sp: "ライラ", txt: "ねえ、さっき古いポストから『ソラリス灯台を再び灯せ』って書かれた手紙が見つかったんだ…！" }
      ]
    },
    {
      chapter: 4,
      title: "第4章：星降る天文台",
      goalText: "累計8回の作物収穫と、建物を合計3棟以上建てよう",
      check: (s) => s.stats.harvested >= 8 && s.stats.built >= 3,
      rewardG: 700,
      scenes: [
        { sp: "ソル", txt: "……なるほど、灯台の手紙を見つけたか。わしはこの島の最後の記録者、ソルじゃ。" },
        { sp: "ソル", txt: "島が再び輝きを取り戻すには、人々の営みと、星を見上げる力が必要になる。もっと街を広げてくれ。" }
      ]
    },
    {
      chapter: 5,
      title: "第5章：虹結晶花の奇跡",
      goalText: "虹結晶花を1回以上収穫し、住民との友好度合計を10以上にしよう",
      check: (s) => (s.codex.crops.crystalflower || 0) >= 1 && Object.values(s.hearts).reduce((a,b)=>a+b,0) >= 10,
      rewardG: 1200,
      scenes: [
        { sp: "ミラ", txt: "信じられない…島のコアが共鳴し始めてる！『虹結晶花』が咲けば、雲海を越える光が生まれるはずよ！" },
        { sp: "ソル", txt: "住民たちと語り合い、島全体に温かい絆を巡らせてくれ。いよいよ最終章が近いぞ。" }
      ]
    },
    {
      chapter: 6,
      title: "第6章：ソラリス灯台の再点火",
      goalText: "『ソラリス灯台』を建築しよう（クリア後も自由に無限開拓可能！）",
      check: (s) => s.tiles.some(t => t.building === "beacon"),
      rewardG: 2500,
      scenes: [
        { sp: "ソル", txt: "ついに……ソラリス灯台が再び雲海を照らす日が来たか！" },
        { sp: "ライラ", txt: "見て！遠くの浮遊島からも、こっちに向かっていくつも光の合図が返ってきてるよ！" },
        { sp: "システム", txt: "おめでとうございます！メインストーリー完全クリアです！これからも四季の移ろい、全図鑑コンプリート、実績集め、あなただけの3D天空島づくりを自由に楽しんでください。" }
      ]
    }
  ],
  ACHIEVEMENTS: [
    { id: "first_harvest", name: "はじめの一歩", desc: "初めて作物を収穫する", check: (s) => s.stats.harvested >= 1 },
    { id: "farmer_pro", name: "天空の大農家", desc: "作物を累計20回収穫する", check: (s) => s.stats.harvested >= 20 },
    { id: "architect", name: "浮遊島の建築家", desc: "建物を3棟以上建てる", check: (s) => s.stats.built >= 3 },
    { id: "angler", name: "雲海の釣りマスター", desc: "釣りを10回行う", check: (s) => s.stats.fished >= 10 },
    { id: "miner", name: "星屑の採掘者", desc: "採掘を10回行う", check: (s) => s.stats.mined >= 10 },
    { id: "rich", name: "ソラリス長者", desc: "所持金 3000G に到達", check: (s) => s.gold >= 3000 },
    { id: "bonds", name: "みんなの人気者", desc: "住民の絆合計が15以上", check: (s) => Object.values(s.hearts).reduce((a,b)=>a+b,0) >= 15 },
    { id: "story_clear", name: "灯台の守護者", desc: "全6章のストーリーをクリア", check: (s) => s.storyDone }
  ]
};
