// Custom 3D Third-Person Perspective Engine (Genshin-style behind-the-back camera!)
class OpenWorld3DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    // Third-person camera angles (looking horizontally into the world!)
    this.camYaw = 0;      // 0 = looking toward -Z (north)
    this.camPitch = 0.24; // Low angle over the shoulder
    this.camDist = 5.6;   // Distance behind player
    this.camHeight = 2.6; // Camera height above ground
    this.fov = 520;       // Strong perspective projection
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
      this.camPitch = Math.max(0.06, Math.min(0.65, this.camPitch + (e.clientY - lastY) * 0.004));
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

  // Transform world (x, y, z) into camera space and project to 2D screen
  project(wx, wy, wz, camX, camY, camZ) {
    let dx = wx - camX;
    let dy = wy - camY;
    let dz = wz - camZ;

    // Rotate by -camYaw around Y
    const cy = Math.cos(-this.camYaw), sy = Math.sin(-this.camYaw);
    let rx = dx * cy - dz * sy;
    let rz = dx * sy + dz * cy;

    // Rotate by -camPitch around X
    const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
    let ry = dy * cp - rz * sp;
    let depth = -(dy * sp + rz * cp); // Positive forward into screen (-Z)

    if (depth < 0.35) return null; // Behind near plane
    const scale = this.fov / depth;
    return {
      x: this.width * 0.5 + rx * scale,
      y: this.height * 0.52 - ry * scale,
      depth,
      scale
    };
  }

  spawnParticles(wx, wz, color, count = 8, baseY = 0.8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({ x: wx + (Math.random() - 0.5) * 0.5, y: baseY + Math.random() * 0.4, z: wz + (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 0.08, vy: 0.04 + Math.random() * 0.06, vz: (Math.random() - 0.5) * 0.08, life: 1, color });
    }
  }

  spawnText(wx, wz, text, color = "#fff") {
    this.floatingTexts.push({ x: wx, y: 1.9, z: wz, text, color, life: 1 });
  }

  _drawBox3D(cx, baseY, cz, w, h, d, color, camX, camY, camZ, outline = null) {
    const hw = w / 2, hd = d / 2;
    const pts = [
      this.project(cx - hw, baseY, cz - hd, camX, camY, camZ),
      this.project(cx + hw, baseY, cz - hd, camX, camY, camZ),
      this.project(cx + hw, baseY, cz + hd, camX, camY, camZ),
      this.project(cx - hw, baseY, cz + hd, camX, camY, camZ),
      this.project(cx - hw, baseY + h, cz - hd, camX, camY, camZ),
      this.project(cx + hw, baseY + h, cz - hd, camX, camY, camZ),
      this.project(cx + hw, baseY + h, cz + hd, camX, camY, camZ),
      this.project(cx - hw, baseY + h, cz + hd, camX, camY, camZ)
    ];
    if (pts.some(p => !p)) return;
    const faces = [
      [0,1,5,4], [1,2,6,5], [2,3,7,6], [3,0,4,7], [4,5,6,7]
    ];
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(pts[f[0]].x, pts[f[0]].y);
      ctx.lineTo(pts[f[1]].x, pts[f[1]].y);
      ctx.lineTo(pts[f[2]].x, pts[f[2]].y);
      ctx.lineTo(pts[f[3]].x, pts[f[3]].y);
      ctx.closePath();
      ctx.fill();
      if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 1; ctx.stroke(); }
    }
  }

  _drawHumanoid(x, z, tunic, hair, skin, walking, camX, camY, camZ, attackTimer = 0) {
    const t = this.time * 12;
    const swing = walking ? Math.sin(t) * 0.16 : 0;
    const bob = walking ? Math.abs(Math.sin(t)) * 0.08 : 0;

    // Legs
    this._drawBox3D(x - 0.12, 0 + Math.max(0, swing), z, 0.16, 0.55, 0.16, "#2d3a4b", camX, camY, camZ);
    this._drawBox3D(x + 0.12, 0 + Math.max(0, -swing), z, 0.16, 0.55, 0.16, "#2d3a4b", camX, camY, camZ);
    // Torso
    this._drawBox3D(x, 0.55 + bob, z, 0.44, 0.62, 0.28, tunic, camX, camY, camZ, "rgba(0,0,0,0.18)");
    // Arms
    this._drawBox3D(x - 0.30, 0.60 + bob - swing * 0.5, z, 0.14, 0.50, 0.14, tunic, camX, camY, camZ);
    this._drawBox3D(x + 0.30, 0.60 + bob + swing * 0.5, z, 0.14, 0.50, 0.14, tunic, camX, camY, camZ);
    // Head
    this._drawBox3D(x, 1.18 + bob, z, 0.36, 0.36, 0.34, skin, camX, camY, camZ);
    // Hair
    this._drawBox3D(x, 1.44 + bob, z, 0.40, 0.18, 0.38, hair, camX, camY, camZ);

    if (attackTimer > 0) {
      const p = this.project(x, 1.0, z - 0.9, camX, camY, camZ);
      if (p) {
        this.ctx.strokeStyle = "#fff59d";
        this.ctx.lineWidth = 7;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, Math.min(90, p.scale * 0.7), -1.1, 1.1);
        this.ctx.stroke();
      }
    }
  }

  _drawMonster(m, camX, camY, camZ) {
    const hop = Math.abs(Math.sin(this.time * 5 + m.seed)) * 0.22;
    const c = m.hurtTimer > 0 ? "#ffffff" : m.color;
    if (m.type === "slime") {
      this._drawBox3D(m.x, hop, m.z, 0.75, 0.45, 0.75, c, camX, camY, camZ, "rgba(0,0,0,0.15)");
      this._drawBox3D(m.x, hop + 0.42, m.z, 0.46, 0.22, 0.46, "#b8faff", camX, camY, camZ);
    } else if (m.type === "golem") {
      this._drawBox3D(m.x - 0.22, 0, m.z, 0.26, 0.55, 0.26, "#5c6b7a", camX, camY, camZ);
      this._drawBox3D(m.x + 0.22, 0, m.z, 0.26, 0.55, 0.26, "#5c6b7a", camX, camY, camZ);
      this._drawBox3D(m.x, 0.55, m.z, 0.85, 0.80, 0.60, c, camX, camY, camZ, "rgba(0,0,0,0.22)");
      this._drawBox3D(m.x - 0.54, 0.45, m.z, 0.26, 0.72, 0.26, "#7b8a99", camX, camY, camZ);
      this._drawBox3D(m.x + 0.54, 0.45, m.z, 0.26, 0.72, 0.26, "#7b8a99", camX, camY, camZ);
      this._drawBox3D(m.x, 1.35, m.z, 0.42, 0.36, 0.40, "#ffd166", camX, camY, camZ);
    } else {
      const fy = 0.7 + Math.sin(this.time * 6 + m.seed) * 0.25;
      this._drawBox3D(m.x, fy, m.z, 0.50, 0.50, 0.50, c, camX, camY, camZ, "#fff3b0");
    }
    const p = this.project(m.x, m.type === "golem" ? 2.0 : 1.45, m.z, camX, camY, camZ);
    if (p) {
      this.ctx.fillStyle = "rgba(0,0,0,0.65)"; this.ctx.fillRect(p.x - 20, p.y - 5, 40, 6);
      this.ctx.fillStyle = "#ff5c7c"; this.ctx.fillRect(p.x - 19, p.y - 4, 38 * Math.max(0, m.hp / m.maxHp), 4);
    }
  }

  render(state, sceneDef, props, player, monsters, ruins, questNpcId) {
    this.time += 0.016;
    const ctx = this.ctx;

    // Camera sits BEHIND the player looking forward along camYaw (Genshin style!)
    const camX = player.x - Math.sin(this.camYaw) * this.camDist;
    const camZ = player.z + Math.cos(this.camYaw) * this.camDist;
    const camY = this.camHeight + Math.sin(this.camPitch) * this.camDist * 0.55;

    // Horizon Y position
    const horizonY = this.height * (0.52 - Math.tan(this.camPitch) * 0.45);

    // Sky gradient
    const sg = ctx.createLinearGradient(0, 0, 0, Math.max(100, horizonY + 40));
    sg.addColorStop(0, sceneDef.skyTop);
    sg.addColorStop(0.55, sceneDef.skyMid);
    sg.addColorStop(1, sceneDef.skyBot);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Distant Ground Plane (horizon to bottom of screen)
    const gg = ctx.createLinearGradient(0, horizonY, 0, this.height);
    gg.addColorStop(0, sceneDef.skyBot);
    gg.addColorStop(0.08, sceneDef.groundAlt);
    gg.addColorStop(1, sceneDef.ground);
    ctx.fillStyle = gg;
    ctx.fillRect(0, horizonY, this.width, this.height - horizonY);

    // Perspective Grid Lines on Ground for strong speed/depth sensation!
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    const half = sceneDef.size / 2;
    for (let i = -half; i <= half; i += 3) {
      const p1 = this.project(i, 0, -half, camX, camY, camZ);
      const p2 = this.project(i, 0, half, camX, camY, camZ);
      if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
      const q1 = this.project(-half, 0, i, camX, camY, camZ);
      const q2 = this.project(half, 0, i, camX, camY, camZ);
      if (q1 && q2) { ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); }
    }

    // Collect 3D objects & depth-sort back-to-front
    const drawList = [];
    const pushObj = (x, z, fn) => {
      const p = this.project(x, 0.5, z, camX, camY, camZ);
      if (p && p.depth < 34) drawList.push({ depth: p.depth, draw: fn });
    };

    // Props (Trees & Rocks)
    for (const pr of props) {
      pushObj(pr.x, pr.z, () => {
        if (pr.type === "tree") {
          this._drawBox3D(pr.x, 0, pr.z, 0.42, 1.4, 0.42, "#6e472b", camX, camY, camZ);
          this._drawBox3D(pr.x, 1.3, pr.z, 1.7, 1.3, 1.7, "#2d8a4e", camX, camY, camZ);
          this._drawBox3D(pr.x, 2.4, pr.z, 1.1, 0.9, 1.1, "#3ba861", camX, camY, camZ);
        } else {
          this._drawBox3D(pr.x, 0, pr.z, 1.2, 0.85, 1.1, "#8c99a6", camX, camY, camZ);
        }
      });
    }

    // Portals (Glowing Archways to other areas!)
    for (const po of sceneDef.portals) {
      pushObj(po.x, po.z, () => {
        this._drawBox3D(po.x, 0, po.z, 1.5, 2.3, 0.35, "rgba(100,235,255,0.72)", camX, camY, camZ, "#ffffff");
        const lp = this.project(po.x, 2.85 + Math.sin(this.time * 4) * 0.12, po.z, camX, camY, camZ);
        if (lp) {
          ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(po.label, lp.x, lp.y);
        }
      });
    }

    // Ruins
    for (const r of ruins) {
      if (r.scene !== sceneDef.id) continue;
      const done = !!state.restored[r.id];
      pushObj(r.x, r.z, () => {
        if (!done) {
          this._drawBox3D(r.x, 0, r.z, 1.6, 0.85, 1.4, "#7a828c", camX, camY, camZ);
          const lp = this.project(r.x, 1.5 + Math.sin(this.time * 4) * 0.1, r.z, camX, camY, camZ);
          if (lp) { ctx.fillStyle = "#ffd86b"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(`🔨 ${r.name}`, lp.x, lp.y); }
        } else {
          if (r.id === "ruin_fountain") {
            this._drawBox3D(r.x, 0, r.z, 1.8, 0.5, 1.8, "#dce6f0", camX, camY, camZ);
            this._drawBox3D(r.x, 0.5, r.z, 0.6, 1.4, 0.6, "#5ce1ff", camX, camY, camZ);
          } else if (r.id === "ruin_beacon") {
            this._drawBox3D(r.x, 0, r.z, 1.6, 4.2, 1.6, "#f5e6bd", camX, camY, camZ);
            this._drawBox3D(r.x, 4.2, r.z, 1.1, 1.1, 1.1, "#ffd86b", camX, camY, camZ);
          } else {
            this._drawBox3D(r.x, 0, r.z, 1.9, 1.6, 1.7, "#e8d2b0", camX, camY, camZ);
            this._drawBox3D(r.x, 1.6, r.z, 2.1, 0.6, 1.9, "#c96240", camX, camY, camZ);
          }
        }
      });
    }

    // NPCs
    for (const npc of sceneDef.npcs) {
      pushObj(npc.x, npc.z, () => {
        this._drawHumanoid(npc.x, npc.z, npc.tunic, npc.hair, npc.skin, false, camX, camY, camZ, 0);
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

    // Monsters
    for (const m of monsters) {
      pushObj(m.x, m.z, () => this._drawMonster(m, camX, camY, camZ));
    }

    // Player (always rendered in the foreground right in front of the camera!)
    pushObj(player.x, player.z, () => {
      this._drawHumanoid(player.x, player.z, "#45aaf2", "#4b3832", "#ffd9b3", player.moving, camX, camY, camZ, player.attackTimer);
    });

    drawList.sort((a, b) => b.depth - a.depth);
    for (const d of drawList) d.draw();

    // Particles & Floating Texts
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
