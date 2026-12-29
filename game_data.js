window.GAME_DATA = {
  SEASONS: ["春", "夏", "秋", "冬"],
  CROPS: {
    turnip: { id: "turnip", name: "スカイ蕪", days: 2, seedCost: 15, sell: 50, color: "#e8f4f8", icon: "🌱", desc: "どの季節でもすぐ育つ天空島の定番作物。" },
    strawberry: { id: "strawberry", name: "星苺", days: 3, seedCost: 35, sell: 120, color: "#ff5c7c", icon: "🍓", desc: "朝露を吸って輝く甘い果実。" },
    sunwheat: { id: "sunwheat", name: "太陽麦", days: 4, seedCost: 45, sell: 165, color: "#f5c542", icon: "🌾", desc: "パンや魔導燃料にも使われる黄金の穂。" },
    crystalflower: { id: "crystalflower", name: "虹結晶花", days: 5, seedCost: 110, sell: 480, color: "#5be3ff", icon: "💎", desc: "浮遊島の核と共鳴して咲く伝説の花。" }
  },
  // Ruined structures in the Town Ruins zone that can be restored!
  RUINS: [
    { id: "ruin_fountain", name: "祈りの噴水跡", x: 5, z: 5, costG: 100, costWood: 3, costStone: 4, costGel: 2, dailyG: 25, desc: "町の中心にあった噴水。復興すると毎朝+25G＆HP全回復ボーナス。" },
    { id: "ruin_bakery", name: "崩れた風車パン屋", x: 3, z: 4, costG: 180, costWood: 6, costStone: 5, costGel: 3, dailyG: 50, desc: "かつてのパン屋跡地。復興すると毎朝+50G。" },
    { id: "ruin_smithy", name: "錆びた鍛冶工房", x: 7, z: 4, costG: 260, costWood: 5, costStone: 8, costGel: 4, dailyG: 75, atkBonus: 8, desc: "復興すると毎朝+75G＆主人公の攻撃力+8！" },
    { id: "ruin_house", name: "古びた旅人の宿", x: 4, z: 7, costG: 220, costWood: 7, costStone: 5, costGel: 2, dailyG: 60, desc: "冒険者が集う宿屋跡。復興すると毎朝+60G。" },
    { id: "ruin_beacon", name: "ソラリス灯台跡", x: 6, z: 2, costG: 550, costWood: 12, costStone: 12, costGel: 8, dailyG: 200, desc: "雲海を照らす巨大な灯台。復興するとメインストーリー完全クリア！" }
  ],
  MONSTERS: {
    slime: { id: "slime", name: "クラウドスライム", hp: 35, atk: 6, gold: 25, drop: "gel", dropName: "雲のゼリー", color: "#5ce1e6" },
    golem: { id: "golem", name: "コケ岩ゴーレム", hp: 70, atk: 12, gold: 55, drop: "stone", dropName: "石材", color: "#8c9ba5" },
    wisp: { id: "wisp", name: "森の星火ウィスプ", hp: 50, atk: 10, gold: 45, drop: "gel", dropName: "雲のゼリー", color: "#ffd166" }
  },
  VILLAGERS: [
    { id: "lyra", name: "ライラ", role: "空の郵便屋", fav: "星苺", bio: "町の跡地を調べる少女。森のモンスター退治を手伝ってほしがっている。" },
    { id: "ren", name: "レン", role: "見習い鍛冶師", fav: "太陽麦", bio: "錆びた鍛冶工房を復興させれば、主人公の剣を鍛えてくれる！" },
    { id: "mira", name: "ミラ", role: "植物学者", fav: "虹結晶花", bio: "島の中央の畑と森の生態系を研究している。" },
    { id: "sol", name: "ソル", role: "灯台守", fav: "雲のゼリー", bio: "かつて栄えた『ソラリス王朝』の最後の記録者。" }
  ],
  STORY_CHAPTERS: [
    {
      chapter: 1, title: "第1章：目覚めた浮遊島",
      goalText: "WASD（または十字キー）で動き、森でモンスターを2体倒そう",
      check: (s) => s.stats.slain >= 2, rewardG: 150,
      scenes: [
        { sp: "ライラ", txt: "あ、やっと目が覚めた！ここは崩れかけた町の跡地が残る浮遊島『ソラリス・バレー』だよ。" },
        { sp: "ライラ", txt: "PCならWASDキーで移動＆スペースキーで剣攻撃！スマホなら画面の十字キーと剣ボタンで動けるよ。まずは北や西の森に行ってモンスターから『雲のゼリー』を集めてみて！" }
      ]
    },
    {
      chapter: 2, title: "第2章：町の跡地を復興しよう",
      goalText: "町の跡地（瓦礫）に近づいて『調べる/復興』し、1つ復興しよう",
      check: (s) => s.stats.restored >= 1, rewardG: 260,
      scenes: [
        { sp: "レン", txt: "モンスターを追い払ってくれたのか！助かったぜ。" },
        { sp: "レン", txt: "素材が集まったら、町にある『祈りの噴水跡』や『崩れた風車パン屋』に近づいて【Eキー】か青いボタンで復興させてみよう！" }
      ]
    },
    {
      chapter: 3, title: "第3章：鍛冶工房と強き剣",
      goalText: "合計3つの跡地を復興し、モンスターを累計6体討伐しよう",
      check: (s) => s.stats.restored >= 3 && s.stats.slain >= 6, rewardG: 450,
      scenes: [
        { sp: "ソル", txt: "おお…かつての賑わいが少しずつ戻ってきたのう。" },
        { sp: "ソル", txt: "森の奥には手強い『コケ岩ゴーレム』も現れる。『錆びた鍛冶工房』を直せば攻撃力が上がって戦いやすくなるぞ。" }
      ]
    },
    {
      chapter: 4, title: "第4章：ソラリス灯台の再点火",
      goalText: "『ソラリス灯台跡』を復興しよう（クリア後も自由に冒険可能！）",
      check: (s) => !!s.restored["ruin_beacon"], rewardG: 1500,
      scenes: [
        { sp: "ソル", txt: "ついに……ソラリス灯台が再び雲海を照らす日が来たか！" },
        { sp: "ライラ", txt: "見て！遠くの浮遊島からもいくつも光の合図が返ってきてるよ！" },
        { sp: "システム", txt: "おめでとうございます！メインストーリー完全クリア！これからも自由に畑・討伐・実績コンプを楽しんでね。" }
      ]
    }
  ],
  ACHIEVEMENTS: [
    { id: "first_kill", name: "初めての討伐", desc: "モンスターを1体倒す", check: (s) => s.stats.slain >= 1 },
    { id: "hunter", name: "天空のハンター", desc: "モンスターを10体倒す", check: (s) => s.stats.slain >= 10 },
    { id: "first_restore", name: "復興の第一歩", desc: "町の跡地を1つ復興する", check: (s) => s.stats.restored >= 1 },
    { id: "all_restore", name: "完全復興マスター", desc: "全ての跡地（5ヶ所）を復興", check: (s) => s.stats.restored >= 5 },
    { id: "rich", name: "ソラリス長者", desc: "所持金 1500G 以上", check: (s) => s.gold >= 1500 }
  ]
};
