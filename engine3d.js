// Custom 3D Multi-Scene Action Engine (Humanoid Characters, Distinct Monsters, Portals)
class Island3DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.yaw = Math.PI * 0.25;
    this.pitch = 0.60;
    this.zoom = 1.12;
    this.time = 0;
    this.camX = 0;
    this.camZ = 0;
    this.particles = [];
    this.floatingTexts = [];
    this.clouds = [];
    for (let i = 0; i < 14; i++) {
      this.clouds.push({ x: (Math.random() - 0.5) * 32, y: -2.5 - Math.random() * 2.2, z: (Math.random() - 0.5) * 32, s: 1.5 + Math.random() * 2, spd: 0.14 + Math.random() * 0.14 });
    }
    this._setupCameraDrag();
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _setupCameraDrag() {
    let dragging = false, lastX = 0, lastY = 0;
    this.canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      this.yaw -= (e.clientX - lastX) * 0.007;
      this.pitch = Math.max(0.36, Math.min(1.06, this.pitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX; lastY = e.clientY;
    });
    const end = () => dragging = false;
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", end);
    this.canvas.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom = Math.max(0.7, Math.min(1.9, this.zoom - e.deltaY * 0.0009)); }, { passive: false });
  }

  project(x, y, z) {
    const rx0 = x - this.camX, rz0 = z - this.camZ;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const rx = rx0 * cy - rz0 * sy;
    const rz = rx0 * sy + rz0 * cy;
    const ry = y * cp - rz * sp;
    const depth = -(y * sp + rz * cp);
    const baseScale = Math.min(this.width, this.height) * 0.088 * this.zoom;
    const persp = 20 / (20 + depth * 0.35 + 7);
    return { x: this.width * 0.5 + rx * baseScale * persp, y: this.height * 0.54 - ry * baseScale * persp, depth, scale: baseScale * persp };
  }

  spawnParticles(wx, wz, color, count = 8, baseY = 0.45) {
    for (let i = 0; i < count; i++) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 0.4, y: baseY + Math.random() * 0.3, z: wz + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 0.06, vy: 0.04 + Math.random() * 0.05, vz: (Math.random() - 0.5) * 0.06, life: 1, color });
    }
  }

  spawnText(wx, wz, text, color = "#fff") {
    this.floatingTexts.push({ x: wx, y: 1.35, z: wz, text, color, life: 1 });
  }

  _drawPoly(pts, fill, stroke = null) {
    const ctx = this.ctx;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  _drawBox(cx, baseY, cz, w, h, d, topC, leftC, rightC) {
    const hw = w / 2, hd = d / 2;
    const p000 = this.project(cx - hw, baseY, cz - hd);
    const p100 = this.project(cx + hw, baseY, cz - hd);
    const p101 = this.project(cx + hw, baseY, cz + hd);
    const p001 = this.project(cx - hw, baseY, cz + hd);
    const p010 = this.project(cx - hw, baseY + h, cz - hd);
    const p110 = this.project(cx + hw, baseY + h, cz - hd);
    const p111 = this.project(cx + hw, baseY + h, cz + hd);
    const p011 = this.project(cx - hw, baseY + h, cz + hd);
    const faces = [
      { pts: [p000, p100, p110, p010], c: leftC, d: (p000.depth + p100.depth + p010.depth + p110.depth) / 4 },
      { pts: [p100, p101, p111, p110], c: rightC, d: (p100.depth + p101.depth + p110.depth + p111.depth) / 4 },
      { pts: [p101, p001, p011, p111], c: leftC, d: (p101.depth + p001.depth + p011.depth + p111.depth) / 4 },
      { pts: [p001, p000, p010, p011], c: rightC, d: (p001.depth + p000.depth + p010.depth + p011.depth) / 4 }
    ].sort((a, b) => a.d - b.d);
    faces.slice(0, 2).forEach(f => this._drawPoly(f.pts, f.c, null));
    this._drawPoly([p010, p110, p111, p011], topC, "rgba(255,255,255,0.06)");
  }

  // Articulated 3D Humanoid (head, torso, swinging arms & legs)
  _drawHumanoid(x, z, tunic, hair, skin, walking, facing, hasSword = false, attackTimer = 0) {
    const t = this.time * 12;
    const swing = walking ? Math.sin(t) * 0.14 : 0;
    const bob = walking ? Math.abs(Math.sin(t)) * 0.08 : Math.sin(this.time * 3) * 0.02;

    // Shadow
    const sp = this.project(x, 0.02, z);
    this.ctx.fillStyle = "rgba(0,0,0,0.32)";
    this.ctx.beginPath(); this.ctx.ellipse(sp.x, sp.y, 12 * this.zoom, 6 * this.zoom, 0, 0, Math.PI * 2); this.ctx.fill();

    // Left & Right Legs
    this._drawBox(x - 0.1, 0.0 + Math.max(0, swing), z, 0.13, 0.28, 0.13, "#3c4a5c", "#2d3847", "#222b36");
    this._drawBox(x + 0.1, 0.0 + Math.max(0, -swing), z, 0.13, 0.28, 0.13, "#3c4a5c", "#2d3847", "#222b36");
    // Torso
    this._drawBox(x, 0.28 + bob, z, 0.34, 0.36, 0.24, tunic, tunic, "#1f2a38");
    // Left & Right Arms
    this._drawBox(x - 0.24, 0.30 + bob - swing * 0.5, z, 0.12, 0.30, 0.12, skin, tunic, "#24303f");
    this._drawBox(x + 0.24, 0.30 + bob + swing * 0.5, z, 0.12, 0.30, 0.12, skin, tunic, "#24303f");
    // Head
    this._drawBox(x, 0.66 + bob, z, 0.30, 0.28, 0.28, skin, skin, "#c9966f");
    // Hair
    this._drawBox(x, 0.90 + bob, z, 0.33, 0.13, 0.31, hair, hair, "#1f1916");

    // Sword Slash VFX for Player
    if (hasSword && attackTimer > 0) {
      const sx = x + Math.cos(facing) * 0.9;
      const sz = z + Math.sin(facing) * 0.9;
      const p = this.project(sx, 0.5, sz);
      this.ctx.strokeStyle = "#fff59d";
      this.ctx.lineWidth = 6;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 26 * this.zoom, facing - 1.15, facing + 1.15);
      this.ctx.stroke();
    }
  }

  // Distinct 3D Monster Silhouettes
  _drawMonster(m) {
    const hop = Math.abs(Math.sin(this.time * 5 + m.seed)) * 0.15;
    const c = m.hurtTimer > 0 ? "#ffffff" : m.color;
    const sp = this.project(m.x, 0.02, m.z);
    this.ctx.fillStyle = "rgba(0,0,0,0.28)";
    this.ctx.beginPath(); this.ctx.ellipse(sp.x, sp.y, 12 * this.zoom, 6 * this.zoom, 0, 0, Math.PI * 2); this.ctx.fill();

    if (m.type === "slime") {
      // Squishy dome slime + little crown bump
      this._drawBox(m.x, hop, m.z, 0.50, 0.28, 0.50, c, c, "#2e7f8c");
      this._drawBox(m.x, hop + 0.28, m.z, 0.32, 0.14, 0.32, "#a8f7fa", c, "#3699a8");
    } else if (m.type === "golem") {
      // Hulking humanoid rock golem with thick arms
      this._drawBox(m.x - 0.16, 0, m.z, 0.18, 0.30, 0.18, "#6c7a89", "#525e6b", "#3d4650");
      this._drawBox(m.x + 0.16, 0, m.z, 0.18, 0.30, 0.18, "#6c7a89", "#525e6b", "#3d4650");
      this._drawBox(m.x, 0.30 + hop * 0.3, m.z, 0.58, 0.52, 0.42, "#5b8a67", c, "#4d5966");
      this._drawBox(m.x - 0.38, 0.22, m.z, 0.20, 0.50, 0.20, c, "#63707d", "#454f59");
      this._drawBox(m.x + 0.38, 0.22, m.z, 0.20, 0.50, 0.20, c, "#63707d", "#454f59");
      this._drawBox(m.x, 0.82 + hop * 0.3, m.z, 0.32, 0.26, 0.30, "#ffd166", c, "#4d5966");
    } else {
      // Floating Wisp with glowing core
      const floatY = 0.45 + Math.sin(this.time * 6 + m.seed) * 0.18;
      this._drawBox(m.x, floatY, m.z, 0.34, 0.34, 0.34, "#fff3b0", c, "#e09f3e");
      this._drawBox(m.x, floatY + 0.34, m.z, 0.18, 0.18, 0.18, "#ffffff", "#ffe66d", "#f4a261");
    }

    // HP bar
    const p = this.project(m.x, m.type === "golem" ? 1.38 : 1.02, m.z);
    this.ctx.fillStyle = "rgba(0,0,0,0.65)"; this.ctx.fillRect(p.x - 16, p.y - 4, 32, 5);
    this.ctx.fillStyle = "#ff5c7c"; this.ctx.fillRect(p.x - 15, p.y - 3, 30 * Math.max(0, m.hp / m.maxHp), 3);
  }

  render(state, sceneDef, mapTiles, player, monsters, ruins, questNpcId) {
    this.time += 0.016;
    const ctx = this.ctx;
    this.camX += (player.x - this.camX) * 0.1;
    this.camZ += (player.z - this.camZ) * 0.1;

    // Sky
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    g.addColorStop(0, sceneDef.skyTop); g.addColorStop(0.55, sceneDef.skyMid); g.addColorStop(1, sceneDef.skyBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.width, this.height);

    // Clouds
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (const c of this.clouds) {
      c.x += c.spd * 0.016; if (c.x > 16) c.x = -16;
      const p = this.project(c.x, c.y, c.z);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, c.s * p.scale * 0.7, c.s * p.scale * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    }

    const half = (sceneDef.size - 1) / 2;
    const baseR = sceneDef.size * 0.56;
    const tip = this.project(0, -3.8, 0);
    const c1 = this.project(-baseR, -0.35, -baseR), c2 = this.project(baseR, -0.35, -baseR);
    const c3 = this.project(baseR, -0.35, baseR), c4 = this.project(-baseR, -0.35, baseR);
    this._drawPoly([c1, c2, tip], "#4e3e33"); this._drawPoly([c2, c3, tip], "#3c2f27");
    this._drawPoly([c3, c4, tip], "#59483b"); this._drawPoly([c4, c1, tip], "#45372d");

    // Draw flat tiles
    const sortedTiles = mapTiles.map(t => {
      const wx = t.x - half, wz = t.z - half;
      return { tile: t, wx, wz, depth: this.project(wx, 0, wz).depth };
    }).sort((a, b) => b.depth - a.depth);
    for (const item of sortedTiles) {
      const t = item.tile;
      let topC = t.isPath ? sceneDef.pathColor : sceneDef.ground;
      if (t.type === "soil") topC = t.watered ? "#543b29" : "#876347";
      this._drawBox(item.wx, -0.35, item.wz, 0.98, 0.35, 0.98, topC, "#6e5643", "#574334");
    }

    // Draw Portals (Scene Transitions!)
    const drawList = [];
    for (const po of sceneDef.portals) {
      const wx = po.x - half, wz = po.z - half;
      drawList.push({
        depth: this.project(wx, 0.3, wz).depth,
        draw: () => {
          const pulse = 0.6 + Math.sin(this.time * 5) * 0.15;
          this._drawBox(wx, 0, wz, 0.72, 0.18, 0.72, "#74f2ff", "#38b6ff", "#1e88e5");
          const p = this.project(wx, 0.95 + Math.sin(this.time * 4) * 0.08, wz);
          const rg = ctx.createRadialGradient(p.x, p.y + 18, 4, p.x, p.y + 18, 34);
          rg.addColorStop(0, `rgba(116,242,255,${pulse})`); rg.addColorStop(1, "rgba(116,242,255,0)");
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y + 18, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(po.label, p.x, p.y);
        }
      });
    }

    // Props (trees/rocks)
    for (const t of mapTiles) {
      if (!t.prop) continue;
      const wx = t.x - half, wz = t.z - half;
      drawList.push({
        depth: this.project(wx, 0.2, wz).depth,
        draw: () => {
          if (t.prop === "tree") {
            this._drawBox(wx, 0, wz, 0.18, 0.45, 0.18, "#7d5438", "#614029", "#4f3320");
            this._drawBox(wx, 0.42, wz, 0.70, 0.50, 0.70, "#2d8a4e", "#226e3d", "#1a5730");
            this._drawBox(wx, 0.88, wz, 0.46, 0.34, 0.46, "#36a35d", "#297d46", "#1e6135");
          } else {
            this._drawBox(wx, 0, wz, 0.56, 0.36, 0.52, "#b8c3ce", "#8694a3", "#6b7885");
          }
        }
      });
    }

    // Ruins in current scene
    for (const r of ruins) {
      if (r.scene !== sceneDef.id) continue;
      const wx = r.x - half, wz = r.z - half;
      const done = !!state.restored[r.id];
      drawList.push({
        depth: this.project(wx, 0.4, wz).depth,
        draw: () => {
          if (!done) {
            this._drawBox(wx - 0.14, 0, wz + 0.1, 0.52, 0.28, 0.46, "#8c9299", "#696e75", "#51565c");
            this._drawBox(wx + 0.18, 0, wz - 0.12, 0.36, 0.48, 0.36, "#9ea4ab", "#70757c", "#595d63");
            const p = this.project(wx, 1.0 + Math.sin(this.time * 4) * 0.08, wz);
            ctx.fillStyle = "#ffd86b"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
            ctx.fillText(`🔨 ${r.name}`, p.x, p.y);
          } else {
            if (r.id === "ruin_fountain") {
              this._drawBox(wx, 0, wz, 0.82, 0.22, 0.82, "#dce6f0", "#b2bec9", "#8c98a3");
              this._drawBox(wx, 0.22, wz, 0.32, 0.65, 0.32, "#6ee7ff", "#3ea8e8", "#2980b9");
            } else if (r.id === "ruin_bakery") {
              this._drawBox(wx, 0, wz, 0.82, 0.65, 0.82, "#f7e3c4", "#e3cca6", "#ccb38b");
              this._drawBox(wx, 0.65, wz, 0.90, 0.28, 0.90, "#d9822b", "#b8681f", "#965317");
            } else if (r.id === "ruin_smithy") {
              this._drawBox(wx, 0, wz, 0.84, 0.62, 0.84, "#6d7682", "#555d69", "#434954");
              this._drawBox(wx, 0.62, wz, 0.34, 0.48, 0.34, "#ff8b3d", "#3d434d", "#2c3138");
            } else if (r.id === "ruin_beacon") {
              this._drawBox(wx, 0, wz, 0.72, 1.65, 0.72, "#fff4d1", "#e6d29c", "#c9b379");
              this._drawBox(wx, 1.65, wz, 0.54, 0.54, 0.54, "#ffd86b", "#ffb732", "#e89417");
              const bp = this.project(wx, 2.0, wz);
              const br = ctx.createRadialGradient(bp.x, bp.y, 4, bp.x, bp.y, 85);
              br.addColorStop(0, "rgba(255,245,180,0.92)"); br.addColorStop(1, "rgba(255,220,100,0)");
              ctx.fillStyle = br; ctx.beginPath(); ctx.arc(bp.x, bp.y, 85, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      });
    }

    // NPCs (Humanoid villagers with floating name & glowing "!" when they advance the story!)
    for (const npc of sceneDef.npcs) {
      const wx = npc.x - half, wz = npc.z - half;
      drawList.push({
        depth: this.project(wx, 0.4, wz).depth,
        draw: () => {
          this._drawHumanoid(wx, wz, npc.tunic, npc.hair, npc.skin, false, 0, false, 0);
          const p = this.project(wx, 1.32 + Math.sin(this.time * 4) * 0.05, wz);
          ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(npc.name, p.x, p.y);
          if (questNpcId === npc.id) {
            ctx.fillStyle = "#ffd86b"; ctx.font = "bold 18px sans-serif";
            ctx.fillText("！", p.x, p.y - 16);
          }
        }
      });
    }

    // Monsters
    for (const m of monsters) {
      drawList.push({ depth: this.project(m.x, 0.3, m.z).depth, draw: () => this._drawMonster(m) });
    }

    // Player (Humanoid Hero)
    drawList.push({
      depth: this.project(player.x, 0.3, player.z).depth,
      draw: () => this._drawHumanoid(player.x, player.z, "#45aaf2", "#4b3832", "#ffd9b3", player.moving, player.facing, true, player.attackTimer)
    });

    drawList.sort((a, b) => b.depth - a.depth);
    for (const d of drawList) d.draw();

    // Particles & Floating text
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.z += pt.vz; pt.life -= 0.03;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      const p = this.project(pt.x, pt.y, pt.z);
      ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += 0.025; ft.life -= 0.022;
      if (ft.life <= 0) { this.floatingTexts.splice(i, 1); continue; }
      const p = this.project(ft.x, ft.y, ft.z);
      ctx.globalAlpha = ft.life; ctx.fillStyle = ft.color;
      ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(ft.text, p.x, p.y); ctx.globalAlpha = 1;
    }
  }
}
window.Island3DEngine = Island3DEngine;
