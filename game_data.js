window.GAME_DATA = {
  SEASONS: ["春", "夏", "秋", "冬"],
  // 6 Distinct Open Areas connected by glowing portals!
  SCENES: {
    town: {
      id: "town", name: "🏘 ソラリスの町", size: 28,
      skyTop: "#2464a8", skyMid: "#62b0e8", skyBot: "#d4eefc",
      fogColor: "rgba(212,238,252,0.18)", ground: "#5ab86c", groundAlt: "#4fa860", tex: "./textures/grass_town.png",
      portals: [
        { x: 11, z: 0, to: "forest", spawnX: -10, spawnZ: 0, label: "→ モンスターの森" },
        { x: 0, z: -11, to: "ruins_hill", spawnX: 0, spawnZ: 10, label: "↑ 古代灯台の丘" },
        { x: -11, z: 0, to: "market", spawnX: 10, spawnZ: 0, label: "← 風の市場" },
        { x: 0, z: 11, to: "beach", spawnX: 0, spawnZ: -10, label: "↓ 雲海の浜辺" }
      ],
      hasMonsters: false,
      npcs: [
        { id: "lyra", name: "ライラ", role: "空の郵便屋", x: 1.5, z: -2, tunic: "#ff6b81", hair: "#4b2c20", skin: "#ffd9b3" },
        { id: "ren", name: "レン", role: "見習い鍛冶師", x: 5.5, z: -4, tunic: "#f39c12", hair: "#2c3e50", skin: "#f5cba7" },
        { id: "mira", name: "ミラ", role: "植物学者", x: -4.5, z: -3, tunic: "#2ecc71", hair: "#6c5ce7", skin: "#ffe0bd" }
      ]
    },
    forest: {
      id: "forest", name: "🌲 モンスターの森", size: 30,
      skyTop: "#143d32", skyMid: "#2c6e58", skyBot: "#87bfa6",
      fogColor: "rgba(135,191,166,0.22)", ground: "#357847", groundAlt: "#2d693d", tex: "./textures/grass_forest.png",
      portals: [
        { x: -12, z: 0, to: "town", spawnX: 9, spawnZ: 0, label: "← ソラリスの町" },
        { x: 12, z: 0, to: "cave", spawnX: -10, spawnZ: 0, label: "→ 結晶の洞窟" }
      ],
      hasMonsters: true, monsterTypes: ["slime", "wisp", "golem"],
      npcs: []
    },
    cave: {
      id: "cave", name: "⛏ 結晶の洞窟", size: 28,
      skyTop: "#161b33", skyMid: "#28355e", skyBot: "#4b5d8f",
      fogColor: "rgba(75,93,143,0.28)", ground: "#3b4357", groundAlt: "#31384a", tex: "./textures/stone_cave.png",
      portals: [
        { x: -11, z: 0, to: "forest", spawnX: 10, spawnZ: 0, label: "← モンスターの森" }
      ],
      hasMonsters: true, monsterTypes: ["golem", "wisp"],
      npcs: [
        { id: "kaito", name: "カイト", role: "鉱石ハンター", x: 3, z: -3, tunic: "#3498db", hair: "#1e272e", skin: "#f0c095" }
      ]
    },
    ruins_hill: {
      id: "ruins_hill", name: "🏛 古代灯台の丘", size: 28,
      skyTop: "#243b6b", skyMid: "#5b6ea8", skyBot: "#e0c8b6",
      fogColor: "rgba(224,200,182,0.22)", ground: "#8a99a8", groundAlt: "#798896", tex: "./textures/stone_ruins.png",
      portals: [
        { x: 0, z: 11, to: "town", spawnX: 0, spawnZ: -9, label: "↓ ソラリスの町" }
      ],
      hasMonsters: true, monsterTypes: ["golem", "wisp"],
      npcs: [
        { id: "sol", name: "ソル", role: "灯台守", x: 2, z: -2, tunic: "#8e44ad", hair: "#dfe6e9", skin: "#f0c095" }
      ]
    },
    market: {
      id: "market", name: "🎪 風の市場", size: 26,
      skyTop: "#2c6ea8", skyMid: "#6cb8e8", skyBot: "#f5e6cc",
      fogColor: "rgba(245,230,204,0.18)", ground: "#c9b38c", groundAlt: "#bda57e", tex: "./textures/sand_beach.png",
      portals: [
        { x: 11, z: 0, to: "town", spawnX: -9, spawnZ: 0, label: "→ ソラリスの町" }
      ],
      hasMonsters: false,
      npcs: [
        { id: "hana", name: "ハナ", role: "旅商人", x: -2, z: -3, tunic: "#e74c3c", hair: "#5c3d2e", skin: "#ffe0bd" }
      ]
    },
    beach: {
      id: "beach", name: "🌊 雲海の浜辺", size: 28,
      skyTop: "#1a75a8", skyMid: "#4db8e8", skyBot: "#d9f4ff",
      fogColor: "rgba(217,244,255,0.20)", ground: "#e8d5a7", groundAlt: "#dec895", tex: "./textures/sand_beach.png",
      portals: [
        { x: 0, z: -11, to: "town", spawnX: 0, spawnZ: 9, label: "↑ ソラリスの町" }
      ],
      hasMonsters: true, monsterTypes: ["slime", "wisp"],
      npcs: [
        { id: "nagi", name: "ナギ", role: "釣り名人", x: -4, z: 3, tunic: "#00cec9", hair: "#2d3436", skin: "#ffd9b3" }
      ]
    }
  },
  RUINS: [
    { id: "ruin_fountain", scene: "town", name: "祈りの噴水跡", x: 0, z: -6, costG: 100, costWood: 3, costStone: 3, costGel: 2, dailyG: 30, desc: "町の中心にある噴水跡。復興すると毎朝+30G。" },
    { id: "ruin_bakery", scene: "town", name: "崩れた風車パン屋", x: -6, z: -6, costG: 180, costWood: 5, costStone: 4, costGel: 3, dailyG: 55, desc: "パン屋跡地。復興すると毎朝+55G。" },
    { id: "ruin_smithy", scene: "town", name: "錆びた鍛冶工房", x: 6, z: -6, costG: 240, costWood: 5, costStone: 7, costGel: 4, dailyG: 75, atkBonus: 10, desc: "復興すると毎朝+75G＆主人公の攻撃力+10！" },
    { id: "ruin_beacon", scene: "ruins_hill", name: "ソラリス灯台跡", x: 0, z: -6, costG: 500, costWood: 10, costStone: 10, costGel: 6, dailyG: 200, desc: "雲海を照らす巨大灯台。復興するとメインストーリー完結！" }
  ],
  MONSTERS: {
    slime: { id: "slime", name: "クラウドスライム", hp: 35, atk: 6, gold: 25, drop: "gel", dropName: "雲のゼリー", color: "#5ce1e6" },
    golem: { id: "golem", name: "コケ岩ゴーレム", hp: 70, atk: 12, gold: 55, drop: "stone", dropName: "石材", color: "#8c9ba5" },
    wisp: { id: "wisp", name: "森の星火ウィスプ", hp: 48, atk: 9, gold: 45, drop: "gel", dropName: "雲のゼリー", color: "#ffd166" }
  },
  QUESTS: [
    {
      step: 1, npc: "lyra", title: "ライラに話しかけよう",
      goal: "目の前にいる【ライラ】に近づいて話しかけよう",
      dialogue: [
        "ライラ: やっと起きたんだね！ここは『ソラリスの町』だよ。",
        "ライラ: 画面をドラッグすれば周囲を見渡せるよ。東（右）のポータルから『モンスターの森』へ行って、2体倒して報告してね！"
      ]
    },
    {
      step: 2, npc: "lyra", title: "森でモンスターを2体倒そう",
      goal: "東の『モンスターの森』で2体倒し、ライラに報告しよう",
      req: (s) => s.stats.slain >= 2, rewardG: 150,
      dialogue: [
        "ライラ: すごい！本当に倒してくれたんだね！報酬150Gだよ！",
        "ライラ: 次は鍛冶師の【レン】が呼んでるよ。町の東側にいるから話しかけてみて！"
      ]
    },
    {
      step: 3, npc: "ren", title: "レンに話しかけよう",
      goal: "町の東にいる鍛冶師【レン】に話そう",
      dialogue: [
        "レン: おお、お前が噂の冒険者か！俺は鍛冶師のレンだ。",
        "レン: 町の跡地（瓦礫）をどこか1つ復興させて、俺に報告してくれ！"
      ]
    },
    {
      step: 4, npc: "ren", title: "町の跡地を1つ復興しよう",
      goal: "『祈りの噴水跡』などを1つ復興し、【レン】に報告しよう",
      req: (s) => s.stats.restored >= 1, rewardG: 250,
      dialogue: [
        "レン: 素晴らしい腕前だ！報酬の250Gだぜ！",
        "レン: 北のポータルから行ける『古代灯台の丘』で灯台守【ソル】に会ってくれ！"
      ]
    },
    {
      step: 5, npc: "sol", title: "古代灯台の丘のソルに会おう",
      goal: "北の『古代灯台の丘』へ行き、【ソル】に話そう",
      dialogue: [
        "ソル: よくぞ来てくれた。わしは灯台守のソルじゃ。",
        "ソル: どうか『ソラリス灯台跡』を復興させてくれぬか！洞窟や森で素材が集まるぞ。"
      ]
    },
    {
      step: 6, npc: "sol", title: "ソラリス灯台を復興しよう",
      goal: "丘の灯台跡を復興し、【ソル】に報告しよう",
      req: (s) => !!s.restored["ruin_beacon"], rewardG: 1000,
      dialogue: [
        "ソル: ついにソラリス灯台に光が戻ったぞ！メインストーリー完全クリアじゃ！",
        "ソル: これからも全6エリア（町・森・洞窟・丘・市場・浜辺）を自由に冒険しておくれ！"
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
