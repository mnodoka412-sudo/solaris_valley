// Anime Cel-Shaded 3D Third-Person Engine v7 (Perspective ground & character rotation!)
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
    this.ctx.fillStyle = "rgba(18, 28, 42, 0.28)";
    this.ctx.beginPath();
    this.ctx.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  _drawCelBox(cx, baseY, cz, w, h, d, color, camX, camY, camZ, outlineColor = "rgba(22,30,46,0.42)", yaw = 0) {
    const hw = w / 2, hd = d / 2;
    const localCorners = [
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]
    ];
    const pts = [];
    for (const [lx, lz] of localCorners) {
      const [rx, rz] = this._rotateXZ(lx, lz, yaw);
      pts.push(this.project(cx + rx, baseY, cz + rz, camX, camY, camZ));
    }
    for (const [lx, lz] of localCorners) {
      const [rx, rz] = this._rotateXZ(lx, lz, yaw);
      pts.push(this.project(cx + rx, baseY + h, cz + rz, camX, camY, camZ));
    }
    if (pts.some(p => !p)) return;
    const ctx = this.ctx;
    const isHex = color[0] === "#";
    const faces = [
      { idx: [0,1,5,4], shade: 0.90 },
      { idx: [1,2,6,5], shade: 1.04 },
      { idx: [2,3,7,6], shade: 0.78 },
      { idx: [3,0,4,7], shade: 0.86 },
      { idx: [4,5,6,7], shade: 1.16 }
    ];
    for (const f of faces) {
      ctx.fillStyle = isHex ? this._shadeHex(color, f.shade) : color;
      ctx.beginPath();
      ctx.moveTo(pts[f.idx[0]].x, pts[f.idx[0]].y);
      ctx.lineTo(pts[f.idx[1]].x, pts[f.idx[1]].y);
      ctx.lineTo(pts[f.idx[2]].x, pts[f.idx[2]].y);
      ctx.lineTo(pts[f.idx[3]].x, pts[f.idx[3]].y);
      ctx.closePath();
      ctx.fill();
      if (outlineColor) {
        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    }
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
    this._drawCelBox(x, 1.46 + bob, z, 0.42, 0.18, 0.40, hair, camX, camY, camZ, undefined, yaw);
    // Back hair / ponytail faces away from front (+Z in local space)
    const [bx, bz] = place(0, 0.17);
    this._drawCelBox(bx, 1.24 + bob, bz, 0.40, 0.24, 0.10, hair, camX, camY, camZ, undefined, yaw);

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
    // Clean, seamless base ground fill (no fixed screen-space tile seams!)
    const gGrad = ctx.createLinearGradient(0, horizonY, 0, this.height);
    gGrad.addColorStop(0, sceneDef.skyBot);
    gGrad.addColorStop(0.14, this._shadeHex(sceneDef.ground, 1.06));
    gGrad.addColorStop(0.55, sceneDef.ground);
    gGrad.addColorStop(1, this._shadeHex(sceneDef.groundAlt || sceneDef.ground, 0.88));
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Subtle 3D world-space ground lines that move with the camera & player
    const half = sceneDef.size / 2;
    const step = 4;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1;
    for (let v = -half; v <= half; v += step) {
      const p1 = this.project(v, 0.01, -half, camX, camY, camZ);
      const p2 = this.project(v, 0.01, half, camX, camY, camZ);
      if (p1 && p2) {
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      const h1 = this.project(-half, 0.01, v, camX, camY, camZ);
      const h2 = this.project(half, 0.01, v, camX, camY, camZ);
      if (h1 && h2) {
        ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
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
        this._drawShadow(pr.x, pr.z, pr.type === "tree" ? 0.9 : 0.65, camX, camY, camZ);
        if (pr.type === "tree") {
          this._drawCelBox(pr.x, 0, pr.z, 0.42, 1.4, 0.42, "#754c2e", camX, camY, camZ);
          this._drawCelBox(pr.x, 1.3, pr.z, 1.75, 1.3, 1.75, "#2f9454", camX, camY, camZ);
          this._drawCelBox(pr.x, 2.4, pr.z, 1.15, 0.92, 1.15, "#4bc472", camX, camY, camZ);
        } else {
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
