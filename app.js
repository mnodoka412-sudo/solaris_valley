(() => {
  const SAVE_KEY = "solaris_valley_save_v7";
  const DATA = window.GAME_DATA;

  function buildProps(sceneId) {
    const def = DATA.SCENES[sceneId];
    const half = def.size / 2 - 2;
    const list = [];
    const count = sceneId === "forest" ? 20 : (sceneId === "cave" ? 14 : 10);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * half * 1.8;
      const z = (Math.random() - 0.5) * half * 1.8;
      if (Math.hypot(x, z) < 4.5) continue; // Keep center spawn clear
      list.push({ x, z, type: sceneId === "cave" || sceneId === "ruins_hill" ? "rock" : (Math.random() < 0.7 ? "tree" : "rock") });
    }
    return list;
  }

  function createInitialState() {
    return {
      scene: "town", day: 1, season: 0, gold: 180,
      hp: 100, maxHp: 100, wood: 6, stone: 5, gel: 2, atk: 18,
      questStep: 1, storyDone: false, restored: {},
      stats: { slain: 0, restored: 0 }, achievements: {}
    };
  }

  let state = loadState() || createInitialState();
  const propsCache = {};
  Object.keys(DATA.SCENES).forEach(k => propsCache[k] = buildProps(k));

  const canvas = document.getElementById("game-canvas");
  const engine = new OpenWorld3DEngine(canvas);
  const fadeEl = document.getElementById("fade-overlay");

  let currentDef = DATA.SCENES[state.scene];
  const player = { x: 0, z: 2, yaw: 0, moving: false, attackTimer: 0, attackCd: 0 };
  let monsters = [];
  let portalCooldown = 0;

  function spawnMonsters() {
    monsters = [];
    if (!currentDef.hasMonsters) return;
    const types = currentDef.monsterTypes || ["slime"];
    for (let i = 0; i < 6; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const info = DATA.MONSTERS[type];
      monsters.push({
        type, name: info.name, hp: info.hp, maxHp: info.hp, atk: info.atk,
        gold: info.gold, drop: info.drop, dropName: info.dropName, color: info.color,
        x: (Math.random() - 0.5) * 16, z: (Math.random() - 0.5) * 16,
        seed: Math.random() * 10, hurtTimer: 0, aiTimer: 0
      });
    }
  }
  spawnMonsters();

  function changeScene(toId, spawnX, spawnZ) {
    if (portalCooldown > 0) return;
    portalCooldown = 1.2;
    fadeEl.classList.add("active");
    setTimeout(() => {
      state.scene = toId; currentDef = DATA.SCENES[toId];
      player.x = spawnX; player.z = spawnZ;
      spawnMonsters(); updateHUD(); saveState();
      fadeEl.classList.remove("active");
      toast(`移動：${currentDef.name}`);
    }, 240);
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
  }
  function saveState() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function loadState() { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }

  const keys = {};
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase(); keys[k] = true;
    if (k === " ") { e.preventDefault(); doAttack(); }
    if (k === "e") doInteract();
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
    let hit = false;
    for (let i = monsters.length - 1; i >= 0; i--) {
      const m = monsters[i];
      if (Math.hypot(m.x - player.x, m.z - player.z) < 2.9) {
        hit = true;
        const dmg = state.atk + Math.floor(Math.random() * 6);
        m.hp -= dmg; m.hurtTimer = 0.2;
        engine.spawnParticles(m.x, m.z, "#ffe066", 7);
        engine.spawnText(m.x, m.z, `-${dmg}`, "#ffd86b");
        const ang = Math.atan2(m.z - player.z, m.x - player.x);
        m.x += Math.cos(ang) * 0.6; m.z += Math.sin(ang) * 0.6;
        if (m.hp <= 0) {
          state.gold += m.gold; state[m.drop] = (state[m.drop] || 0) + 1;
          state.stats.slain += 1;
          engine.spawnParticles(m.x, m.z, m.color, 14);
          toast(`${m.name}討伐！ +${m.gold}G / ${m.dropName}+1`);
          monsters.splice(i, 1); checkAch(); updateHUD(); saveState();
        }
      }
    }
    if (!hit) {
      const list = propsCache[state.scene];
      const idx = list.findIndex(p => Math.hypot(p.x - player.x, p.z - player.z) < 2.4);
      if (idx >= 0) {
        const pr = list.splice(idx, 1)[0];
        if (pr.type === "tree") { state.wood += 2; toast("木材 +2！"); }
        else { state.stone += 2; toast("石材 +2！"); }
        updateHUD(); saveState();
      }
    }
  }

  function doInteract() {
    for (const npc of currentDef.npcs) {
      if (Math.hypot(npc.x - player.x, npc.z - player.z) < 2.8) { talkToNpc(npc); return; }
    }
    for (const r of DATA.RUINS) {
      if (r.scene !== state.scene || state.restored[r.id]) continue;
      if (Math.hypot(r.x - player.x, r.z - player.z) < 3.0) { openRuinModal(r); return; }
    }
    toast("近くに話せるNPCや復興できる跡地がないよ");
  }

  function talkToNpc(npc) {
    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    if (!state.storyDone && q && q.npc === npc.id) {
      if (!q.req || q.req(state)) {
        let idx = 0;
        const show = () => {
          openModal(`${npc.name}（${npc.role}）`, `<div class="story-text">${q.dialogue[idx]}</div><button class="btn-sm gold" id="dlg-next" style="width:100%;padding:10px;">${idx < q.dialogue.length - 1 ? "次へ ▶" : "わかった！"}</button>`);
          document.getElementById("dlg-next").onclick = () => {
            if (idx < q.dialogue.length - 1) { idx++; show(); }
            else {
              if (q.rewardG) state.gold += q.rewardG;
              if (state.questStep >= DATA.QUESTS.length) state.storyDone = true;
              else state.questStep += 1;
              closeModal(); updateHUD(); saveState();
              if (q.rewardG) toast(`報酬 +${q.rewardG}G 獲得！`);
            }
          };
        };
        show(); return;
      } else {
        openModal(`${npc.name}（${npc.role}）`, `<div class="story-text">目標：<strong>${q.goal}</strong></div><button class="btn-sm" id="dlg-c" style="width:100%;padding:10px;">閉じる</button>`);
        document.getElementById("dlg-c").onclick = closeModal; return;
      }
    }
    openModal(`${npc.name}（${npc.role}）`, `<div class="story-text">やあ！このエリアの景色、最高だろう？</div><button class="btn-sm" id="dlg-c" style="width:100%;padding:10px;">閉じる</button>`);
    document.getElementById("dlg-c").onclick = closeModal;
  }

  function openRuinModal(r) {
    const can = state.gold >= r.costG && state.wood >= r.costWood && state.stone >= r.costStone && state.gel >= r.costGel;
    openModal(`🔨 復興：${r.name}`, `<p style="margin-bottom:10px;">${r.desc}</p><div class="card"><h3>必要素材</h3><p>💰${r.costG}G / 木${r.costWood} / 石${r.costStone} / ゼリー${r.costGel}</p></div><button class="btn-sm gold" id="do-res" style="width:100%;padding:10px;" ${can ? "" : "disabled"}>${can ? "復興する！" : "素材不足"}</button>`);
    const b = document.getElementById("do-res");
    if (b && can) b.onclick = () => {
      state.gold -= r.costG; state.wood -= r.costWood; state.stone -= r.costStone; state.gel -= r.costGel;
      state.restored[r.id] = true; state.stats.restored += 1; if (r.atkBonus) state.atk += r.atkBonus;
      toast(`🎉 ${r.name}を復興！`); closeModal(); checkAch(); updateHUD(); saveState();
    };
  }

  function checkAch() { DATA.ACHIEVEMENTS.forEach(a => { if (!state.achievements[a.id] && a.check(state)) { state.achievements[a.id] = true; toast(`🏆 実績: ${a.name}`); } }); }

  function updateHUD() {
    document.getElementById("hud-day").textContent = `${DATA.SEASONS[state.season]} ${state.day}日`;
    document.getElementById("hud-hp").textContent = `${state.hp}`;
    document.getElementById("hud-gold").textContent = `${state.gold}G`;
    document.getElementById("hud-res").textContent = `木${state.wood} 石${state.stone} 💧${state.gel}`;
    document.getElementById("zone-badge").textContent = currentDef.name;
    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    document.getElementById("q-title").textContent = state.storyDone ? "フリー冒険モード" : q.title;
    document.getElementById("q-desc").textContent = state.storyDone ? "全6エリアを自由に探索！" : q.goal;
  }

  const backdrop = document.getElementById("modal-backdrop");
  const mTitle = document.getElementById("modal-title"), mBody = document.getElementById("modal-body");
  function openModal(t, h) { mTitle.textContent = t; mBody.innerHTML = h; backdrop.classList.add("open"); }
  function closeModal() { backdrop.classList.remove("open"); }
  document.getElementById("modal-close").onclick = closeModal;
  backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

  document.getElementById("btn-attack").onclick = doAttack;
  document.getElementById("btn-interact").onclick = doInteract;
  document.getElementById("btn-next-day").onclick = () => {
    state.day += 1; if (state.day > 10) { state.day = 1; state.season = (state.season + 1) % 4; }
    state.hp = state.maxHp; let inc = 0; DATA.RUINS.forEach(r => { if (state.restored[r.id]) inc += r.dailyG; });
    state.gold += inc; spawnMonsters(); toast(`おはよう！ ${DATA.SEASONS[state.season]} ${state.day}日` + (inc ? ` (+${inc}G)` : "")); updateHUD(); saveState();
  };
  document.getElementById("btn-codex").onclick = () => {
    openModal("📖 ワールド・実績", `<div class="card"><h3>全6エリア一覧</h3><p>ソラリスの町 / モンスターの森 / 結晶の洞窟 / 古代灯台の丘 / 風の市場 / 雲海の浜辺</p></div>` + DATA.ACHIEVEMENTS.map(a => `<div class="card"><div class="card-row"><div><h3>${a.name}</h3><p>${a.desc}</p></div><span class="badge ${state.achievements[a.id] ? "" : "locked"}">${state.achievements[a.id] ? "達成" : "未達成"}</span></div></div>`).join(""));
  };
  document.getElementById("btn-reset").onclick = () => { if (confirm("初期化しますか？")) { localStorage.removeItem(SAVE_KEY); location.reload(); } };
  document.getElementById("start-btn").onclick = () => { document.getElementById("title-screen").style.display = "none"; toast("画面ドラッグで視点回転 / WASDで移動！"); };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  updateHUD();

  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (portalCooldown > 0) portalCooldown -= dt;

    // Camera-relative movement (Genshin style!)
    let fwd = 0, right = 0;
    if (keys["w"] || keys["arrowup"] || dpadState.up) fwd += 1;
    if (keys["s"] || keys["arrowdown"] || dpadState.down) fwd -= 1;
    if (keys["d"] || keys["arrowright"] || dpadState.right) right += 1;
    if (keys["a"] || keys["arrowleft"] || dpadState.left) right -= 1;

    player.moving = (fwd !== 0 || right !== 0);
    if (player.moving) {
      const len = Math.hypot(fwd, right); fwd /= len; right /= len;
      const fx = Math.sin(engine.camYaw), fz = -Math.cos(engine.camYaw);
      const rx = Math.cos(engine.camYaw), rz = Math.sin(engine.camYaw);
      const mx = fx * fwd + rx * right;
      const mz = fz * fwd + rz * right;
      const targetYaw = Math.atan2(mx, mz);
      const diff = Math.atan2(Math.sin(targetYaw - player.yaw), Math.cos(targetYaw - player.yaw));
      player.yaw += diff * Math.min(1, dt * 14);
      const bound = currentDef.size / 2 - 1.2;
      player.x = Math.max(-bound, Math.min(bound, player.x + mx * 6.5 * dt));
      player.z = Math.max(-bound, Math.min(bound, player.z + mz * 6.5 * dt));

      if (portalCooldown <= 0) {
        for (const po of currentDef.portals) {
          if (Math.hypot(po.x - player.x, po.z - player.z) < 1.8) { changeScene(po.to, po.spawnX, po.spawnZ); break; }
        }
      }
    }
    if (player.attackTimer > 0) player.attackTimer -= dt;
    if (player.attackCd > 0) player.attackCd -= dt;

    for (const m of monsters) {
      if (m.hurtTimer > 0) m.hurtTimer -= dt;
      const dist = Math.hypot(player.x - m.x, player.z - m.z);
      if (dist < 6.5 && dist > 1.3) {
        const ang = Math.atan2(player.z - m.z, player.x - m.x);
        m.x += Math.cos(ang) * 1.9 * dt; m.z += Math.sin(ang) * 1.9 * dt;
      }
      if (dist < 1.45) {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.1; state.hp = Math.max(0, state.hp - m.atk);
          engine.spawnText(player.x, player.z, `-${m.atk}`, "#ff6b81");
          if (state.hp <= 0) { state.hp = state.maxHp; changeScene("town", 0, 2); toast("倒れた…町に戻った！"); }
          updateHUD();
        }
      }
    }

    const q = DATA.QUESTS.find(x => x.step === state.questStep);
    engine.render(state, currentDef, propsCache[state.scene], player, monsters, DATA.RUINS, (!state.storyDone && q) ? q.npc : null);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
