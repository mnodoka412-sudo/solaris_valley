// Anime Cel-Shaded 3D Third-Person Engine v8 (Backface culling, face depth-sorting & richer silhouettes!)
class OpenWorld3DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.camYaw = 0;
    this.camPitch = 0.22;
    this.camDist = 5.6;
    this.camHeight = 2.6;
    this.fov = 520;
    this.time = 0;

    this.particles = [];
    this.floatingTexts = [];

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
    this.fov = Math.min(this.width, this.height) * 0.92;
  }

  _setupCameraDrag() {
    let dragging = false, lastX = 0, lastY = 0;
    this.canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      this.camYaw += (e.clientX - lastX) * 0.008;
      this.camPitch = Math.max(0.06, Math.min(0.62, this.camPitch + (e.clientY - lastY) * 0.004));
      lastX = e.clientX; lastY = e.clientY;
    });
    const end = () => dragging = false;
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", end);
    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.camDist = Math.max(3.6, Math.min(9.5, this.camDist + e.deltaY * 0.004));
    }, { passive: false });
  }

  project(wx, wy, wz, camX, camY, camZ) {
    let dx = wx - camX, dy = wy - camY, dz = wz - camZ;
    const cy = Math.cos(-this.camYaw), sy = Math.sin(-this.camYaw);
    let rx = dx * cy - dz * sy;
    let rz = dx * sy + dz * cy;
    const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
    let ry = dy * cp - rz * sp;
    let depth = -(dy * sp + rz * cp);
    if (depth < 0.35) return null;
    const scale = this.fov / depth;
    return { x: this.width * 0.5 + rx * scale, y: this.height * 0.52 - ry * scale, depth, scale };
  }

  _shadeHex(hex, factor) {
    if (!hex || hex[0] !== "#") return hex;
    const num = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  spawnParticles(wx, wz, color, count = 8, baseY = 0.8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 0.5, y: baseY + Math.random() * 0.4, z: wz + (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 0.08, vy: 0.04 + Math.random() * 0.06, vz: (Math.random() - 0.5) * 0.08, life: 1, color });
    }
  }

  spawnText(wx, wz, text, color = "#fff") {
    this.floatingTexts.push({ x: wx, y: 1.9, z: wz, text, color, life: 1 });
  }

  _rotateXZ(dx, dz, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [dx * c - dz * s, dx * s + dz * c];
  }

  _drawShadow(cx, cz, rx, camX, camY, camZ) {
    const p = this.project(cx, 0.02, cz, camX, camY, camZ);
    if (!p) return;
    const w = Math.max(4, p.scale * rx);
    const h = Math.max(2, w * 0.36);
    const g = this.ctx.createRadialGradient(p.x, p.y, w * 0.1, p.x, p.y, w);
    g.addColorStop(0, "rgba(14, 24, 38, 0.38)");
    g.addColorStop(1, "rgba(14, 24, 38, 0)");
    this.ctx.fillStyle = g;
    this.ctx.beginPath();
    this.ctx.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  // Properly backface-culled & depth-sorted 3D box (eliminates see-through faces!)
  _drawCelBox(cx, baseY, cz, w, h, d, color, camX, camY, camZ, outlineColor = "rgba(20,28,44,0.34)", yaw = 0) {
    const hw = w / 2, hd = d / 2;
    const localCorners = [
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]
    ];
    const worldPts = [];
    const projPts = [];
    for (let layer = 0; layer < 2; layer++) {
      const y = layer === 0 ? baseY : baseY + h;
      for (const [lx, lz] of localCorners) {
        const [rx, rz] = this._rotateXZ(lx, lz, yaw);
        const wx = cx + rx, wz = cz + rz;
        worldPts.push([wx, y, wz]);
        projPts.push(this.project(wx, y, wz, camX, camY, camZ));
      }
    }
    if (projPts.some(p => !p)) return;

    // Directional sun vector (normalized)
    const sun = { x: 0.55, y: 0.72, z: 0.42 };
    const faces = [
      { idx: [0, 1, 5, 4], baseShade: 0.90 }, // -Z
      { idx: [1, 2, 6, 5], baseShade: 0.96 }, // +X
      { idx: [2, 3, 7, 6], baseShade: 0.88 }, // +Z
      { idx: [3, 0, 4, 7], baseShade: 0.82 }, // -X
      { idx: [4, 5, 6, 7], baseShade: 1.15 }, // +Y top
      { idx: [3, 2, 1, 0], baseShade: 0.65 }  // -Y bottom
    ];

    const visibleFaces = [];
    for (const f of faces) {
      const a = worldPts[f.idx[0]], b = worldPts[f.idx[1]], c = worldPts[f.idx[2]];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      // Ensure outward normal relative to box center
      const midX = (a[0] + c[0]) * 0.5 - cx;
      const midY = (a[1] + c[1]) * 0.5 - (baseY + h * 0.5);
      const midZ = (a[2] + c[2]) * 0.5 - cz;
      if (nx * midX + ny * midY + nz * midZ < 0) { nx = -nx; ny = -ny; nz = -nz; }

      // Backface culling against camera ray
      const toCamX = camX - (a[0] + c[0]) * 0.5;
      const toCamY = camY - (a[1] + c[1]) * 0.5;
      const toCamZ = camZ - (a[2] + c[2]) * 0.5;
      if (nx * toCamX + ny * toCamY + nz * toCamZ <= 0.02) continue;

      const ndotl = Math.max(0, nx * sun.x + ny * sun.y + nz * sun.z);
      // Cel-shaded 2-step toon lighting
      const toon = ndotl > 0.58 ? 1.12 : (ndotl > 0.22 ? 0.96 : 0.78);
      const avgDepth = (projPts[f.idx[0]].depth + projPts[f.idx[1]].depth + projPts[f.idx[2]].depth + projPts[f.idx[3]].depth) * 0.25;
      visibleFaces.push({ idx: f.idx, shade: f.baseShade * toon, depth: avgDepth });
    }

    // Back-to-front face ordering
    visibleFaces.sort((a, b) => b.depth - a.depth);
    const ctx = this.ctx;
    const isHex = color[0] === "#";
    for (const f of visibleFaces) {
      ctx.fillStyle = isHex ? this._shadeHex(color, f.shade) : color;
      ctx.beginPath();
      ctx.moveTo(projPts[f.idx[0]].x, projPts[f.idx[0]].y);
      ctx.lineTo(projPts[f.idx[1]].x, projPts[f.idx[1]].y);
      ctx.lineTo(projPts[f.idx[2]].x, projPts[f.idx[2]].y);
      ctx.lineTo(projPts[f.idx[3]].x, projPts[f.idx[3]].y);
      ctx.closePath();
      ctx.fill();
      if (outlineColor) {
        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }
    }
  }

  _drawTree(x, z, camX, camY, camZ) {
    this._drawShadow(x, z, 1.05, camX, camY, camZ);
    // Trunk
    this._drawCelBox(x, 0, z, 0.44, 1.35, 0.44, "#6e472b", camX, camY, camZ);
    // Layered anime foliage clusters (no hollow gap!)
    this._drawCelBox(x, 1.15, z, 1.85, 1.05, 1.85, "#27854b", camX, camY, camZ);
    this._drawCelBox(x - 0.35, 1.65, z + 0.25, 1.15, 0.85, 1.15, "#339e5a", camX, camY, camZ);
    this._drawCelBox(x + 0.32, 1.72, z - 0.22, 1.12, 0.82, 1.12, "#39ab63", camX, camY, camZ);
    this._drawCelBox(x, 2.15, z, 1.35, 0.92, 1.35, "#4ac273", camX, camY, camZ);
  }

  _drawHumanoid(x, z, tunic, hair, skin, walking, camX, camY, camZ, attackTimer = 0, yaw = 0) {
    this._drawShadow(x, z, 0.45, camX, camY, camZ);
    const t = this.time * 12;
    const swing = walking ? Math.sin(t) * 0.16 : 0;
    const bob = walking ? Math.abs(Math.sin(t)) * 0.08 : 0;

    const place = (lx, lz) => {
      const [rx, rz] = this._rotateXZ(lx, lz, yaw);
      return [x + rx, z + rz];
    };

    const [lx1, lz1] = place(-0.12, 0);
    const [lx2, lz2] = place(0.12, 0);
    this._drawCelBox(lx1, 0 + Math.max(0, swing), lz1, 0.16, 0.56, 0.16, "#2c3a4f", camX, camY, camZ, undefined, yaw);
    this._drawCelBox(lx2, 0 + Math.max(0, -swing), lz2, 0.16, 0.56, 0.16, "#2c3a4f", camX, camY, camZ, undefined, yaw);

    this._drawCelBox(x, 0.56 + bob, z, 0.46, 0.62, 0.30, tunic, camX, camY, camZ, undefined, yaw);
    this._drawCelBox(x, 0.68 + bob, z, 0.48, 0.09, 0.32, "#ffd86b", camX, camY, camZ, undefined, yaw);

    const [ax1, az1] = place(-0.31, 0);
    const [ax2, az2] = place(0.31, 0);
    this._drawCelBox(ax1, 0.60 + bob - swing * 0.5, az1, 0.14, 0.50, 0.14, tunic, camX, camY, camZ, undefined, yaw);
    this._drawCelBox(ax2, 0.60 + bob + swing * 0.5, az2, 0.14, 0.50, 0.14, tunic, camX, camY, camZ, undefined, yaw);

    this._drawCelBox(x, 1.18 + bob, z, 0.38, 0.38, 0.36, skin, camX, camY, camZ, undefined, yaw);
    this._drawCelBox(x, 1.46 + bob, z, 0.43, 0.18, 0.41, hair, camX, camY, camZ, undefined, yaw);
    const [bx, bz] = place(0, 0.18);
    this._drawCelBox(bx, 1.24 + bob, bz, 0.40, 0.24, 0.11, hair, camX, camY, camZ, undefined, yaw);

    if (attackTimer > 0) {
      const [sx, sz] = place(0, -0.9);
      const p = this.project(sx, 1.0, sz, camX, camY, camZ);
      if (p) {
        const ctx = this.ctx;
        ctx.save();
        ctx.strokeStyle = "#fff8b8";
        ctx.shadowColor = "#ffd86b";
        ctx.shadowBlur = 18;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.min(96, p.scale * 0.72), -1.1, 1.1);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawMonster(m, camX, camY, camZ) {
    this._drawShadow(m.x, m.z, m.type === "golem" ? 0.7 : 0.45, camX, camY, camZ);
    const hop = Math.abs(Math.sin(this.time * 5 + m.seed)) * 0.22;
    const c = m.hurtTimer > 0 ? "#ffffff" : m.color;
    if (m.type === "slime") {
      this._drawCelBox(m.x, hop, m.z, 0.76, 0.46, 0.76, c, camX, camY, camZ);
      this._drawCelBox(m.x, hop + 0.42, m.z, 0.48, 0.24, 0.48, "#c9fbff", camX, camY, camZ);
    } else if (m.type === "golem") {
      this._drawCelBox(m.x - 0.22, 0, m.z, 0.26, 0.55, 0.26, "#5c6b7a", camX, camY, camZ);
      this._drawCelBox(m.x + 0.22, 0, m.z, 0.26, 0.55, 0.26, "#5c6b7a", camX, camY, camZ);
      this._drawCelBox(m.x, 0.55, m.z, 0.86, 0.82, 0.62, c, camX, camY, camZ);
      this._drawCelBox(m.x - 0.56, 0.45, m.z, 0.26, 0.74, 0.26, "#7b8a99", camX, camY, camZ);
      this._drawCelBox(m.x + 0.56, 0.45, m.z, 0.26, 0.74, 0.26, "#7b8a99", camX, camY, camZ);
      this._drawCelBox(m.x, 1.35, m.z, 0.44, 0.36, 0.42, "#ffd166", camX, camY, camZ);
    } else {
      const fy = 0.7 + Math.sin(this.time * 6 + m.seed) * 0.25;
      this._drawCelBox(m.x, fy, m.z, 0.50, 0.50, 0.50, c, camX, camY, camZ, "#fff3b0");
    }
    const p = this.project(m.x, m.type === "golem" ? 2.0 : 1.45, m.z, camX, camY, camZ);
    if (p) {
      this.ctx.fillStyle = "rgba(12,18,28,0.75)"; this.ctx.fillRect(p.x - 20, p.y - 5, 40, 6);
      this.ctx.fillStyle = "#ff5c7c"; this.ctx.fillRect(p.x - 19, p.y - 4, 38 * Math.max(0, m.hp / m.maxHp), 4);
    }
  }

  _drawSkyAndBackdrop(sceneDef, horizonY) {
    const ctx = this.ctx;
    const sg = ctx.createLinearGradient(0, 0, 0, Math.max(120, horizonY + 40));
    sg.addColorStop(0, sceneDef.skyTop);
    sg.addColorStop(0.55, sceneDef.skyMid);
    sg.addColorStop(1, sceneDef.skyBot);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, this.width, this.height);

    const sunX = this.width * 0.72 - Math.sin(this.camYaw) * this.width * 0.45;
    const sunY = Math.max(54, horizonY * 0.42);
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
    sunGrad.addColorStop(0, "rgba(255, 252, 224, 0.95)");
    sunGrad.addColorStop(0.25, "rgba(255, 232, 168, 0.48)");
    sunGrad.addColorStop(1, "rgba(255, 232, 168, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath(); ctx.arc(sunX, sunY, 120, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 260 + this.time * 8 - this.camYaw * 180) % (this.width + 260) + (this.width + 260)) % (this.width + 260) - 130;
      const cy = Math.max(40, horizonY * (0.28 + (i % 3) * 0.16));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 24, cy + 5, 28, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 4, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawRidge = (color, amp, baseH, freq, shift) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 12);
      for (let x = 0; x <= this.width + 20; x += 24) {
        const a = x * freq + this.camYaw * 1.4 + shift;
        const y = horizonY - baseH - Math.abs(Math.sin(a)) * amp - Math.sin(a * 2.1) * (amp * 0.28);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(this.width, horizonY + 12);
      ctx.closePath();
      ctx.fill();
    };
    drawRidge("rgba(88, 132, 178, 0.48)", 58, 22, 0.0045, 0.3);
    drawRidge("rgba(68, 118, 148, 0.52)", 34, 6, 0.0068, 1.9);
  }

  _drawPerspectiveGround(sceneDef, camX, camY, camZ, horizonY) {
    const ctx = this.ctx;
    const gGrad = ctx.createLinearGradient(0, horizonY, 0, this.height);
    gGrad.addColorStop(0, sceneDef.skyBot);
    gGrad.addColorStop(0.12, this._shadeHex(sceneDef.ground, 1.08));
    gGrad.addColorStop(0.55, sceneDef.ground);
    gGrad.addColorStop(1, this._shadeHex(sceneDef.groundAlt || sceneDef.ground, 0.86));
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Subtle organic ground patches in world space (no grid lines)
    const half = sceneDef.size / 2;
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    for (let gx = -half; gx <= half; gx += 6) {
      for (let gz = -half; gz <= half; gz += 6) {
        const p = this.project(gx, 0.01, gz, camX, camY, camZ);
        if (p && p.depth < 28) {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, Math.max(4, p.scale * 1.2), Math.max(2, p.scale * 0.45), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  render(state, sceneDef, props, player, monsters, ruins, questNpcId) {
    this.time += 0.016;
    const ctx = this.ctx;

    const camX = player.x - Math.sin(this.camYaw) * this.camDist;
    const camZ = player.z + Math.cos(this.camYaw) * this.camDist;
    const camY = this.camHeight + Math.sin(this.camPitch) * this.camDist * 0.55;
    const horizonY = this.height * (0.52 - Math.tan(this.camPitch) * 0.45);

    this._drawSkyAndBackdrop(sceneDef, horizonY);
    this._drawPerspectiveGround(sceneDef, camX, camY, camZ, horizonY);

    const drawList = [];
    const pushObj = (x, z, fn) => {
      const p = this.project(x, 0.5, z, camX, camY, camZ);
      if (p && p.depth < 34) drawList.push({ depth: p.depth, draw: fn });
    };

    for (const pr of props) {
      pushObj(pr.x, pr.z, () => {
        if (pr.type === "tree") {
          this._drawTree(pr.x, pr.z, camX, camY, camZ);
        } else {
          this._drawShadow(pr.x, pr.z, 0.7, camX, camY, camZ);
          this._drawCelBox(pr.x, 0, pr.z, 1.2, 0.85, 1.1, "#8fa0b0", camX, camY, camZ);
          this._drawCelBox(pr.x + 0.15, 0.82, pr.z, 0.72, 0.32, 0.68, "#b0c0cf", camX, camY, camZ);
        }
      });
    }

    for (const po of sceneDef.portals) {
      pushObj(po.x, po.z, () => {
        this._drawCelBox(po.x, 0, po.z, 1.5, 2.35, 0.36, "#5ce1ff", camX, camY, camZ, "#e8fbff");
        const lp = this.project(po.x, 2.85 + Math.sin(this.time * 4) * 0.12, po.z, camX, camY, camZ);
        if (lp) {
          ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(po.label, lp.x, lp.y);
        }
      });
    }

    for (const r of ruins) {
      if (r.scene !== sceneDef.id) continue;
      const done = !!state.restored[r.id];
      pushObj(r.x, r.z, () => {
        this._drawShadow(r.x, r.z, 1.0, camX, camY, camZ);
        if (!done) {
          this._drawCelBox(r.x, 0, r.z, 1.6, 0.85, 1.4, "#858f9c", camX, camY, camZ);
          const lp = this.project(r.x, 1.5 + Math.sin(this.time * 4) * 0.1, r.z, camX, camY, camZ);
          if (lp) { ctx.fillStyle = "#ffd86b"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(`🔨 ${r.name}`, lp.x, lp.y); }
        } else {
          if (r.id === "ruin_fountain") {
            this._drawCelBox(r.x, 0, r.z, 1.85, 0.52, 1.85, "#dce6f0", camX, camY, camZ);
            this._drawCelBox(r.x, 0.5, r.z, 0.62, 1.45, 0.62, "#5ce1ff", camX, camY, camZ);
          } else if (r.id === "ruin_beacon") {
            this._drawCelBox(r.x, 0, r.z, 1.65, 4.2, 1.65, "#f5e6bd", camX, camY, camZ);
            this._drawCelBox(r.x, 4.2, r.z, 1.15, 1.15, 1.15, "#ffd86b", camX, camY, camZ);
          } else {
            this._drawCelBox(r.x, 0, r.z, 1.9, 1.6, 1.7, "#e8d2b0", camX, camY, camZ);
            this._drawCelBox(r.x, 1.6, r.z, 2.15, 0.62, 1.95, "#c96240", camX, camY, camZ);
          }
        }
      });
    }

    for (const npc of sceneDef.npcs) {
      pushObj(npc.x, npc.z, () => {
        this._drawHumanoid(npc.x, npc.z, npc.tunic, npc.hair, npc.skin, false, camX, camY, camZ, 0, Math.PI);
        const lp = this.project(npc.x, 2.15, npc.z, camX, camY, camZ);
        if (lp) {
          ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(npc.name, lp.x, lp.y);
          if (questNpcId === npc.id) {
            ctx.fillStyle = "#ffd86b"; ctx.font = "bold 20px sans-serif";
            ctx.fillText("！", lp.x, lp.y - 18);
          }
        }
      });
    }

    for (const m of monsters) {
      pushObj(m.x, m.z, () => this._drawMonster(m, camX, camY, camZ));
    }

    pushObj(player.x, player.z, () => {
      this._drawHumanoid(player.x, player.z, "#45aaf2", "#4b3832", "#ffd9b3", player.moving, camX, camY, camZ, player.attackTimer, player.yaw);
    });

    drawList.sort((a, b) => b.depth - a.depth);
    for (const d of drawList) d.draw();

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.z += pt.vz; pt.life -= 0.03;
      if (pt.life <= 0) { this.particles.splice(i, 1); continue; }
      const p = this.project(pt.x, pt.y, pt.z, camX, camY, camZ);
      if (p) { ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.scale * 0.06), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += 0.03; ft.life -= 0.022;
      if (ft.life <= 0) { this.floatingTexts.splice(i, 1); continue; }
      const p = this.project(ft.x, ft.y, ft.z, camX, camY, camZ);
      if (p) { ctx.globalAlpha = ft.life; ctx.fillStyle = ft.color; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(ft.text, p.x, p.y); ctx.globalAlpha = 1; }
    }
  }
}
window.OpenWorld3DEngine = OpenWorld3DEngine;
