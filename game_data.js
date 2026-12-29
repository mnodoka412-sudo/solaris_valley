window.GAME_DATA = {
  SEASONS: ["春", "夏", "秋", "冬"],
  CROPS: {
    turnip: { id: "turnip", name: "スカイ蕪", days: 2, seedCost: 15, sell: 50, color: "#e8f4f8", icon: "🌱" },
    strawberry: { id: "strawberry", name: "星苺", days: 3, seedCost: 35, sell: 120, color: "#ff5c7c", icon: "🍓" }
  },
  // 3 Separate Scenes / Maps connected by glowing portals!
  SCENES: {
    town: {
      id: "town", name: "🏘 ソラリスの町", size: 12,
      skyTop: "#1c4b7a", skyMid: "#4d97c4", skyBot: "#bfe3f7",
      ground: "#68c97b", pathColor: "#b8c0c8",
      portals: [
        { x: 11, z: 5, to: "forest", spawnX: 1, spawnZ: 5, label: "→ モンスターの森へ" },
        { x: 5, z: 0, to: "ruins_hill", spawnX: 5, spawnZ: 9, label: "↑ 古代灯台の丘へ" }
      ],
      hasMonsters: false,
      npcs: [
        { id: "lyra", name: "ライラ", role: "空の郵便屋", x: 5, z: 6, tunic: "#ff6b81", hair: "#4b2c20", skin: "#ffd9b3" },
        { id: "ren", name: "レン", role: "見習い鍛冶師", x: 8, z: 4, tunic: "#f39c12", hair: "#2c3e50", skin: "#f5cba7" },
        { id: "mira", name: "ミラ", role: "植物学者", x: 2, z: 7, tunic: "#2ecc71", hair: "#6c5ce7", skin: "#ffe0bd" }
      ]
    },
    forest: {
      id: "forest", name: "🌲 モンスターの森", size: 12,
      skyTop: "#163b36", skyMid: "#2d6a5a", skyBot: "#7fb89e",
      ground: "#3b804e", pathColor: "#5c4a38",
      portals: [
        { x: 0, z: 5, to: "town", spawnX: 10, spawnZ: 5, label: "← ソラリスの町へ" }
      ],
      hasMonsters: true,
      npcs: []
    },
    ruins_hill: {
      id: "ruins_hill", name: "🏛 古代灯台の丘", size: 11,
      skyTop: "#243b6b", skyMid: "#5b6ea8", skyBot: "#d9c2b2",
      ground: "#9aa8b8", pathColor: "#cfd8e3",
      portals: [
        { x: 5, z: 10, to: "town", spawnX: 5, spawnZ: 1, label: "↓ ソラリスの町へ" }
      ],
      hasMonsters: true,
      npcs: [
        { id: "sol", name: "ソル", role: "灯台守", x: 5, z: 6, tunic: "#8e44ad", hair: "#dfe6e9", skin: "#f0c095" }
      ]
    }
  },
  RUINS: [
    { id: "ruin_fountain", scene: "town", name: "祈りの噴水跡", x: 5, z: 4, costG: 100, costWood: 3, costStone: 3, costGel: 2, dailyG: 30, desc: "町の中心にある噴水跡。復興すると毎朝+30G。" },
    { id: "ruin_bakery", scene: "town", name: "崩れた風車パン屋", x: 2, z: 4, costG: 180, costWood: 5, costStone: 4, costGel: 3, dailyG: 55, desc: "パン屋跡地。復興すると毎朝+55G。" },
    { id: "ruin_smithy", scene: "town", name: "錆びた鍛冶工房", x: 8, z: 2, costG: 240, costWood: 5, costStone: 7, costGel: 4, dailyG: 75, atkBonus: 10, desc: "復興すると毎朝+75G＆主人公の攻撃力+10！" },
    { id: "ruin_beacon", scene: "ruins_hill", name: "ソラリス灯台跡", x: 5, z: 3, costG: 500, costWood: 10, costStone: 10, costGel: 6, dailyG: 200, desc: "雲海を照らす巨大灯台。復興するとメインストーリー完結！" }
  ],
  MONSTERS: {
    slime: { id: "slime", name: "クラウドスライム", hp: 35, atk: 6, gold: 25, drop: "gel", dropName: "雲のゼリー", color: "#5ce1e6" },
    golem: { id: "golem", name: "コケ岩ゴーレム", hp: 70, atk: 12, gold: 55, drop: "stone", dropName: "石材", color: "#8c9ba5" },
    wisp: { id: "wisp", name: "森の星火ウィスプ", hp: 48, atk: 9, gold: 45, drop: "gel", dropName: "雲のゼリー", color: "#ffd166" }
  },
  // Story ONLY advances by talking directly to the NPC with the glowing "!" marker!
  QUESTS: [
    {
      step: 1, npc: "lyra", title: "ライラに話しかけよう",
      goal: "『ソラリスの町』にいる【ライラ】に近づいて【Eキー/青ボタン】で話そう",
      dialogue: [
        "ライラ: やっと起きたんだね！ここは『ソラリスの町』だよ。",
        "ライラ: 町の東のポータルを抜けた『モンスターの森』に、魔物があふれちゃってるの。",
        "ライラ: 森でモンスターを2体倒して、また私に報告してくれる？"
      ]
    },
    {
      step: 2, npc: "lyra", title: "森でモンスターを2体倒そう",
      goal: "右端のポータルから『モンスターの森』へ行き、2体倒してライラに報告しよう",
      req: (s) => s.stats.slain >= 2,
      rewardG: 150,
      dialogue: [
        "ライラ: すごい、本当に倒してくれたんだ！はい、報酬の150Gだよ！",
        "ライラ: 次は鍛冶師の【レン】が話があるみたい。町にいるレンに話しかけてみて！"
      ]
    },
    {
      step: 3, npc: "ren", title: "レンに話しかけよう",
      goal: "町にいる鍛冶師【レン】に近づいて話そう",
      dialogue: [
        "レン: おお、お前が噂の冒険者か！俺は鍛冶師のレンだ。",
        "レン: 町の跡地（瓦礫）に素材を集めて近づけば、施設を復興できるぜ。",
        "レン: まずはどこか1つ跡地を復興させて、俺に報告してくれ！"
      ]
    },
    {
      step: 4, npc: "ren", title: "町の跡地を1つ復興しよう",
      goal: "『噴水跡』などを1つ復興し、【レン】に報告しよう",
      req: (s) => s.stats.restored >= 1,
      rewardG: 250,
      dialogue: [
        "レン: 素晴らしい腕前だ！ほら、報酬の250Gだ！",
        "レン: 北のポータルから行ける『古代灯台の丘』に、灯台守の【ソル】がいる。会いに行ってくれ！"
      ]
    },
    {
      step: 5, npc: "sol", title: "古代灯台の丘のソルに会おう",
      goal: "北のポータルから『古代灯台の丘』へ行き、【ソル】に話そう",
      dialogue: [
        "ソル: おお…ここまで来てくれたか。わしは灯台守のソルじゃ。",
        "ソル: 雲海を照らす『ソラリス灯台跡』が消えて久しい……。",
        "ソル: どうか森で素材を集め、この丘の灯台を復興させてくれぬか！"
      ]
    },
    {
      step: 6, npc: "sol", title: "ソラリス灯台を復興しよう",
      goal: "『古代灯台の丘』の灯台跡を復興し、【ソル】に報告しよう",
      req: (s) => !!s.restored["ruin_beacon"],
      rewardG: 1000,
      dialogue: [
        "ソル: おおお……！ついにソラリス灯台に光が戻ったぞ！",
        "ソル: お前はこの浮遊島の救世主じゃ。これからも自由に冒険を続けておくれ！（メインストーリー完全クリア）"
      ]
    }
  ],
  ACHIEVEMENTS: [
    { id: "first_kill", name: "初めての討伐", desc: "モンスターを1体倒す", check: (s) => s.stats.slain >= 1 },
    { id: "hunter", name: "天空のハンター", desc: "モンスターを10体倒す", check: (s) => s.stats.slain >= 10 },
    { id: "first_restore", name: "復興の第一歩", desc: "跡地を1つ復興する", check: (s) => s.stats.restored >= 1 },
    { id: "all_restore", name: "完全復興マスター", desc: "全ての跡地（4ヶ所）を復興", check: (s) => s.stats.restored >= 4 }
  ]
};
