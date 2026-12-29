// Custom 3D Action RPG Engine (Zero external dependencies - 100% offline PWA)
class Island3DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.yaw = Math.PI * 0.25;
    this.pitch = 0.62;
    this.zoom = 1.15;
    this.time = 0;

    this.gridSize = 12;
    this.tiles = [];
    this.camX = 0;
    this.camZ = 0;

    this.particles = [];
    this.floatingTexts = [];
    this.clouds = [];
    for (let i = 0; i < 16; i++) {
      this.clouds.push({
        x: (Math.random() - 0.5) * 34,
        y: -2.2 - Math.random() * 2.5,
        z: (Math.random() - 0.5) * 34,
        s: 1.4 + Math.random() * 2.0,
        spd: 0.14 + Math.random() * 0.16
      });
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
    this.canvas.addEventListener("pointerdown", (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      this.yaw -= (e.clientX - lastX) * 0.007;
      this.pitch = Math.max(0.36, Math.min(1.08, this.pitch + (e.clientY - lastY) * 0.005));
      lastX = e.clientX; lastY = e.clientY;
    });
    const end = () => dragging = false;
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", end);
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom = Math.max(0.7, Math.min(1.9, this.zoom - e.deltaY * 0.0009));
    }, { passive: false });
  }

  project(x, y, z) {
    const rx0 = x - this.camX;
    const rz0 = z - this.camZ;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);

    const rx = rx0 * cy - rz0 * sy;
    const rz = rx0 * sy + rz0 * cy;
    const ry = y * cp - rz * sp;
    const depth = -(y * sp + rz * cp);

    const baseScale = Math.min(this.width, this.height) * 0.088 * this.zoom;
    const fov = 20;
    const persp = fov / (fov + depth * 0.35 + 7);
    return {
      x: this.width * 0.5 + rx * baseScale * persp,
      y: this.height * 0.54 - ry * baseScale * persp,
      depth,
      scale: baseScale * persp
    };
  }

  spawnParticles(wx, wz, color, count = 8, baseY = 0.45) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: wx + (Math.random() - 0.5) * 0.4,
        y: baseY + Math.random() * 0.3,
        z: wz + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * 0.06,
        vy: 0.04 + Math.random() * 0.05,
        vz: (Math.random() - 0.5) * 0.06,
        life: 1,
        color
      });
    }
  }

  spawnText(wx, wz, text, color = "#fff") {
    this.floatingTexts.push({ x: wx, y: 1.25, z: wz, text, color, life: 1 });
  }

  _drawPoly(pts, fill, stroke = null) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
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
    this._drawPoly([p010, p110, p111, p011], topC, "rgba(255,255,255,0.08)");
  }

  render(state, player, monsters, ruins) {
    this.time += 0.016;
    const ctx = this.ctx;

    // Smooth camera follow
    this.camX += (player.x - this.camX) * 0.1;
    this.camZ += (player.z - this.camZ) * 0.1;

    // Sky
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    const dayRatio = Math.max(0.15, Math.min(0.88, 1 - state.stamina / state.maxStamina));
    if (dayRatio < 0.72) {
      g.addColorStop(0, "#1c4b7a"); g.addColorStop(0.55, "#4d97c4"); g.addColorStop(1, "#bfe3f7");
    } else {
      g.addColorStop(0, "#182442"); g.addColorStop(0.55, "#5c4d7a"); g.addColorStop(1, "#e09567");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);

    // Sun
    const sunP = { x: this.width * 0.8, y: this.height * 0.15 };
    const rg = ctx.createRadialGradient(sunP.x, sunP.y, 4, sunP.x, sunP.y, 70);
    rg.addColorStop(0, "rgba(255,244,196,0.95)"); rg.addColorStop(1, "rgba(255,214,112,0)");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sunP.x, sunP.y, 70, 0, Math.PI * 2); ctx.fill();

    // Clouds
    ctx.fillStyle = "rgba(255,255,255,0.26)";
    for (const c of this.clouds) {
      c.x += c.spd * 0.016; if (c.x > 17) c.x = -17;
      const p = this.project(c.x, c.y, c.z);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, c.s * p.scale * 0.7, c.s * p.scale * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    }

    const half = (this.gridSize - 1) / 2;
    const baseR = this.gridSize * 0.56;
    const tip = this.project(0, -4.0, 0);
    const c1 = this.project(-baseR, -0.35, -baseR);
    const c2 = this.project(baseR, -0.35, -baseR);
    const c3 = this.project(baseR, -0.35, baseR);
    const c4 = this.project(-baseR, -0.35, baseR);
    this._drawPoly([c1, c2, tip], "#4e3e33");
    this._drawPoly([c2, c3, tip], "#3c2f27");
    this._drawPoly([c3, c4, tip], "#59483b");
    this._drawPoly([c4, c1, tip], "#45372d");

    const seasonGrass = ["#68c97b", "#52b86a", "#d9a24c", "#dcebf7"][state.season] || "#68c97b";

    // Draw flat tiles back-to-front
    const sortedTiles = state.tiles.map(t => {
      const wx = t.x - half, wz = t.z - half;
      return { tile: t, wx, wz, depth: this.project(wx, 0, wz).depth };
    }).sort((a, b) => b.depth - a.depth);

    for (const item of sortedTiles) {
      const t = item.tile;
      let topC = seasonGrass, sideL = "#735844", sideR = "#5a4435";
      if (t.zone === "forest") { topC = "#3f8a53"; sideL = "#4f3e32"; sideR = "#3d2f25"; }
      else if (t.zone === "ruins") { topC = "#a8b0b8"; sideL = "#737b85"; sideR = "#5a626b"; }
      else if (t.type === "water") { topC = "#3ea8e8"; sideL = "#2876ab"; sideR = "#1d5b87"; }
      else if (t.type === "soil") { topC = t.watered ? "#543b29" : "#876347"; }
      this._drawBox(item.wx, -0.35, item.wz, 0.98, t.type === "water" ? 0.22 : 0.35, 0.98, topC, sideL, sideR);
    }

    // Collect 3D drawables (props, ruins, monsters, player) and depth-sort them
    const drawList = [];

    for (const t of state.tiles) {
      const wx = t.x - half, wz = t.z - half;
      if (t.prop) {
        drawList.push({
          depth: this.project(wx, 0.2, wz).depth,
          draw: () => {
            if (t.prop === "tree") {
              this._drawBox(wx, 0, wz, 0.18, 0.45, 0.18, "#7d5438", "#614029", "#4f3320");
              const leafC = state.season === 2 ? "#e07a3d" : "#2d8a4e";
              this._drawBox(wx, 0.42, wz, 0.68, 0.48, 0.68, leafC, "#226e3d", "#1a5730");
              this._drawBox(wx, 0.85, wz, 0.46, 0.34, 0.46, leafC, "#297d46", "#1e6135");
            } else if (t.prop === "rock") {
              this._drawBox(wx, 0, wz, 0.56, 0.36, 0.52, "#b8c3ce", "#8694a3", "#6b7885");
            }
          }
        });
      }
      if (t.crop) {
        const c = window.GAME_DATA.CROPS[t.crop.id];
        const ratio = Math.min(1, t.crop.stage / c.days);
        drawList.push({
          depth: this.project(wx, 0.2, wz).depth,
          draw: () => {
            this._drawBox(wx, 0, wz, 0.28 + ratio * 0.22, 0.16 + ratio * 0.35, 0.28 + ratio * 0.22, ratio >= 1 ? c.color : "#4fb565", "#358a48", "#286e37");
          }
        });
      }
    }

    // Ruins / Restored buildings
    for (const r of ruins) {
      const wx = r.x - half, wz = r.z - half;
      const done = !!state.restored[r.id];
      drawList.push({
        depth: this.project(wx, 0.4, wz).depth,
        draw: () => {
          if (!done) {
            // Ruined rubble look with pulsing marker
            this._drawBox(wx - 0.15, 0, wz + 0.1, 0.52, 0.28, 0.46, "#8c9299", "#696e75", "#51565c");
            this._drawBox(wx + 0.18, 0, wz - 0.15, 0.36, 0.48, 0.36, "#9ea4ab", "#70757c", "#595d63");
            const p = this.project(wx, 0.95 + Math.sin(this.time * 4) * 0.08, wz);
            ctx.fillStyle = "rgba(255, 216, 107, 0.92)";
            ctx.font = "bold 11px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("🔨 復興可能", p.x, p.y);
          } else {
            if (r.id === "ruin_fountain") {
              this._drawBox(wx, 0, wz, 0.82, 0.22, 0.82, "#dce6f0", "#b2bec9", "#8c98a3");
              this._drawBox(wx, 0.22, wz, 0.32, 0.65, 0.32, "#6ee7ff", "#3ea8e8", "#2980b9");
            } else if (r.id === "ruin_bakery") {
              this._drawBox(wx, 0, wz, 0.82, 0.65, 0.82, "#f7e3c4", "#e3cca6", "#ccb38b");
              this._drawBox(wx, 0.65, wz, 0.9, 0.28, 0.9, "#d9822b", "#b8681f", "#965317");
            } else if (r.id === "ruin_smithy") {
              this._drawBox(wx, 0, wz, 0.84, 0.62, 0.84, "#6d7682", "#555d69", "#434954");
              this._drawBox(wx, 0.62, wz, 0.34, 0.48, 0.34, "#ff8b3d", "#3d434d", "#2c3138");
            } else if (r.id === "ruin_house") {
              this._drawBox(wx, 0, wz, 0.78, 0.56, 0.78, "#e8d5b7", "#d4bf9d", "#bda682");
              this._drawBox(wx, 0.56, wz, 0.86, 0.3, 0.86, "#c95b48", "#a84434", "#8c3527");
            } else if (r.id === "ruin_beacon") {
              this._drawBox(wx, 0, wz, 0.72, 1.65, 0.72, "#fff4d1", "#e6d29c", "#c9b379");
              this._drawBox(wx, 1.65, wz, 0.54, 0.54, 0.54, "#ffd86b", "#ffb732", "#e89417");
              const bp = this.project(wx, 2.0, wz);
              const br = ctx.createRadialGradient(bp.x, bp.y, 4, bp.x, bp.y, 85);
              br.addColorStop(0, "rgba(255,245,180,0.9)"); br.addColorStop(1, "rgba(255,220,100,0)");
              ctx.fillStyle = br; ctx.beginPath(); ctx.arc(bp.x, bp.y, 85, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      });
    }

    // Monsters
    for (const m of monsters) {
      drawList.push({
        depth: this.project(m.x, 0.3, m.z).depth,
        draw: () => {
          const hop = Math.abs(Math.sin(this.time * 5 + m.seed)) * 0.16;
          const sz = m.type === "golem" ? 0.58 : 0.42;
          const hitFlash = m.hurtTimer > 0;
          const bodyC = hitFlash ? "#ffffff" : m.color;
          this._drawBox(m.x, hop, m.z, sz, sz * (m.type === "golem" ? 1.25 : 0.9), sz, bodyC, bodyC, "#2e3c4d");
          // HP bar above monster
          const p = this.project(m.x, sz + 0.55 + hop, m.z);
          ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(p.x - 16, p.y - 4, 32, 5);
          ctx.fillStyle = "#ff5c7c"; ctx.fillRect(p.x - 15, p.y - 3, 30 * Math.max(0, m.hp / m.maxHp), 3);
        }
      });
    }

    // Player Character (3D Hero with tunic, head, cape & sword slash!)
    drawList.push({
      depth: this.project(player.x, 0.3, player.z).depth,
      draw: () => {
        const bob = player.moving ? Math.abs(Math.sin(this.time * 14)) * 0.12 : Math.sin(this.time * 3) * 0.03;
        // Shadow
        const sp = this.project(player.x, 0.02, player.z);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 12 * this.zoom, 6 * this.zoom, 0, 0, Math.PI * 2); ctx.fill();
        // Body (Blue adventurer tunic)
        this._drawBox(player.x, 0.05 + bob, player.z, 0.34, 0.46, 0.28, "#45aaf2", "#2d98da", "#227093");
        // Head
        this._drawBox(player.x, 0.52 + bob, player.z, 0.32, 0.30, 0.32, "#ffd9b3", "#f0c095", "#d9a67c");
        // Hair / Hat (Gold trimmed)
        this._drawBox(player.x, 0.78 + bob, player.z, 0.36, 0.16, 0.36, "#4b3832", "#3c2f2f", "#2b211f");
        // Sword slash arc when attacking
        if (player.attackTimer > 0) {
          const sx = player.x + Math.cos(player.facing) * 0.85;
          const sz = player.z + Math.sin(player.facing) * 0.85;
          const p = this.project(sx, 0.45, sz);
          ctx.strokeStyle = "#fff59d";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 26 * this.zoom, player.facing - 1.1, player.facing + 1.1);
          ctx.stroke();
        }
      }
    });

    drawList.sort((a, b) => b.depth - a.depth);
    for (const d of drawList) d.draw();

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.z += pt.vz; pt.life -= 0.03;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      const p = this.project(pt.x, pt.y, pt.z);
      ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }

    // Floating damage/loot texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += 0.025; ft.life -= 0.022;
      if (ft.life <= 0) { this.floatingTexts.splice(i, 1); continue; }
      const p = this.project(ft.x, ft.y, ft.z);
      ctx.globalAlpha = ft.life;
      ctx.fillStyle = ft.color;
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(ft.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }
}
window.Island3DEngine = Island3DEngine;
