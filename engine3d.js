// Custom 3D Projection Engine (Zero external dependencies - works 100% offline in PWA)
class Island3DEngine {
  constructor(canvas, onTileClick) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onTileClick = onTileClick;

    this.yaw = Math.PI * 0.25;
    this.pitch = 0.62;
    this.zoom = 1.05;
    this.time = 0;

    this.gridSize = 8;
    this.tiles = [];
    this.selectedTile = null;
    this.particles = [];
    this.clouds = [];
    for (let i = 0; i < 14; i++) {
      this.clouds.push({
        x: (Math.random() - 0.5) * 26,
        y: -2.2 - Math.random() * 2.5,
        z: (Math.random() - 0.5) * 26,
        s: 1.2 + Math.random() * 1.8,
        spd: 0.12 + Math.random() * 0.18
      });
    }

    this._projectedTops = [];
    this._setupInput();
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

  _setupInput() {
    let dragging = false;
    let moved = false;
    let startX = 0, startY = 0;
    let lastX = 0, lastY = 0;
    let pinchDist = 0;
    const pointers = new Map();

    const getDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    this.canvas.addEventListener("pointerdown", (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragging = true;
        moved = false;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        pinchDist = getDist(pts[0], pts[1]);
        dragging = false;
      }
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const d = getDist(pts[0], pts[1]);
        if (pinchDist > 0) {
          this.zoom = Math.max(0.65, Math.min(1.85, this.zoom * (d / pinchDist)));
        }
        pinchDist = d;
        moved = true;
        return;
      }
      if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 7) moved = true;
        this.yaw -= dx * 0.008;
        this.pitch = Math.max(0.32, Math.min(1.12, this.pitch + dy * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    });

