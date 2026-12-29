(() => {
  const SAVE_KEY = "solaris_valley_save_v1";
  const DATA = window.GAME_DATA;

  function createInitialState() {
    const tiles = [];
    for (let x = 0; x < 8; x++) {
      for (let z = 0; z < 8; z++) {
        let type = "grass";
        let prop = null;
        if ((x === 6 && z >= 5) || (x === 7 && z >= 4) || (x === 5 && z === 6)) type = "water";
        else if (x === 0 && z === 0) prop = "crystal";
        else if ((x === 1 && z === 0) || (x === 0 && z === 1) || (x === 7 && z === 0) || (x === 6 && z === 1) || (x === 0 && z === 6)) prop = "tree";
        else if ((x === 2 && z === 0) || (x === 7 && z === 1) || (x === 1 && z === 7)) prop = "rock";
        tiles.push({ x, z, type, prop, watered: false, crop: null, building: null });
      }
    }
    return {
      day: 1,
      season: 0,
      gold: 260,
      stamina: 100,
      maxStamina: 100,
      wood: 6,
      stone: 4,
      selectedTool: "hoe",
      selectedSeed: "turnip",
      chapter: 1,
      storySeen: {},
      storyDone: false,
      hearts: { lyra: 1, ren: 0, mira: 0, sol: 0 },
      talkedToday: {},
      stats: { harvested: 0, built: 0, gathered: 0, fished: 0, mined: 0, daysPassed: 1 },
      codex: { crops: {}, fish: {} },
      achievements: {},
      tiles
    };
  }

  let state = loadState() || createInitialState();
  const canvas = document.getElementById("game-canvas");
  const engine = new Island3DEngine(canvas, onTileClick);
  engine.tiles = state.tiles;

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function useStamina(n) {
    if (state.stamina < n) {
      toast("スタミナが足りないよ！「次の日へ」で休もう");
      return false;
    }
    state.stamina -= n;
    return true;
  }

  function onTileClick(tile) {
    engine.selectedTile = tile;
    updateTileInfo(tile);
    const tool = state.selectedTool;

    if (tool === "inspect") {
      return;
    }

    if (tool === "hoe") {
      if (tile.building || tile.prop || tile.type === "water") {
        toast("ここには耕せないよ");
        return;
      }
      if (tile.type === "grass") {
        if (!useStamina(4)) return;
        tile.type = "soil";
        engine.spawnParticles(tile.x, tile.z, "#a67c52", 7);
        toast("土を耕した！");
      }
    } else if (tool === "seed") {
      if (tile.type !== "soil") { toast("先に『耕す』で土にしよう"); return; }
      if (tile.crop) { toast("すでに作物が育っているよ"); return; }
      const crop = DATA.CROPS[state.selectedSeed];
      if (state.gold < crop.seedCost) { toast("ゴールドが足りないよ"); return; }
      state.gold -= crop.seedCost;
      tile.crop = { id: crop.id, stage: 0 };
      engine.spawnParticles(tile.x, tile.z, "#8ee08e", 6);
      toast(`${crop.name}の種をまいた！`);
    } else if (tool === "water") {
      if (tile.type !== "soil") { toast("畑をタップして水やりしよう"); return; }
      if (!tile.watered) {
        if (!useStamina(3)) return;
        tile.watered = true;
        engine.spawnParticles(tile.x, tile.z, "#5bc8ff", 8);
        toast("水やり完了！");
      }
    } else if (tool === "harvest") {
      if (tile.crop) {
        const crop = DATA.CROPS[tile.crop.id];
        if (tile.crop.stage >= crop.days) {
          state.gold += crop.sell;
          state.stats.harvested += 1;
          state.codex.crops[crop.id] = (state.codex.crops[crop.id] || 0) + 1;
          tile.crop = null;
          engine.spawnParticles(tile.x, tile.z, "#ffe066", 14);
          toast(`${crop.name}を収穫！ +${crop.sell}G`);
        } else {
          toast(`あと ${crop.days - tile.crop.stage} 日で収穫できるよ`);
        }
      } else if (tile.prop === "tree") {
        if (!useStamina(6)) return;
        state.wood += 3; state.stats.gathered += 1;
        tile.prop = null;
        engine.spawnParticles(tile.x, tile.z, "#6bd475", 10);
        toast("木材 +3 を集めた！");
      } else if (tile.prop === "rock") {
        if (!useStamina(7)) return;
        state.stone += 3; state.stats.gathered += 1; state.stats.mined += 1;
        tile.prop = null;
        engine.spawnParticles(tile.x, tile.z, "#cbd5e1", 10);
        toast("石材 +3 を採掘した！");
      } else if (tile.prop === "crystal") {
        if (!useStamina(8)) return;
        state.gold += 65; state.stone += 1; state.stats.mined += 1;
        engine.spawnParticles(tile.x, tile.z, "#7ef9ff", 12);
        toast("星屑結晶を採掘！ +65G / 石材+1");
      } else if (tile.type === "water") {
        if (!useStamina(8)) return;
        const fish = DATA.FISH_LIST[Math.floor(Math.random() * DATA.FISH_LIST.length)];
        state.gold += fish.sell;
        state.stats.fished += 1;
        state.codex.fish[fish.id] = (state.codex.fish[fish.id] || 0) + 1;
        engine.spawnParticles(tile.x, tile.z, "#6ee7ff", 12);
        toast(`『${fish.name}』を釣った！ +${fish.sell}G`);
      }
    }

    checkProgress();
    updateHUD();
    saveState();
  }

  function nextDay() {
    state.day += 1;
    state.stats.daysPassed += 1;
    if (state.day > 10) {
      state.day = 1;
      state.season = (state.season + 1) % 4;
      toast(`季節が『${DATA.SEASONS[state.season]}』に変わった！`);
    }
    state.stamina = state.maxStamina;
    state.talkedToday = {};

    const hasGreenhouse = state.tiles.some(t => t.building === "greenhouse");
    let income = 0;

    for (const t of state.tiles) {
      if (t.crop) {
        if (t.watered || hasGreenhouse) {
          t.crop.stage += hasGreenhouse ? 2 : 1;
        }
        t.watered = false;
      }
      if (t.building && DATA.BUILDINGS[t.building]) {
        income += DATA.BUILDINGS[t.building].dailyG;
      }
    }

    // Regrow a random resource prop occasionally
    const empty = state.tiles.filter(t => t.type === "grass" && !t.prop && !t.building);
    if (empty.length > 4 && Math.random() < 0.7) {
      const target = empty[Math.floor(Math.random() * empty.length)];
      target.prop = Math.random() < 0.55 ? "tree" : "rock";
    }

    state.gold += income;
    toast(`おはよう！ ${DATA.SEASONS[state.season]} ${state.day}日目` + (income ? ` (建物収入 +${income}G)` : ""));
    checkProgress();
    updateHUD();
    saveState();
  }

  function checkProgress() {
    // Achievements
    for (const ach of DATA.ACHIEVEMENTS) {
      if (!state.achievements[ach.id] && ach.check(state)) {
        state.achievements[ach.id] = true;
        toast(`🏆 実績解除: ${ach.name}`);
      }
    }
    // Story chapter completion
    if (!state.storyDone) {
      const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter);
      if (ch && ch.check(state)) {
        state.gold += ch.rewardG;
        if (state.chapter >= DATA.STORY_CHAPTERS.length) {
          state.storyDone = true;
          toast(`🎉 全6章クリア！報酬 +${ch.rewardG}G`);
        } else {
          state.chapter += 1;
          toast(`✨ ${ch.title} 達成！報酬 +${ch.rewardG}G`);
        }
        openStoryModal();
      }
    }
  }

  function updateTileInfo(t) {
    const el = document.getElementById("tile-info");
    if (!t) { el.style.display = "none"; return; }
    let text = `タイル (${t.x + 1}, ${t.z + 1}) / `;
    if (t.building) text += DATA.BUILDINGS[t.building].name;
    else if (t.crop) {
      const c = DATA.CROPS[t.crop.id];
      text += `${c.name} (${Math.min(t.crop.stage, c.days)}/${c.days})`;
    } else if (t.prop === "tree") text += "木（収穫ツールで伐採）";
    else if (t.prop === "rock") text += "岩（収穫ツールで採掘）";
    else if (t.prop === "crystal") text += "星屑結晶（採掘でG）";
    else if (t.type === "water") text += "雲海池（収穫ツールで釣り）";
    else if (t.type === "soil") text += t.watered ? "畑（水やり済）" : "畑（乾き）";
    else text += "草地";
    el.textContent = text;
    el.style.display = "block";
  }

  function updateHUD() {
    document.getElementById("hud-day").textContent = `${DATA.SEASONS[state.season]} ${state.day}日`;
    document.getElementById("hud-gold").textContent = `${state.gold}G`;
    document.getElementById("hud-res").textContent = `木${state.wood} 石${state.stone}`;
    document.getElementById("hud-stamina").textContent = `${state.stamina}`;

    const qTitle = document.getElementById("q-title");
    const qDesc = document.getElementById("q-desc");
    if (state.storyDone) {
      qTitle.textContent = "フリー開拓モード";
      qDesc.textContent = "全ストーリー達成！図鑑・実績コンプを目指そう。";
    } else {
      const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter);
      if (ch) {
        qTitle.textContent = ch.title;
        qDesc.textContent = ch.goalText;
      }
    }

    document.querySelectorAll(".tool-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tool === state.selectedTool);
    });
  }

  // Modal helpers
  const backdrop = document.getElementById("modal-backdrop");
  const mTitle = document.getElementById("modal-title");
  const mBody = document.getElementById("modal-body");

  function openModal(title, html) {
    mTitle.textContent = title;
    mBody.innerHTML = html;
    backdrop.classList.add("open");
  }
  function closeModal() { backdrop.classList.remove("open"); }
  document.getElementById("modal-close").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });

  function openStoryModal() {
    const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter) || DATA.STORY_CHAPTERS[DATA.STORY_CHAPTERS.length - 1];
    let idx = 0;
    const renderScene = () => {
      const sc = ch.scenes[idx];
      openModal(ch.title, `
        <div class="story-speaker">${sc.sp}</div>
        <div class="story-text">${sc.txt}</div>
        <div class="card" style="font-size:12px;color:#ffd86b;">目標: ${ch.goalText}</div>
        <button class="btn-sm gold" id="story-next" style="width:100%;padding:10px;">
          ${idx < ch.scenes.length - 1 ? "次へ進む ▶" : "閉じる"}
        </button>
      `);
      document.getElementById("story-next").onclick = () => {
        if (idx < ch.scenes.length - 1) { idx++; renderScene(); }
        else closeModal();
      };
    };
    renderScene();
  }

  function openSeedModal() {
    let html = "";
    Object.values(DATA.CROPS).forEach(c => {
      html += `
        <div class="card">
          <div class="card-row">
            <div>
              <h3>${c.icon} ${c.name} <span class="badge">${c.days}日</span></h3>
              <p>${c.desc}<br>種: ${c.seedCost}G ／ 売値: ${c.sell}G</p>
            </div>
            <button class="btn-sm ${state.selectedSeed === c.id ? "gold" : ""}" data-seed="${c.id}">
              ${state.selectedSeed === c.id ? "選択中" : "選ぶ"}
            </button>
          </div>
        </div>`;
    });
    openModal("🌱 種えらび", html);
    mBody.querySelectorAll("[data-seed]").forEach(btn => {
      btn.onclick = () => {
        state.selectedSeed = btn.dataset.seed;
        state.selectedTool = "seed";
        updateHUD();
        closeModal();
        toast(`${DATA.CROPS[state.selectedSeed].name}の種をセット！`);
      };
    });
  }

  function openBuildModal() {
    let html = `<p style="margin-bottom:10px;color:#a8c3df;">※ 空いている草地・畑タイルを選択してから建てるとその場所に建築されます（未選択時は自動で空き地に建築）。</p>`;
    Object.values(DATA.BUILDINGS).forEach(b => {
      const can = state.gold >= b.costG && state.wood >= b.costWood && state.stone >= b.costStone;
      html += `
        <div class="card">
          <div class="card-row">
            <div>
              <h3>${b.icon} ${b.name}</h3>
              <p>${b.desc}<br>費用: ${b.costG}G / 木${b.costWood} / 石${b.costStone}</p>
            </div>
            <button class="btn-sm gold" data-build="${b.id}" ${can ? "" : "disabled"}>建築</button>
          </div>
        </div>`;
    });
    openModal("🏗 島の建築", html);
    mBody.querySelectorAll("[data-build]").forEach(btn => {
      btn.onclick = () => {
        const b = DATA.BUILDINGS[btn.dataset.build];
        let target = engine.selectedTile;
        if (!target || target.type === "water" || target.building || target.prop) {
          target = state.tiles.find(t => t.type !== "water" && !t.building && !t.prop && !t.crop);
        }
        if (!target) { toast("建築できる空き地がないよ"); return; }
        state.gold -= b.costG;
        state.wood -= b.costWood;
        state.stone -= b.costStone;
        target.type = "grass";
        target.crop = null;
        target.building = b.id;
        state.stats.built += 1;
        engine.spawnParticles(target.x, target.z, "#ffd86b", 16);
        checkProgress();
        updateHUD();
        saveState();
        closeModal();
        toast(`${b.name}を建築した！`);
      };
    });
  }

  function openVillagersModal() {
    let html = "";
    DATA.VILLAGERS.forEach(v => {
      const h = state.hearts[v.id] || 0;
      const talked = !!state.talkedToday[v.id];
      html += `
        <div class="card">
          <div class="card-row">
            <div>
              <h3>${v.name}（${v.role}） <span style="color:#ff8fa3;">♥${h}</span></h3>
              <p>${v.bio}<br>好物: ${v.fav}</p>
            </div>
            <button class="btn-sm" data-talk="${v.id}" ${talked ? "disabled" : ""}>${talked ? "会話済" : "話す"}</button>
          </div>
        </div>`;
    });
    openModal("💬 住民との絆", html);
    mBody.querySelectorAll("[data-talk]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.talk;
        state.hearts[id] = (state.hearts[id] || 0) + 1;
        state.talkedToday[id] = true;
        state.gold += 25;
        toast("仲良くなった！ 友好度+1 / お礼+25G");
        checkProgress();
        updateHUD();
        saveState();
        openVillagersModal();
      };
    });
  }

  function openCodexModal() {
    let html = `<h3 style="color:#ffd86b;margin-bottom:6px;">🌾 作物図鑑</h3><div class="grid-2">`;
    Object.values(DATA.CROPS).forEach(c => {
      const cnt = state.codex.crops[c.id] || 0;
      html += `<div class="card"><h3>${c.icon} ${c.name}</h3><p>${cnt > 0 ? `累計収穫: ${cnt}` : "未発見"}</p></div>`;
    });
    html += `</div><h3 style="color:#ffd86b;margin:10px 0 6px;">🐟 魚図鑑</h3><div class="grid-2">`;
    DATA.FISH_LIST.forEach(f => {
      const cnt = state.codex.fish[f.id] || 0;
      html += `<div class="card"><h3>${f.name}</h3><p>${cnt > 0 ? `${f.rarity} / ${cnt}匹` : "未発見"}</p></div>`;
    });
    html += `</div><h3 style="color:#ffd86b;margin:10px 0 6px;">🏆 実績</h3>`;
    DATA.ACHIEVEMENTS.forEach(a => {
      const done = !!state.achievements[a.id];
      html += `<div class="card"><div class="card-row"><div><h3>${a.name}</h3><p>${a.desc}</p></div><span class="badge ${done ? "" : "locked"}">${done ? "達成" : "未達成"}</span></div></div>`;
    });
    openModal("📖 図鑑・実績", html);
  }

  // Bind UI buttons
  document.querySelectorAll(".tool-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const tool = btn.dataset.tool;
      if (tool === "seed" && state.selectedTool === "seed") {
        openSeedModal();
        return;
      }
      state.selectedTool = tool;
      updateHUD();
    });
  });

  document.getElementById("btn-seed").onclick = openSeedModal;
  document.getElementById("btn-build").onclick = openBuildModal;
  document.getElementById("btn-villagers").onclick = openVillagersModal;
  document.getElementById("btn-codex").onclick = openCodexModal;
  document.getElementById("btn-next-day").onclick = nextDay;
  document.getElementById("quest-banner").onclick = openStoryModal;
  document.getElementById("btn-reset").onclick = () => {
    if (confirm("セーブデータを最初からやり直しますか？")) {
      localStorage.removeItem(SAVE_KEY);
      state = createInitialState();
      engine.tiles = state.tiles;
      updateHUD();
      toast("新しい島でスタート！");
    }
  };

  document.getElementById("start-btn").onclick = () => {
    document.getElementById("title-screen").style.display = "none";
    if (!state.storySeen[1]) {
      state.storySeen[1] = true;
      openStoryModal();
    }
  };

  // Register Service Worker for PWA
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // Render loop
  updateHUD();
  function loop() {
    const dayRatio = Math.max(0.15, Math.min(0.88, 1 - state.stamina / state.maxStamina));
    engine.render(state.season, dayRatio, state);
    requestAnimationFrame(loop);
  }
  loop();
})();
