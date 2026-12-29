(() => {
  const SAVE_KEY = "solaris_valley_save_v4";
  const DATA = window.GAME_DATA;

  function buildSceneTiles(sceneId) {
    const def = DATA.SCENES[sceneId];
    const tiles = [];
    for (let x = 0; x < def.size; x++) {
      for (let z = 0; z < def.size; z++) {
        let isPath = false, prop = null;
        if (sceneId === "town") {
          isPath = (z === 5 || x === 5);
          if ((x === 0 || x === 11) && z !== 5 && (x + z) % 2 === 0) prop = "tree";
        } else if (sceneId === "forest") {
          isPath = (z === 5 && x <= 5);
          if (!isPath && (x + z) % 3 === 0 && !(x === 1 && z === 5)) prop = (x % 2 === 0) ? "tree" : "rock";
        } else if (sceneId === "ruins_hill") {
          isPath = (x === 5 && z >= 3);
          if ((x === 2 || x === 8) && (z === 2 || z === 7)) prop = "rock";
        }
        tiles.push({ x, z, isPath, type: "grass", prop, watered: false, crop: null });
      }
    }
    return tiles;
  }

  function createInitialState() {
    return {
      scene: "town",
      day: 1, season: 0, gold: 180,
      hp: 100, maxHp: 100,
      wood: 6, stone: 5, gel: 2, atk: 18,
      questStep: 1, storyDone: false,
      restored: {},
      stats: { slain: 0, restored: 0 },
      achievements: {}
    };
  }

  let state = loadState() || createInitialState();
  let mapCache = {
    town: buildSceneTiles("town"),
    forest: buildSceneTiles("forest"),
    ruins_hill: buildSceneTiles("ruins_hill")
  };

  const canvas = document.getElementById("game-canvas");
  const engine = new Island3DEngine(canvas);
  const fadeEl = document.getElementById("fade-overlay");

  let currentDef = DATA.SCENES[state.scene];
  let half = (currentDef.size - 1) / 2;
  const player = { x: 0, z: 1.5, facing: 0, moving: false, attackTimer: 0, attackCd: 0 };
  let monsters = [];
  let portalCooldown = 0;

  function spawnMonstersForScene() {
    monsters = [];
    if (!currentDef.hasMonsters) return;
    const count = currentDef.id === "forest" ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const gx = 2 + Math.random() * (currentDef.size - 4);
      const gz = 1.5 + Math.random() * (currentDef.size - 4);
      const type = currentDef.id === "ruins_hill" ? (Math.random() < 0.5 ? "golem" : "wisp") : (Math.random() < 0.3 ? "golem" : "slime");
      const info = DATA.MONSTERS[type];
      monsters.push({
        type, name: info.name, hp: info.hp, maxHp: info.hp, atk: info.atk,
        gold: info.gold, drop: info.drop, dropName: info.dropName, color: info.color,
        x: gx - half, z: gz - half, seed: Math.random() * 10, hurtTimer: 0, aiTimer: 0
      });
    }
  }
  spawnMonstersForScene();

  function changeScene(toId, spawnX, spawnZ) {
    if (portalCooldown > 0) return;
    portalCooldown = 1.1;
    fadeEl.classList.add("active");
    setTimeout(() => {
      state.scene = toId;
      currentDef = DATA.SCENES[toId];
      half = (currentDef.size - 1) / 2;
      player.x = spawnX - half;
      player.z = spawnZ - half;
      engine.camX = player.x;
      engine.camZ = player.z;
      spawnMonstersForScene();
      updateHUD(); saveState();
      fadeEl.classList.remove("active");
      toast(`移動：${currentDef.name}`);
    }, 260);
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }
  function saveState() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function loadState() { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }

  // Controls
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
    btn.addEventListener("pointerdown", on); btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off); btn.addEventListener("pointerleave", off);
  });

  function doAttack() {
    if (player.attackCd > 0) return;
    player.attackTimer = 0.22; player.attackCd = 0.34;
    let hitAny = false;
    for (let i = monsters.length - 1; i >= 0; i--) {
      const m = monsters[i];
      if (Math.hypot(m.x - player.x, m.z - player.z) < 2.0) {
        hitAny = true;
        const dmg = state.atk + Math.floor(Math.random() * 6);
        m.hp -= dmg; m.hurtTimer = 0.2;
        engine.spawnParticles(m.x, m.z, "#ffe066", 7);
        engine.spawnText(m.x, m.z, `-${dmg}`, "#ffd86b");
        const ang = Math.atan2(m.z - player.z, m.x - player.x);
        m.x += Math.cos(ang) * 0.45; m.z += Math.sin(ang) * 0.45;
        if (m.hp <= 0) {
          state.gold += m.gold; state[m.drop] = (state[m.drop] || 0) + 1;
          state.stats.slain += 1;
          engine.spawnParticles(m.x, m.z, m.color, 14);
          engine.spawnText(m.x, m.z, `+${m.dropName}`, "#7ce8a5");
          toast(`${m.name}討伐！ +${m.gold}G / ${m.dropName}+1`);
          monsters.splice(i, 1);
          checkAchievements(); updateHUD(); saveState();
        }
      }
    }
    if (!hitAny) {
      const gx = Math.round(player.x + half), gz = Math.round(player.z + half);
      const adj = mapCache[state.scene].find(t => t.prop && Math.hypot(t.x - gx, t.z - gz) <= 1.3);
      if (adj) {
        if (adj.prop === "tree") { state.wood += 2; toast("木材 +2！"); }
        else { state.stone += 2; toast("石材 +2！"); }
        adj.prop = null; updateHUD(); saveState();
      }
    }
  }

  function doInteract() {
    // 1. Check nearby NPCs first! (Talking advances the story)
    for (const npc of currentDef.npcs) {
      if (Math.hypot((npc.x - half) - player.x, (npc.z - half) - player.z) < 1.9) {
        talkToNpc(npc);
        return;
      }
    }
    // 2. Check nearby Ruins in this scene
    for (const r of DATA.RUINS) {
      if (r.scene !== state.scene || state.restored[r.id]) continue;
      if (Math.hypot((r.x - half) - player.x, (r.z - half) - player.z) < 1.85) {
        openRuinModal(r);
        return;
      }
    }
    toast("近くに話せるNPCや復興できる跡地がないよ");
  }

  function talkToNpc(npc) {
    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    if (!state.storyDone && q && q.npc === npc.id) {
      if (!q.req || q.req(state)) {
        // Advance story!
        let idx = 0;
        const showLine = () => {
          openModal(`${npc.name}（${npc.role}）`, `
            <div class="story-text">${q.dialogue[idx]}</div>
            <button class="btn-sm gold" id="dlg-next" style="width:100%;padding:10px;">${idx < q.dialogue.length - 1 ? "次へ ▶" : "わかった！"}</button>
          `);
          document.getElementById("dlg-next").onclick = () => {
            if (idx < q.dialogue.length - 1) { idx++; showLine(); }
            else {
              if (q.rewardG) state.gold += q.rewardG;
              if (state.questStep >= DATA.QUESTS.length) state.storyDone = true;
              else state.questStep += 1;
              closeModal(); updateHUD(); saveState();
              if (q.rewardG) toast(`報酬 +${q.rewardG}G 獲得！`);
            }
          };
        };
        showLine();
        return;
      } else {
        openModal(`${npc.name}（${npc.role}）`, `
          <div class="story-text">まだ目標を達成していないみたいだね。<br>目標：<strong>${q.goal}</strong></div>
          <button class="btn-sm" id="dlg-close" style="width:100%;padding:10px;">閉じる</button>
        `);
        document.getElementById("dlg-close").onclick = closeModal;
        return;
      }
    }
    // Casual greeting
    openModal(`${npc.name}（${npc.role}）`, `
      <div class="story-text">こんにちは！浮遊島の復興、一緒に頑張ろうね。</div>
      <button class="btn-sm" id="dlg-close" style="width:100%;padding:10px;">閉じる</button>
    `);
    document.getElementById("dlg-close").onclick = closeModal;
  }

  function openRuinModal(r) {
    const can = state.gold >= r.costG && state.wood >= r.costWood && state.stone >= r.costStone && state.gel >= r.costGel;
    openModal(`🔨 復興：${r.name}`, `
      <p style="margin-bottom:10px;color:#cfe4fa;">${r.desc}</p>
      <div class="card"><h3>必要素材</h3><p>💰 ${r.costG}G（所持 ${state.gold}G）<br>🪵 木材 ${r.costWood}（所持 ${state.wood}）<br>🪨 石材 ${r.costStone}（所持 ${state.stone}）<br>✨ 雲のゼリー ${r.costGel}（所持 ${state.gel}）</p></div>
      <button class="btn-sm gold" id="do-restore" style="width:100%;padding:10px;" ${can ? "" : "disabled"}>${can ? "復興する！" : "素材が足りません"}</button>
    `);
    const btn = document.getElementById("do-restore");
    if (btn && can) {
      btn.onclick = () => {
        state.gold -= r.costG; state.wood -= r.costWood; state.stone -= r.costStone; state.gel -= r.costGel;
        state.restored[r.id] = true; state.stats.restored += 1;
        if (r.atkBonus) state.atk += r.atkBonus;
        engine.spawnParticles(r.x - half, r.z - half, "#ffd86b", 20);
        toast(`🎉 ${r.name}を復興した！`);
        closeModal(); checkAchievements(); updateHUD(); saveState();
      };
    }
  }

  function checkAchievements() {
    DATA.ACHIEVEMENTS.forEach(a => { if (!state.achievements[a.id] && a.check(state)) { state.achievements[a.id] = true; toast(`🏆 実績: ${a.name}`); } });
  }

  function updateHUD() {
    document.getElementById("hud-day").textContent = `${DATA.SEASONS[state.season]} ${state.day}日`;
    document.getElementById("hud-hp").textContent = `${state.hp}`;
    document.getElementById("hud-gold").textContent = `${state.gold}G`;
    document.getElementById("hud-res").textContent = `木${state.wood} 石${state.stone} 💧${state.gel}`;
    document.getElementById("zone-badge").textContent = currentDef.name;
    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    document.getElementById("q-title").textContent = state.storyDone ? "フリー冒険モード" : q.title;
    document.getElementById("q-desc").textContent = state.storyDone ? "全ストーリー達成！" : q.goal;
  }

  const backdrop = document.getElementById("modal-backdrop");
  const mTitle = document.getElementById("modal-title");
  const mBody = document.getElementById("modal-body");
  function openModal(title, html) { mTitle.textContent = title; mBody.innerHTML = html; backdrop.classList.add("open"); }
  function closeModal() { backdrop.classList.remove("open"); }
  document.getElementById("modal-close").onclick = closeModal;
  backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

  document.getElementById("btn-attack").onclick = doAttack;
  document.getElementById("btn-interact").onclick = doInteract;
  document.getElementById("btn-next-day").onclick = () => {
    state.day += 1; if (state.day > 10) { state.day = 1; state.season = (state.season + 1) % 4; }
    state.hp = state.maxHp;
    let inc = 0; DATA.RUINS.forEach(r => { if (state.restored[r.id]) inc += r.dailyG; });
    state.gold += inc; spawnMonstersForScene();
    toast(`おはよう！ ${DATA.SEASONS[state.season]} ${state.day}日` + (inc ? ` (+${inc}G)` : ""));
    updateHUD(); saveState();
  };
  document.getElementById("btn-codex").onclick = () => {
    let html = DATA.ACHIEVEMENTS.map(a => `<div class="card"><div class="card-row"><div><h3>${a.name}</h3><p>${a.desc}</p></div><span class="badge ${state.achievements[a.id] ? "" : "locked"}">${state.achievements[a.id] ? "達成" : "未達成"}</span></div></div>`).join("");
    openModal("📖 実績・戦績", html + `<div class="card"><p>討伐数: ${state.stats.slain} / 復興数: ${state.stats.restored} / 攻撃力: ${state.atk}</p></div>`);
  };
  document.getElementById("btn-reset").onclick = () => { if (confirm("最初からやり直しますか？")) { localStorage.removeItem(SAVE_KEY); location.reload(); } };
  document.getElementById("start-btn").onclick = () => { document.getElementById("title-screen").style.display = "none"; toast("『！』が出ているNPCに話しかけよう！"); };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

  updateHUD();
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (portalCooldown > 0) portalCooldown -= dt;

    let ix = 0, iz = 0;
    if (keys["w"] || keys["arrowup"] || dpadState.up) iz -= 1;
    if (keys["s"] || keys["arrowdown"] || dpadState.down) iz += 1;
    if (keys["a"] || keys["arrowleft"] || dpadState.left) ix -= 1;
    if (keys["d"] || keys["arrowright"] || dpadState.right) ix += 1;

    player.moving = (ix !== 0 || iz !== 0);
    if (player.moving) {
      const len = Math.hypot(ix, iz); ix /= len; iz /= len;
      const cy = Math.cos(-engine.yaw), sy = Math.sin(-engine.yaw);
      const wx = ix * cy - iz * sy, wz = ix * sy + iz * cy;
      player.x = Math.max(-half + 0.15, Math.min(half - 0.15, player.x + wx * 4.4 * dt));
      player.z = Math.max(-half + 0.15, Math.min(half - 0.15, player.z + wz * 4.4 * dt));
      player.facing = Math.atan2(wz, wx);

      // Check portals for scene transition!
      if (portalCooldown <= 0) {
        for (const po of currentDef.portals) {
          if (Math.hypot((po.x - half) - player.x, (po.z - half) - player.z) < 0.85) {
            changeScene(po.to, po.spawnX, po.spawnZ);
            break;
          }
        }
      }
    }
    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.attackCd > 0) player.attackCd -= dt;

    for (const m of monsters) {
      if (m.hurtTimer > 0) m.hurtTimer -= dt;
      const dist = Math.hypot(player.x - m.x, player.z - m.z);
      if (dist < 3.6 && dist > 0.78) {
        const ang = Math.atan2(player.z - m.z, player.x - m.x);
        m.x += Math.cos(ang) * 1.15 * dt; m.z += Math.sin(ang) * 1.15 * dt;
      }
      if (dist < 0.88) {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.1; state.hp = Math.max(0, state.hp - m.atk);
          engine.spawnText(player.x, player.z, `-${m.atk}`, "#ff6b81");
          if (state.hp <= 0) { state.hp = state.maxHp; changeScene("town", 5, 5); toast("倒れた…町で目を覚ました！"); }
          updateHUD();
        }
      }
    }

    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    const questNpcId = (!state.storyDone && q) ? q.npc : null;
    engine.render(state, currentDef, mapCache[state.scene], player, monsters, DATA.RUINS, questNpcId);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
