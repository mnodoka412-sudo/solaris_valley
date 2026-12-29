(() => {
  const SAVE_KEY = "solaris_valley_save_v3";
  const DATA = window.GAME_DATA;
  const GRID = 12;
  const HALF = (GRID - 1) / 2;

  function createInitialState() {
    const tiles = [];
    for (let x = 0; x < GRID; x++) {
      for (let z = 0; z < GRID; z++) {
        let zone = "meadow", type = "grass", prop = null;
        // Forest zone (North & West)
        if (x <= 2 || z <= 1) {
          zone = "forest";
          if ((x + z) % 3 === 0 && !(x === 2 && z === 1)) prop = (x % 2 === 0) ? "tree" : "rock";
        }
        // Town Ruins zone (East-South area)
        else if (x >= 3 && x <= 8 && z >= 2 && z <= 8) {
          zone = "ruins";
        }
        // Small pond
        if (x >= 9 && z >= 8) { zone = "pond"; type = "water"; }
        tiles.push({ x, z, zone, type, prop, watered: false, crop: null });
      }
    }
    return {
      day: 1, season: 0, gold: 180,
      hp: 100, maxHp: 100, stamina: 100, maxStamina: 100,
      wood: 6, stone: 5, gel: 1, atk: 16,
      chapter: 1, storySeen: {}, storyDone: false,
      restored: {},
      stats: { slain: 0, restored: 0, harvested: 0 },
      achievements: {},
      tiles
    };
  }

  let state = loadState() || createInitialState();
  const canvas = document.getElementById("game-canvas");
  const engine = new Island3DEngine(canvas);

  const player = { x: 0, z: 0.5, facing: 0, moving: false, attackTimer: 0, attackCd: 0 };
  let monsters = [];

  function spawnMonsters() {
    const needed = 5 - monsters.length;
    for (let i = 0; i < needed; i++) {
      const inWest = Math.random() < 0.5;
      const gx = inWest ? (0.5 + Math.random() * 1.8) : (1 + Math.random() * 8);
      const gz = inWest ? (1 + Math.random() * 8) : (0.5 + Math.random() * 1.3);
      const type = Math.random() < 0.25 ? "golem" : (Math.random() < 0.5 ? "wisp" : "slime");
      const info = DATA.MONSTERS[type];
      monsters.push({
        type, name: info.name, hp: info.hp, maxHp: info.hp, atk: info.atk,
        gold: info.gold, drop: info.drop, dropName: info.dropName, color: info.color,
        x: gx - HALF, z: gz - HALF, seed: Math.random() * 10, hurtTimer: 0, aiTimer: 0
      });
    }
  }
  spawnMonsters();

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }
  function saveState() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function loadState() { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }

  // Input handling (WASD + Arrows + Virtual D-pad)
  const keys = {};
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === " ") { e.preventDefault(); doAttack(); }
    if (k === "e") { doInteract(); }
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  const dpadState = { up: false, down: false, left: false, right: false };
  document.querySelectorAll("[data-dir]").forEach(btn => {
    const dir = btn.dataset.dir;
    const on = (e) => { e.preventDefault(); dpadState[dir] = true; btn.classList.add("pressed"); };
    const off = () => { dpadState[dir] = false; btn.classList.remove("pressed"); };
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off);
    btn.addEventListener("pointerleave", off);
  });

  function doAttack() {
    if (player.attackCd > 0) return;
    player.attackTimer = 0.22;
    player.attackCd = 0.35;
    let hitAny = false;
    for (let i = monsters.length - 1; i >= 0; i--) {
      const m = monsters[i];
      const dist = Math.hypot(m.x - player.x, m.z - player.z);
      if (dist < 1.95) {
        hitAny = true;
        const dmg = state.atk + Math.floor(Math.random() * 6);
        m.hp -= dmg;
        m.hurtTimer = 0.2;
        engine.spawnParticles(m.x, m.z, "#ffe066", 7);
        engine.spawnText(m.x, m.z, `-${dmg}`, "#ffd86b");
        // Knockback
        const ang = Math.atan2(m.z - player.z, m.x - player.x);
        m.x += Math.cos(ang) * 0.45; m.z += Math.sin(ang) * 0.45;
        if (m.hp <= 0) {
          state.gold += m.gold;
          state[m.drop] = (state[m.drop] || 0) + 1;
          state.stats.slain += 1;
          engine.spawnParticles(m.x, m.z, m.color, 14);
          engine.spawnText(m.x, m.z, `+${m.dropName}`, "#7ce8a5");
          toast(`${m.name}討伐！ +${m.gold}G / ${m.dropName}+1`);
          monsters.splice(i, 1);
          checkProgress(); updateHUD(); saveState();
        }
      }
    }
    // Gather nearby tree/rock
    if (!hitAny) {
      const gx = Math.round(player.x + HALF);
      const gz = Math.round(player.z + HALF);
      const tile = state.tiles.find(t => t.x === gx && t.z === gz);
      const adj = state.tiles.find(t => t.prop && Math.hypot(t.x - gx, t.z - gz) <= 1.25);
      if (adj) {
        if (adj.prop === "tree") { state.wood += 2; toast("木材 +2！"); engine.spawnParticles(adj.x - HALF, adj.z - HALF, "#6bd475", 8); }
        else if (adj.prop === "rock") { state.stone += 2; toast("石材 +2！"); engine.spawnParticles(adj.x - HALF, adj.z - HALF, "#cbd5e1", 8); }
        adj.prop = null;
        updateHUD(); saveState();
      }
    }
  }

  function doInteract() {
    // Check nearest ruin first
    for (const r of DATA.RUINS) {
      if (state.restored[r.id]) continue;
      const dist = Math.hypot((r.x - HALF) - player.x, (r.z - HALF) - player.z);
      if (dist < 1.8) {
        openRuinModal(r);
        return;
      }
    }
    // Otherwise farm / harvest on current tile
    const gx = Math.round(player.x + HALF);
    const gz = Math.round(player.z + HALF);
    const t = state.tiles.find(tile => tile.x === gx && tile.z === gz);
    if (!t) return;
    if (t.type === "water") {
      state.gold += 35; toast("雲海で魚を釣った！ +35G"); engine.spawnParticles(player.x, player.z, "#6ee7ff", 10);
    } else if (t.crop) {
      const c = DATA.CROPS[t.crop.id];
      if (t.crop.stage >= c.days) {
        state.gold += c.sell; state.stats.harvested += 1; t.crop = null;
        toast(`${c.name}を収穫！ +${c.sell}G`);
      } else {
        t.watered = true; toast(`${c.name}に水やり完了！`);
      }
    } else if (t.type === "grass" && !t.prop && t.zone === "meadow") {
      t.type = "soil"; t.crop = { id: "turnip", stage: 0 }; t.watered = true;
      state.gold = Math.max(0, state.gold - 15);
      toast("スカイ蕪を植えた！");
    } else {
      toast("近くに復興できる跡地や畑がないよ");
    }
    updateHUD(); saveState();
  }

  function openRuinModal(r) {
    const can = state.gold >= r.costG && state.wood >= r.costWood && state.stone >= r.costStone && state.gel >= r.costGel;
    openModal(`🔨 復興：${r.name}`, `
      <p style="margin-bottom:10px;color:#cfe4fa;">${r.desc}</p>
      <div class="card">
        <h3>必要素材</h3>
        <p>💰 ${r.costG}G（所持 ${state.gold}G）<br>🪵 木材 ${r.costWood}（所持 ${state.wood}）<br>🪨 石材 ${r.costStone}（所持 ${state.stone}）<br>✨ 雲のゼリー ${r.costGel}（所持 ${state.gel}）</p>
      </div>
      <button class="btn-sm gold" id="do-restore" style="width:100%;padding:10px;" ${can ? "" : "disabled"}>
        ${can ? "この施設を復興する！" : "素材が足りません（森で集めよう）"}
      </button>
    `);
    const btn = document.getElementById("do-restore");
    if (btn && can) {
      btn.onclick = () => {
        state.gold -= r.costG; state.wood -= r.costWood; state.stone -= r.costStone; state.gel -= r.costGel;
        state.restored[r.id] = true;
        state.stats.restored += 1;
        if (r.atkBonus) state.atk += r.atkBonus;
        engine.spawnParticles(r.x - HALF, r.z - HALF, "#ffd86b", 20);
        toast(`🎉 ${r.name}を復興した！`);
        closeModal(); checkProgress(); updateHUD(); saveState();
      };
    }
  }

  function openRuinsListModal() {
    let html = `<p style="margin-bottom:8px;color:#b9cde2;">町の跡地に近づいて【Eキー / 青ボタン】でも復興できます。</p>`;
    DATA.RUINS.forEach(r => {
      const done = !!state.restored[r.id];
      html += `<div class="card"><div class="card-row"><div><h3>${r.name} ${done ? '<span class="badge">復興済</span>' : '<span class="badge locked">未復興</span>'}</h3><p>${r.desc}<br>必要: ${r.costG}G / 木${r.costWood} / 石${r.costStone} / ゼリー${r.costGel}</p></div>${done ? "" : `<button class="btn-sm gold" data-ruin="${r.id}">復興</button>`}</div></div>`;
    });
    openModal("🏘 町の復興状況", html);
    mBody.querySelectorAll("[data-ruin]").forEach(btn => {
      btn.onclick = () => openRuinModal(DATA.RUINS.find(x => x.id === btn.dataset.ruin));
    });
  }

  function openStoryModal() {
    const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter) || DATA.STORY_CHAPTERS[DATA.STORY_CHAPTERS.length - 1];
    let idx = 0;
    const render = () => {
      const sc = ch.scenes[idx];
      openModal(ch.title, `
        <div class="story-speaker">${sc.sp}</div>
        <div class="story-text">${sc.txt}</div>
        <div class="card" style="font-size:12px;color:#ffd86b;">目標: ${ch.goalText}</div>
        <button class="btn-sm gold" id="story-next" style="width:100%;padding:10px;">${idx < ch.scenes.length - 1 ? "次へ ▶" : "冒険に戻る"}</button>
      `);
      document.getElementById("story-next").onclick = () => { if (idx < ch.scenes.length - 1) { idx++; render(); } else closeModal(); };
    };
    render();
  }

  function openCodexModal() {
    let html = `<h3 style="color:#ffd86b;margin-bottom:6px;">🏆 実績</h3>`;
    DATA.ACHIEVEMENTS.forEach(a => {
      const done = !!state.achievements[a.id];
      html += `<div class="card"><div class="card-row"><div><h3>${a.name}</h3><p>${a.desc}</p></div><span class="badge ${done ? "" : "locked"}">${done ? "達成" : "未達成"}</span></div></div>`;
    });
    openModal("📖 実績・戦績", html + `<div class="card"><p>討伐数: ${state.stats.slain} / 復興数: ${state.stats.restored} / 攻撃力: ${state.atk}</p></div>`);
  }

  function nextDay() {
    state.day += 1;
    if (state.day > 10) { state.day = 1; state.season = (state.season + 1) % 4; }
    state.hp = state.maxHp; state.stamina = state.maxStamina;
    let income = 0;
    DATA.RUINS.forEach(r => { if (state.restored[r.id]) income += r.dailyG; });
    state.tiles.forEach(t => { if (t.crop && t.watered) { t.crop.stage += 1; t.watered = false; } });
    state.gold += income;
    spawnMonsters();
    toast(`おはよう！ ${DATA.SEASONS[state.season]} ${state.day}日目` + (income ? ` (復興収入 +${income}G)` : ""));
    updateHUD(); saveState();
  }

  function checkProgress() {
    DATA.ACHIEVEMENTS.forEach(a => { if (!state.achievements[a.id] && a.check(state)) { state.achievements[a.id] = true; toast(`🏆 実績: ${a.name}`); } });
    if (!state.storyDone) {
      const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter);
      if (ch && ch.check(state)) {
        state.gold += ch.rewardG;
        if (state.chapter >= DATA.STORY_CHAPTERS.length) state.storyDone = true;
        else state.chapter += 1;
        openStoryModal();
      }
    }
  }

  function updateHUD() {
    document.getElementById("hud-day").textContent = `${DATA.SEASONS[state.season]} ${state.day}日`;
    document.getElementById("hud-hp").textContent = `${state.hp}`;
    document.getElementById("hud-gold").textContent = `${state.gold}G`;
    document.getElementById("hud-res").textContent = `木${state.wood} 石${state.stone} 💧${state.gel}`;
    const qTitle = document.getElementById("q-title");
    const qDesc = document.getElementById("q-desc");
    if (state.storyDone) { qTitle.textContent = "フリー冒険モード"; qDesc.textContent = "全ストーリー達成！"; }
    else {
      const ch = DATA.STORY_CHAPTERS.find(c => c.chapter === state.chapter);
      if (ch) { qTitle.textContent = ch.title; qDesc.textContent = ch.goalText; }
    }
    const gx = Math.round(player.x + HALF), gz = Math.round(player.z + HALF);
    const tile = state.tiles.find(t => t.x === gx && t.z === gz);
    const zEl = document.getElementById("zone-badge");
    if (tile) zEl.textContent = tile.zone === "forest" ? "🌲 試練の森" : (tile.zone === "ruins" ? "🏘 町の跡地" : (tile.zone === "pond" ? "💧 雲海池" : "🌱 草原の畑"));
  }

  // Modal helpers
  const backdrop = document.getElementById("modal-backdrop");
  const mTitle = document.getElementById("modal-title");
  const mBody = document.getElementById("modal-body");
  function openModal(title, html) { mTitle.textContent = title; mBody.innerHTML = html; backdrop.classList.add("open"); }
  function closeModal() { backdrop.classList.remove("open"); }
  document.getElementById("modal-close").onclick = closeModal;
  backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

  document.getElementById("btn-attack").onclick = doAttack;
  document.getElementById("btn-interact").onclick = doInteract;
  document.getElementById("btn-ruins").onclick = openRuinsListModal;
  document.getElementById("btn-codex").onclick = openCodexModal;
  document.getElementById("btn-next-day").onclick = nextDay;
  document.getElementById("quest-banner").onclick = openStoryModal;
  document.getElementById("btn-reset").onclick = () => {
    if (confirm("最初からやり直しますか？")) { localStorage.removeItem(SAVE_KEY); location.reload(); }
  };
  document.getElementById("start-btn").onclick = () => {
    document.getElementById("title-screen").style.display = "none";
    if (!state.storySeen[1]) { state.storySeen[1] = true; openStoryModal(); }
  };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

  // Game Loop
  updateHUD();
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;

    // Movement relative to camera yaw
    let ix = 0, iz = 0;
    if (keys["w"] || keys["arrowup"] || dpadState.up) iz -= 1;
    if (keys["s"] || keys["arrowdown"] || dpadState.down) iz += 1;
    if (keys["a"] || keys["arrowleft"] || dpadState.left) ix -= 1;
    if (keys["d"] || keys["arrowright"] || dpadState.right) ix += 1;

    player.moving = (ix !== 0 || iz !== 0);
    if (player.moving) {
      const len = Math.hypot(ix, iz); ix /= len; iz /= len;
      const cy = Math.cos(-engine.yaw), sy = Math.sin(-engine.yaw);
      const wx = ix * cy - iz * sy;
      const wz = ix * sy + iz * cy;
      const spd = 4.2 * dt;
      player.x = Math.max(-HALF + 0.2, Math.min(HALF - 0.2, player.x + wx * spd));
      player.z = Math.max(-HALF + 0.2, Math.min(HALF - 0.2, player.z + wz * spd));
      player.facing = Math.atan2(wz, wx);
      updateHUD();
    }
    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.attackCd > 0) player.attackCd -= dt;

    // Simple Monster AI
    for (const m of monsters) {
      if (m.hurtTimer > 0) m.hurtTimer -= dt;
      const dist = Math.hypot(player.x - m.x, player.z - m.z);
      if (dist < 3.6 && dist > 0.75) {
        const ang = Math.atan2(player.z - m.z, player.x - m.x);
        m.x += Math.cos(ang) * 1.1 * dt;
        m.z += Math.sin(ang) * 1.1 * dt;
      }
      if (dist < 0.85) {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.1;
          state.hp = Math.max(0, state.hp - m.atk);
          engine.spawnText(player.x, player.z, `-${m.atk}`, "#ff6b81");
          if (state.hp <= 0) {
            state.hp = state.maxHp; player.x = 0; player.z = 0.5;
            toast("倒れてしまった…拠点で目を覚ました！");
          }
          updateHUD();
        }
      }
    }

    engine.render(state, player, monsters, DATA.RUINS);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