    const end = (e) => {
      pointers.delete(e.pointerId);
      if (!moved && dragging) {
        const hit = this.pickTile(e.clientX, e.clientY);
        if (hit && this.onTileClick) this.onTileClick(hit);
      }
      if (pointers.size === 0) dragging = false;
    };
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", end);

    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.zoom = Math.max(0.65, Math.min(1.85, this.zoom - e.deltaY * 0.0009));
    }, { passive: false });
  }

  project(x, y, z) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);

    const rx = x * cy - z * sy;
    const rz = x * sy + z * cy;
    const ry = y * cp - rz * sp;
    const depth = -(y * sp + rz * cp);

    const baseScale = Math.min(this.width, this.height) * 0.088 * this.zoom;
    const fov = 18;
    const persp = fov / (fov + depth * 0.35 + 6);
    const sx = this.width * 0.5 + rx * baseScale * persp;
    const syPos = this.height * 0.54 - ry * baseScale * persp;
    return { x: sx, y: syPos, depth, scale: baseScale * persp };
  }

  spawnParticles(gx, gz, color, count = 8) {
    const half = (this.gridSize - 1) / 2;
    const wx = gx - half;
    const wz = gz - half;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: wx + (Math.random() - 0.5) * 0.5,
        y: 0.45 + Math.random() * 0.3,
        z: wz + (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 0.04,
        vy: 0.03 + Math.random() * 0.05,
        vz: (Math.random() - 0.5) * 0.04,
        life: 1,
        color
      });
    }
  }

  pickTile(mx, my) {
    // Check from front to back
    for (let i = this._projectedTops.length - 1; i >= 0; i--) {
      const item = this._projectedTops[i];
      if (this._pointInPoly(mx, my, item.poly)) return item.tile;
    }
    return null;
  }

  _pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / (yj - yi + 0.0001) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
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

    // Draw only the two front-facing side walls (smaller depth = closer to camera)
    faces.slice(0, 2).forEach(f => this._drawPoly(f.pts, f.c, null));
    this._drawPoly([p010, p110, p111, p011], topC, "rgba(255,255,255,0.10)");
  }

  render(seasonIdx = 0, dayRatio = 0.35, state = null) {
    this.time += 0.016;
    const ctx = this.ctx;

    // Sky gradient based on day time
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    if (dayRatio < 0.72) {
      g.addColorStop(0, "#1c4b7a");
      g.addColorStop(0.55, "#4d97c4");
      g.addColorStop(1, "#bfe3f7");
    } else {
      g.addColorStop(0, "#182442");
      g.addColorStop(0.55, "#5c4d7a");
      g.addColorStop(1, "#e09567");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);

    // Floating sun/moon orb
    const sunP = { x: this.width * 0.78, y: this.height * 0.16 };
    const rg = ctx.createRadialGradient(sunP.x, sunP.y, 4, sunP.x, sunP.y, 70);
    rg.addColorStop(0, "rgba(255, 244, 196, 0.95)");
    rg.addColorStop(0.35, "rgba(255, 214, 112, 0.35)");
    rg.addColorStop(1, "rgba(255, 214, 112, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(sunP.x, sunP.y, 70, 0, Math.PI * 2); ctx.fill();

    // Background drifting clouds
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    for (const c of this.clouds) {
      c.x += c.spd * 0.016;
      if (c.x > 14) c.x = -14;
      const p = this.project(c.x, c.y, c.z);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, c.s * p.scale * 0.75, c.s * p.scale * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating island rocky underbelly
    const bob = Math.sin(this.time * 1.1) * 0.08;
    const baseR = this.gridSize * 0.56;
    const tip = this.project(0, -3.4 + bob, 0);
    const c1 = this.project(-baseR, -0.35 + bob, -baseR);
    const c2 = this.project(baseR, -0.35 + bob, -baseR);
    const c3 = this.project(baseR, -0.35 + bob, baseR);
    const c4 = this.project(-baseR, -0.35 + bob, baseR);
    this._drawPoly([c1, c2, tip], "#4e3e33");
    this._drawPoly([c2, c3, tip], "#3c2f27");
    this._drawPoly([c3, c4, tip], "#59483b");
    this._drawPoly([c4, c1, tip], "#45372d");

    const half = (this.gridSize - 1) / 2;
    const seasonGrass = ["#68c97b", "#52b86a", "#d9a24c", "#dcebf7"][seasonIdx] || "#68c97b";

    // Sort tiles back to front
    const sorted = this.tiles.map(t => {
      const wx = t.x - half;
      const wz = t.z - half;
      const p = this.project(wx, bob, wz);
      return { tile: t, wx, wz, depth: p.depth };
    }).sort((a, b) => b.depth - a.depth);

    this._projectedTops = [];
    for (const item of sorted) {
      const t = item.tile;
      const wx = item.wx, wz = item.wz;
      const s = 0.96;
      const h = t.type === "water" ? -0.18 : (t.type === "hill" ? 0.35 : 0.0);

      // Base tile block
      let topC = seasonGrass;
      let sideL = "#735844", sideR = "#5a4435";
      if (t.type === "water") {
        topC = "#3ea8e8"; sideL = "#2876ab"; sideR = "#1d5b87";
      } else if (t.type === "soil") {
        topC = t.watered ? "#543b29" : "#876347";
      } else if (t.type === "stone") {
        topC = "#9aa7b5"; sideL = "#6e7b8a"; sideR = "#556170";
      }

      this._drawBox(wx, -0.35 + bob, wz, s, 0.35 + h, s, topC, sideL, sideR);

      // Save top polygon for picking
      const hs = s / 2;
      const topPoly = [
        this.project(wx - hs, h + bob, wz - hs),
        this.project(wx + hs, h + bob, wz - hs),
        this.project(wx + hs, h + bob, wz + hs),
        this.project(wx - hs, h + bob, wz + hs)
      ];
      this._projectedTops.push({ tile: t, poly: topPoly });

      // Highlight selected tile
      if (this.selectedTile && this.selectedTile.x === t.x && this.selectedTile.z === t.z) {
        this._drawPoly(topPoly, "rgba(255, 224, 115, 0.32)", "#ffe073");
      }

      // Draw objects on top
      const topY = h + bob;
      if (t.prop === "tree") {
        this._drawBox(wx, topY, wz, 0.18, 0.45, 0.18, "#7d5438", "#614029", "#4f3320");
        const leafC = seasonIdx === 2 ? "#e07a3d" : (seasonIdx === 3 ? "#e9f4fa" : "#2f9e59");
        this._drawBox(wx, topY + 0.42, wz, 0.62, 0.45, 0.62, leafC, "#258248", "#1d693a");
        this._drawBox(wx, topY + 0.82, wz, 0.42, 0.32, 0.42, leafC, "#2c9152", "#227541");
      } else if (t.prop === "rock") {
        this._drawBox(wx, topY, wz, 0.56, 0.38, 0.52, "#b8c3ce", "#8694a3", "#6b7885");
      } else if (t.prop === "crystal") {
        this._drawBox(wx, topY, wz, 0.3, 0.72 + Math.sin(this.time * 3) * 0.05, 0.3, "#96f2ff", "#38c6e8", "#209bc2");
      }

      if (t.crop) {
        const cropInfo = window.GAME_DATA.CROPS[t.crop.id];
        const ratio = Math.min(1, t.crop.stage / cropInfo.days);
        const ch = 0.16 + ratio * 0.38;
        const ready = ratio >= 1;
        this._drawBox(wx, topY, wz, 0.25 + ratio * 0.25, ch, 0.25 + ratio * 0.25, ready ? cropInfo.color : "#4fb565", "#358a48", "#286e37");
        if (ready) {
          const p = this.project(wx, topY + ch + 0.22 + Math.sin(this.time * 4 + t.x) * 0.05, wz);
          ctx.fillStyle = "#ffe66d";
          ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (t.building) {
        if (t.building === "house") {
          this._drawBox(wx, topY, wz, 0.74, 0.55, 0.74, "#e8d5b7", "#d4bf9d", "#bda682");
          this._drawBox(wx, topY + 0.55, wz, 0.84, 0.3, 0.84, "#c95b48", "#a84434", "#8c3527");
        } else if (t.building === "bakery") {
          this._drawBox(wx, topY, wz, 0.78, 0.65, 0.78, "#f7e3c4", "#e3cca6", "#ccb38b");
          this._drawBox(wx, topY + 0.65, wz, 0.86, 0.26, 0.86, "#d9822b", "#b8681f", "#965317");
        } else if (t.building === "smithy") {
          this._drawBox(wx, topY, wz, 0.8, 0.62, 0.8, "#6d7682", "#555d69", "#434954");
          this._drawBox(wx, topY + 0.62, wz, 0.32, 0.5, 0.32, "#ff8b3d", "#3d434d", "#2c3138");
        } else if (t.building === "greenhouse") {
          this._drawBox(wx, topY, wz, 0.8, 0.68, 0.8, "rgba(180,240,255,0.85)", "rgba(120,210,235,0.7)", "rgba(85,175,205,0.7)");
        } else if (t.building === "tower") {
          this._drawBox(wx, topY, wz, 0.62, 1.35, 0.62, "#eef5fc", "#b7cce0", "#95aec7");
          this._drawBox(wx, topY + 1.35, wz, 0.7, 0.35, 0.7, "#3a7ca5", "#2b6182", "#204963");
        } else if (t.building === "beacon") {
          this._drawBox(wx, topY, wz, 0.68, 1.65, 0.68, "#fff4d1", "#e6d29c", "#c9b379");
          this._drawBox(wx, topY + 1.65, wz, 0.52, 0.52, 0.52, "#ffd86b", "#ffb732", "#e89417");
          const bp = this.project(wx, topY + 2.0, wz);
          const br = ctx.createRadialGradient(bp.x, bp.y, 4, bp.x, bp.y, 68 + Math.sin(this.time * 3) * 10);
          br.addColorStop(0, "rgba(255,245,180,0.9)");
          br.addColorStop(1, "rgba(255,220,100,0)");
          ctx.fillStyle = br;
          ctx.beginPath(); ctx.arc(bp.x, bp.y, 75, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.z += pt.vz;
      pt.life -= 0.025;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      const p = this.project(pt.x, pt.y + bob, pt.z);
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
window.Island3DEngine = Island3DEngine;
