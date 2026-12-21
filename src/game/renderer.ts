import { CHARACTERS_DATA } from '../data/characters';
import {
  AreaEffect,
  DamagePopup,
  Entity,
  EscapePortal,
  GameZone,
  GraphicsQuality,
  MapHazard,
  MapId,
  MapPlatform,
  MapSpring,
  Particle,
  Projectile,
  ZombieEntity,
} from '../types/game';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  public setContext(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  // Draw the entire world with camera offset, map theme, quality mode, and screen shake
  public renderWorld(
    cameraX: number,
    cameraY: number,
    viewportWidth: number,
    viewportHeight: number,
    platforms: MapPlatform[],
    springs: MapSpring[],
    hazards: MapHazard[],
    zones: GameZone[],
    portal: EscapePortal | null,
    survivors: Entity[],
    zombie: ZombieEntity,
    projectiles: Projectile[],
    areaEffects: AreaEffect[],
    particles: Particle[],
    popups: DamagePopup[],
    gameTime: number,
    mapId: MapId = 'green_hill',
    quality: GraphicsQuality = 'high',
    screenShake: number = 0
  ) {
    const ctx = this.ctx;
    const isLow = quality === 'low';
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    const shakeX = !isLow && screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const shakeY = !isLow && screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;

    // Save camera context
    ctx.save();
    ctx.translate(-cameraX + shakeX, -cameraY + shakeY);

    // 1. Sky & Background Parallax (themed per map)
    this.drawSkyAndParallax(cameraX, cameraY, viewportWidth, viewportHeight, gameTime, mapId, isLow);

    // 2. Zone Background Watermark & Ambience
    if (!isLow) {
      this.drawZoneBanners(zones);
    }

    // 3. Platforms & Ground (themed per map)
    this.drawPlatforms(platforms, mapId, isLow);

    // 4. Scenery (Palm Trees / Tech Towers / Ruined Buildings / Passable Empty Toilets)
    if (mapId === 'base_skidibi') {
      this.drawBaseSkidibiEmptyToilets(cameraX, viewportWidth, isLow);
    } else if (!isLow) {
      this.drawScenery(cameraX, viewportWidth, mapId, gameTime);
    }

    // 5. Ambient floating particles (pollen, neon sparks, rising embers)
    if (!isLow) {
      this.drawAmbientParticles(cameraX, cameraY, viewportWidth, viewportHeight, gameTime, mapId);
    }

    // 6. Springs / Trampolines
    this.drawSprings(springs);

    // 7. Hazards (Pinchos)
    this.drawHazards(hazards, gameTime);

    // 8. Escape Portal
    if (portal && portal.active) {
      this.drawPortal(portal, gameTime);
    }

    // 9. Area Effects
    this.drawAreaEffects(areaEffects, gameTime);

    // 10. Projectiles
    this.drawProjectiles(projectiles);

    // 11. Survivors
    survivors.forEach((survivor) => {
      if (!survivor.isDead && !survivor.hasEscaped) {
        this.drawSurvivor(survivor, gameTime, isLow);
      }
    });

    // 12. Active Enemy (Dark Speaker Zombie or Hunter Astro Toilet)
    if (!zombie.isDead) {
      this.drawZombie(zombie, gameTime);
    }

    // 13. Particles
    if (!isLow || particles.length < 40) {
      this.drawParticles(particles);
    }

    // 14. Floating Damage Popups
    this.drawPopups(popups);

    ctx.restore();

    // 15. Off-screen directional arrows (Escape Portal & Enemy / Nearest Survivor)
    this.drawOffscreenIndicators(cameraX, cameraY, viewportWidth, viewportHeight, portal, survivors, zombie);
  }

  // Sky & Parallax layers themed per map (simplified flat color in Low graphics mode)
  private drawSkyAndParallax(
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    time: number,
    mapId: MapId,
    isLow: boolean
  ) {
    const ctx = this.ctx;
    const worldW = 5600;

    if (isLow) {
      ctx.fillStyle =
        mapId === 'alliance_base'
          ? '#0f172a'
          : mapId === 'ruined_city'
          ? '#2c1517'
          : mapId === 'base_skidibi'
          ? '#1e293b'
          : '#7dd3fc';
      ctx.fillRect(camX, camY, vw, vh);
      if (mapId === 'base_skidibi') {
        this.drawBaseSkidibiBackdrop(camX, vw, time, true);
      }
      return;
    }

    // Gradient Sky per map theme
    const skyGrad = ctx.createLinearGradient(camX, 0, camX, 1200);
    if (mapId === 'alliance_base') {
      skyGrad.addColorStop(0, '#020617');
      skyGrad.addColorStop(0.55, '#0f172a');
      skyGrad.addColorStop(1, '#1e3a8a');
    } else if (mapId === 'ruined_city') {
      skyGrad.addColorStop(0, '#1e1b2e');
      skyGrad.addColorStop(0.45, '#7c2d12');
      skyGrad.addColorStop(0.8, '#c2410c');
      skyGrad.addColorStop(1, '#fb923c');
    } else if (mapId === 'base_skidibi') {
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.45, '#334155');
      skyGrad.addColorStop(0.85, '#475569');
      skyGrad.addColorStop(1, '#64748b');
    } else {
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(0.5, '#7dd3fc');
      skyGrad.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(camX, camY, vw, vh);

    if (mapId === 'base_skidibi') {
      this.drawBaseSkidibiBackdrop(camX, vw, time, false);
      return;
    }

    // Sun / Moon glow
    const sunX = camX + vw * 0.8;
    const sunY = camY + 130;
    const sunColor =
      mapId === 'alliance_base'
        ? 'rgba(56, 189, 248, 0.25)'
        : mapId === 'ruined_city'
        ? 'rgba(251, 146, 60, 0.45)'
        : 'rgba(254, 240, 138, 0.5)';
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 140);
    sunGrad.addColorStop(0, sunColor);
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
    ctx.fill();

    if (mapId === 'alliance_base') {
      // Tech Skyline Silhouettes
      ctx.fillStyle = '#0f2347';
      for (let i = 0; i < 22; i++) {
        const bx = i * 280 + camX * 0.2 - 100;
        const bh = 220 + ((i * 97) % 240);
        ctx.fillRect(bx, 1000 - bh, 150, bh + 200);
        // Neon windows
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        for (let wy = 1000 - bh + 26; wy < 960; wy += 36) {
          ctx.fillRect(bx + 18, wy, 26, 6);
          ctx.fillRect(bx + 76, wy, 40, 6);
        }
        ctx.fillStyle = '#0f2347';
      }
      return;
    }

    if (mapId === 'ruined_city') {
      // Crumbling dusk skyline
      ctx.fillStyle = '#2a1215';
      for (let i = 0; i < 24; i++) {
        const bx = i * 260 + camX * 0.2 - 120;
        const bh = 200 + ((i * 113) % 300);
        ctx.fillRect(bx, 1000 - bh, 130, bh + 200);
        ctx.fillStyle = '#3f1919';
        ctx.fillRect(bx + 20, 1000 - bh - 24, 55, 24);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.18)';
        ctx.fillRect(bx + 24, 1000 - bh + 40, 16, 10);
        ctx.fillRect(bx + 68, 1000 - bh + 90, 22, 10);
        ctx.fillStyle = '#2a1215';
      }
      return;
    }

    // Green Hill Distant Mountains
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    for (let x = -200; x < worldW + 400; x += 300) {
      const peakY = 500 + Math.sin(x * 0.003) * 120;
      ctx.lineTo(x + camX * 0.15, peakY);
      ctx.lineTo(x + 150 + camX * 0.15, 750);
    }
    ctx.lineTo(worldW + 400, 1200);
    ctx.lineTo(-200, 1200);
    ctx.closePath();
    ctx.fill();

    // Distant Hills
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(-100, 1200);
    for (let x = -100; x < worldW + 300; x += 180) {
      const hillY = 680 + Math.sin(x * 0.005 + 1) * 80;
      ctx.quadraticCurveTo(x + 90, hillY - 40, x + 180, hillY);
    }
    ctx.lineTo(worldW + 300, 1200);
    ctx.closePath();
    ctx.fill();

    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 15; i++) {
      const cx = i * 420 + ((time * 15) % 5400);
      const cy = 180 + (i % 4) * 60;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.arc(cx + 30, cy - 12, 45, 0, Math.PI * 2);
      ctx.arc(cx + 65, cy, 36, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Base Skidibi iconic background: massive mountain, 3 giant headless toilets, and huge center bunker door (background only)
  private drawBaseSkidibiBackdrop(camX: number, vw: number, time: number, isLow: boolean) {
    const ctx = this.ctx;
    // Gentle world-relative parallax so the mountain, 3 giant toilets, and center door stay prominently framed
    const parallaxOffset = ((camX + vw * 0.5) / 5400 - 0.5) * -320;
    const centerX = camX + vw * 0.5 + parallaxOffset;
    const groundY = 1000;

    ctx.save();

    // 1. Giant dark mountain silhouette
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(centerX - 1150, groundY + 120);
    ctx.lineTo(centerX - 780, 560);
    ctx.lineTo(centerX - 460, 460);
    ctx.lineTo(centerX - 180, 260);
    ctx.lineTo(centerX + 40, 200);
    ctx.lineTo(centerX + 280, 300);
    ctx.lineTo(centerX + 560, 430);
    ctx.lineTo(centerX + 860, 590);
    ctx.lineTo(centerX + 1150, groundY + 120);
    ctx.closePath();
    ctx.fill();

    if (!isLow) {
      // Mountain highlight ridge & rocky shadow face
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(centerX + 40, 200);
      ctx.lineTo(centerX - 180, 260);
      ctx.lineTo(centerX - 120, 490);
      ctx.lineTo(centerX + 20, 540);
      ctx.closePath();
      ctx.fill();

      // Low mist/clouds behind mountain peak
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      for (let i = 0; i < 6; i++) {
        const cx = camX + ((i * 290 + time * 10) % (vw + 360)) - 180;
        const cy = 220 + (i % 3) * 85;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 120, 32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Three GIANT headless toilets in the background
    const giantToilets = [
      { x: centerX - 440, y: 985, scale: 1.0 },
      { x: centerX, y: 960, scale: 1.25 },
      { x: centerX + 440, y: 985, scale: 1.0 },
    ];
    giantToilets.forEach((gt) => {
      this.drawToiletShape(gt.x, gt.y, gt.scale * 2.15, true, isLow);
    });

    // 3. Massive armored base door right in the middle (background only)
    const doorW = 240;
    const doorH = 290;
    const doorX = centerX - doorW / 2;
    const doorY = groundY - doorH;

    // Outer concrete archway frame
    ctx.fillStyle = '#334155';
    ctx.fillRect(doorX - 28, doorY - 30, doorW + 56, doorH + 30);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(doorX - 28, doorY - 30, doorW + 56, doorH + 30);

    // Inner recessed metal double door
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(doorX, doorY, doorW, doorH);

    // Left & right armored panels
    ctx.fillStyle = '#475569';
    ctx.fillRect(doorX + 8, doorY + 10, doorW / 2 - 12, doorH - 18);
    ctx.fillRect(doorX + doorW / 2 + 4, doorY + 10, doorW / 2 - 12, doorH - 18);

    // Center seam
    ctx.fillStyle = '#020617';
    ctx.fillRect(centerX - 3, doorY, 6, doorH);

    // Hazard stripe band across top & warning beacon
    ctx.fillStyle = '#eab308';
    ctx.fillRect(doorX - 18, doorY - 20, doorW + 36, 10);
    if (!isLow) {
      ctx.fillStyle = '#0f172a';
      for (let sx = doorX - 14; sx < doorX + doorW + 10; sx += 22) {
        ctx.fillRect(sx, doorY - 20, 10, 10);
      }
      // Subtle pulsing red base beacon above the middle door
      const pulse = 0.55 + Math.sin(time * 4) * 0.35;
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.beginPath();
      ctx.arc(centerX, doorY - 40, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.28})`;
      ctx.beginPath();
      ctx.arc(centerX, doorY - 40, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Shared headless empty toilet silhouette (used for both giant background toilets & passable map toilets)
  private drawToiletShape(baseX: number, baseY: number, scale: number, isBackground: boolean, isLow: boolean) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(scale, scale);

    const bodyColor = isBackground ? '#cbd5e1' : '#e2e8f0';
    const shadeColor = isBackground ? '#94a3b8' : '#94a3b8';
    const holeColor = isBackground ? '#1e293b' : '#0f172a';
    const outlineColor = isBackground ? 'rgba(15, 23, 42, 0.55)' : 'rgba(15, 23, 42, 0.75)';

    if (isBackground) {
      ctx.globalAlpha = 0.72;
    } else {
      ctx.globalAlpha = 0.88;
    }

    // Back cistern tank (headless!)
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-34, -145, 36, 92);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-34, -145, 36, 92);

    // Tank lid
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-38, -153, 44, 10);
    ctx.strokeRect(-38, -153, 44, 10);

    // Flush handle
    ctx.fillStyle = shadeColor;
    ctx.fillRect(-26, -132, 12, 4);

    // Pedestal base
    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(28, 0);
    ctx.lineTo(20, -48);
    ctx.lineTo(-18, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bowl body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-26, -78);
    ctx.lineTo(44, -78);
    ctx.quadraticCurveTo(46, -42, 20, -42);
    ctx.lineTo(-18, -42);
    ctx.quadraticCurveTo(-30, -46, -26, -78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Empty open seat / rim (no head inside!)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(9, -78, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark empty inner bowl
    ctx.fillStyle = holeColor;
    ctx.beginPath();
    ctx.ellipse(9, -78, 26, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!isLow && !isBackground) {
      // Subtle specular ceramic highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.fillRect(-29, -140, 6, 76);
    }

    ctx.restore();
  }

  // Passable empty toilets scattered throughout Base Skidibi (no collision!)
  private drawBaseSkidibiEmptyToilets(camX: number, vw: number, isLow: boolean) {
    const emptyToilets = [
      // Ground level empty toilets
      { x: 140, y: 1000, scale: 0.62 },
      { x: 610, y: 1000, scale: 0.56 },
      { x: 1255, y: 1000, scale: 0.64 },
      { x: 1645, y: 1000, scale: 0.58 },
      { x: 2190, y: 1000, scale: 0.68 },
      { x: 2375, y: 1000, scale: 0.55 },
      { x: 3015, y: 1000, scale: 0.64 },
      { x: 3600, y: 1000, scale: 0.60 },
      { x: 4145, y: 1000, scale: 0.62 },
      { x: 4795, y: 1000, scale: 0.58 },
      { x: 5210, y: 1000, scale: 0.62 },
      // Empty toilets sitting on building rooftops (still passable!)
      { x: 405, y: 760, scale: 0.48 },
      { x: 920, y: 660, scale: 0.52 },
      { x: 2010, y: 620, scale: 0.50 },
      { x: 2700, y: 720, scale: 0.54 },
      { x: 3405, y: 610, scale: 0.50 },
      { x: 4530, y: 680, scale: 0.52 },
    ];

    emptyToilets.forEach((t) => {
      if (t.x < camX - 120 || t.x > camX + vw + 120) return;
      this.drawToiletShape(t.x, t.y, t.scale, false, isLow);
    });
  }

  // Zone text markings in the background
  private drawZoneBanners(zones: GameZone[]) {
    const ctx = this.ctx;
    ctx.save();
    zones.forEach((z) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fillRect(z.x, 300, z.width, 700);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(z.name.toUpperCase(), z.x + 30, 420);
    });
    ctx.restore();
  }

  // Platforms themed per map (internal walls subtly show passable sides with solid top floor)
  private drawPlatforms(platforms: MapPlatform[], mapId: MapId, isLow: boolean) {
    const ctx = this.ctx;

    platforms.forEach((p) => {
      const isInternalWall = p.type === 'solid' && p.y < 1000 && p.x >= 0 && p.x < 5400 && p.height > 60;

      if (p.type === 'bridge') {
        ctx.fillStyle =
          mapId === 'alliance_base' ? '#0e7490' : mapId === 'ruined_city' ? '#57534e' : '#854d0e';
        ctx.fillRect(p.x, p.y, p.width, p.height);
        if (!isLow) {
          ctx.strokeStyle =
            mapId === 'alliance_base' ? '#22d3ee' : mapId === 'ruined_city' ? '#f97316' : '#451a03';
          ctx.lineWidth = 2;
          for (let bx = p.x; bx < p.x + p.width; bx += 22) {
            ctx.strokeRect(bx, p.y, 18, p.height);
          }
        }
        return;
      }

      if (isInternalWall) {
        ctx.save();
        ctx.globalAlpha = 0.62;
      }

      if (isLow || mapId !== 'green_hill') {
        if (mapId === 'alliance_base') {
          ctx.fillStyle = p.y >= 1000 ? '#1e293b' : '#334155';
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(p.x, p.y, p.width, 5);
        } else if (mapId === 'ruined_city') {
          ctx.fillStyle = p.y >= 1000 ? '#292524' : '#44403c';
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(p.x, p.y, p.width, 5);
        } else if (mapId === 'base_skidibi') {
          ctx.fillStyle = p.y >= 1000 ? '#1e293b' : '#475569';
          ctx.fillRect(p.x, p.y, p.width, p.height);
          // Industrial building facade windows on internal passable-side buildings
          if (isInternalWall && !isLow) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
            for (let wx = p.x + 24; wx < p.x + p.width - 36; wx += 48) {
              for (let wy = p.y + 34; wy < p.y + p.height - 28; wy += 46) {
                ctx.fillRect(wx, wy, 26, 22);
              }
            }
            ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
            for (let wx = p.x + 28; wx < p.x + p.width - 36; wx += 96) {
              for (let wy = p.y + 38; wy < p.y + p.height - 28; wy += 92) {
                ctx.fillRect(wx, wy, 18, 14);
              }
            }
          }
          ctx.fillStyle = p.y >= 1000 ? '#64748b' : '#cbd5e1';
          ctx.fillRect(p.x, p.y, p.width, 6);
        } else {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(p.x, p.y, p.width, p.height);
          if (p.hasGrass) {
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(p.x, p.y, p.width, 10);
          }
        }
      } else {
        // High quality Green Hill checkered soil
        const tileSize = 32;
        for (let px = p.x; px < p.x + p.width; px += tileSize) {
          for (let py = p.y; py < p.y + p.height; py += tileSize) {
            const col = Math.floor((px - p.x) / tileSize);
            const row = Math.floor((py - p.y) / tileSize);
            ctx.fillStyle = (col + row) % 2 === 0 ? '#b45309' : '#92400e';
            const w = Math.min(tileSize, p.x + p.width - px);
            const h = Math.min(tileSize, p.y + p.height - py);
            ctx.fillRect(px, py, w, h);
          }
        }
        if (p.zone === 'estructuras') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(p.x, p.y, p.width, p.height);
        }
        if (p.hasGrass) {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(p.x, p.y, p.width, 10);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(p.x, p.y + 10, p.width, 6);
        }
      }

      if (isInternalWall) {
        ctx.restore();
        // Highlight solid walkable top ledge so players know the top is a floor & sides are passable
        ctx.fillStyle =
          mapId === 'alliance_base'
            ? '#38bdf8'
            : mapId === 'ruined_city'
            ? '#fb923c'
            : mapId === 'base_skidibi'
            ? '#e2e8f0'
            : '#4ade80';
        ctx.fillRect(p.x, p.y, p.width, 6);
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x, p.y, p.width, p.height);
    });
  }

  // Scenery per map theme
  private drawScenery(camX: number, vw: number, mapId: MapId, time: number) {
    const ctx = this.ctx;
    if (mapId === 'alliance_base') {
      const lights = [300, 950, 1650, 2350, 3100, 3850, 4600, 5150];
      lights.forEach((lx) => {
        if (lx < camX - 120 || lx > camX + vw + 120) return;
        ctx.fillStyle = '#334155';
        ctx.fillRect(lx, 790, 12, 210);
        const pulse = 0.55 + Math.sin(time * 3 + lx) * 0.25;
        ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
        ctx.beginPath();
        ctx.arc(lx + 6, 788, 12, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    if (mapId === 'ruined_city') {
      const pillars = [420, 1280, 2080, 2900, 3760, 4680];
      pillars.forEach((px) => {
        if (px < camX - 120 || px > camX + vw + 120) return;
        ctx.fillStyle = '#57534e';
        ctx.fillRect(px, 840, 26, 160);
        const flicker = 0.5 + Math.sin(time * 12 + px) * 0.3;
        ctx.fillStyle = `rgba(249, 115, 22, ${flicker})`;
        ctx.beginPath();
        ctx.arc(px + 13, 838, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    const treePositions = [
      { x: 380, y: 1000 },
      { x: 1350, y: 1000 },
      { x: 1520, y: 1000 },
      { x: 1680, y: 1000 },
      { x: 1880, y: 1000 },
      { x: 2600, y: 1000 },
      { x: 4120, y: 1000 },
      { x: 5050, y: 1000 },
    ];
    treePositions.forEach((tree) => {
      if (tree.x < camX - 100 || tree.x > camX + vw + 100) return;
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(tree.x - 10, tree.y);
      ctx.quadraticCurveTo(tree.x + 20, tree.y - 120, tree.x, tree.y - 240);
      ctx.lineTo(tree.x + 16, tree.y - 240);
      ctx.quadraticCurveTo(tree.x + 36, tree.y - 120, tree.x + 10, tree.y);
      ctx.closePath();
      ctx.fill();
      const topX = tree.x + 8;
      const topY = tree.y - 240;
      const sway = Math.sin(time * 1.8 + tree.x * 0.01) * 0.04;
      ctx.fillStyle = '#15803d';
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
        ctx.save();
        ctx.translate(topX, topY);
        ctx.rotate(angle + sway);
        ctx.beginPath();
        ctx.ellipse(45, 0, 50, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(topX - 6, topY + 8, 8, 0, Math.PI * 2);
      ctx.arc(topX + 6, topY + 8, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Drifting ambient atmosphere particles per map
  private drawAmbientParticles(camX: number, camY: number, vw: number, vh: number, time: number, mapId: MapId) {
    const ctx = this.ctx;
    ctx.save();
    const count = 24;
    for (let i = 0; i < count; i++) {
      const seed = i * 193.7;
      const x = camX + ((seed * 13 + time * (mapId === 'ruined_city' ? 28 : 18)) % (vw + 80)) - 40;
      const rawY =
        mapId === 'ruined_city'
          ? (seed * 7 - time * (32 + (i % 5) * 8)) % vh
          : (seed * 7 + time * (16 + (i % 4) * 6)) % vh;
      const y = camY + ((rawY + vh) % vh);
      ctx.fillStyle =
        mapId === 'alliance_base'
          ? 'rgba(34, 211, 238, 0.35)'
          : mapId === 'ruined_city'
          ? i % 2 === 0
            ? 'rgba(249, 115, 22, 0.5)'
            : 'rgba(253, 224, 71, 0.45)'
          : mapId === 'base_skidibi'
          ? 'rgba(226, 232, 240, 0.25)'
          : 'rgba(254, 249, 195, 0.55)';
      ctx.beginPath();
      ctx.arc(x, y, mapId === 'ruined_city' ? 2.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Springs / Trampolines
  private drawSprings(springs: MapSpring[]) {
    const ctx = this.ctx;
    springs.forEach((s) => {
      const isCompressed = s.springTimer > 0;
      const h = isCompressed ? s.height * 0.45 : s.height;
      const y = isCompressed ? s.y + s.height * 0.55 : s.y;

      // Base
      ctx.fillStyle = '#475569';
      ctx.fillRect(s.x, s.y + s.height - 6, s.width, 6);

      // Spring coil
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x + 6, s.y + s.height - 6);
      ctx.lineTo(s.x + s.width - 6, y + 6);
      ctx.lineTo(s.x + 6, y + 6);
      ctx.stroke();

      // Red Top Pad
      ctx.fillStyle = isCompressed ? '#ef4444' : '#dc2626';
      ctx.beginPath();
      ctx.roundRect(s.x, y, s.width, 8, [4, 4, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Spring Glow
      ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
      ctx.fillRect(s.x - 4, y - 6, s.width + 8, 8);
    });
  }

  // Spike Hazards
  private drawHazards(hazards: MapHazard[], time: number) {
    const ctx = this.ctx;
    hazards.forEach((h) => {
      // Danger Base Warning
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(h.x, h.y + h.height - 4, h.width, 4);

      // Sharp Silver Spikes
      const spikeCount = Math.floor(h.width / 14);
      const spikeW = h.width / spikeCount;

      for (let i = 0; i < spikeCount; i++) {
        const sx = h.x + i * spikeW;
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(sx, h.y + h.height);
        ctx.lineTo(sx + spikeW / 2, h.y);
        ctx.lineTo(sx + spikeW, h.y + h.height);
        ctx.closePath();
        ctx.fill();

        // Shading on spike
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(sx + spikeW / 2, h.y);
        ctx.lineTo(sx + spikeW, h.y + h.height);
        ctx.lineTo(sx + spikeW / 2, h.y + h.height);
        ctx.closePath();
        ctx.fill();
      }

      // Red Warning pulsing outline
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + Math.sin(time * 8) * 0.3})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(h.x - 2, h.y - 2, h.width + 4, h.height + 4);
    });
  }

  // Escape Portal (glowing interdimensional vortex)
  private drawPortal(portal: EscapePortal, time: number) {
    const ctx = this.ctx;
    const cx = portal.x + portal.width / 2;
    const cy = portal.y + portal.height / 2;

    ctx.save();
    // Swirling rings
    for (let r = 50; r > 10; r -= 8) {
      const rot = time * (60 - r) * 0.05;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = r % 16 === 0 ? '#38bdf8' : '#c084fc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.7, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Portal Core
    const coreGrad = ctx.createRadialGradient(cx, cy, 5, cx, cy, 45);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.4, '#a855f7');
    coreGrad.addColorStop(0.8, '#3b82f6');
    coreGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 45, 0, Math.PI * 2);
    ctx.fill();

    // Portal Title Badge
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PORTAL DE ESCAPE', cx, portal.y - 12);
    ctx.restore();
  }

  // Area Effects
  private drawAreaEffects(effects: AreaEffect[], time: number) {
    const ctx = this.ctx;

    effects.forEach((eff) => {
      ctx.save();
      if (eff.type === 'flashlight') {
        // Flashlight Cone
        const coneLength = eff.width;
        const halfH = eff.height / 2;
        const grad = ctx.createRadialGradient(eff.x, eff.y, 10, eff.x + eff.facing * coneLength, eff.y, coneLength);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        grad.addColorStop(0.7, 'rgba(250, 204, 21, 0.4)');
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(eff.x, eff.y);
        ctx.lineTo(eff.x + eff.facing * coneLength, eff.y - halfH);
        ctx.lineTo(eff.x + eff.facing * coneLength, eff.y + halfH);
        ctx.closePath();
        ctx.fill();
      } else if (eff.type === 'soundwave' || eff.type === 'zombie_soundwave') {
        // Soundwave expanding rings
        const maxR = eff.radius || 180;
        const progress = 1 - eff.duration / eff.maxDuration;
        const curR = maxR * progress;

        ctx.strokeStyle = eff.type === 'zombie_soundwave' ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 4 * (1 - progress) + 1;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = eff.type === 'zombie_soundwave' ? '#7f1d1d' : '#818cf8';
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, Math.max(0, curR - 25), 0, Math.PI * 2);
        ctx.stroke();
      } else if (eff.type === 'orange_light') {
        // TV Woman Orange Ray
        const coneLength = eff.width;
        const halfH = eff.height / 2;
        const grad = ctx.createLinearGradient(eff.x, eff.y, eff.x + eff.facing * coneLength, eff.y);
        grad.addColorStop(0, 'rgba(249, 115, 22, 0.9)');
        grad.addColorStop(0.8, 'rgba(251, 146, 60, 0.45)');
        grad.addColorStop(1, 'rgba(251, 146, 60, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(eff.x, eff.y - 12);
        ctx.lineTo(eff.x + eff.facing * coneLength, eff.y - halfH);
        ctx.lineTo(eff.x + eff.facing * coneLength, eff.y + halfH);
        ctx.lineTo(eff.x, eff.y + 12);
        ctx.closePath();
        ctx.fill();

        // Scanlines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1.5;
        for (let i = -halfH; i <= halfH; i += 12) {
          ctx.beginPath();
          ctx.moveTo(eff.x, eff.y);
          ctx.lineTo(eff.x + eff.facing * coneLength, eff.y + i);
          ctx.stroke();
        }
      } else if (eff.type === 'smoke_cloud') {
        // Dark TV / TV Woman Smoke Teleport
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        for (let i = 0; i < 8; i++) {
          const sx = eff.x + Math.cos(i + time * 4) * 26;
          const sy = eff.y + Math.sin(i * 2 + time * 3) * 24;
          ctx.beginPath();
          ctx.arc(sx, sy, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (eff.type === 'zombie_laser') {
        // Continuous Red and Black Striped Laser Beam!
        const beamL = eff.width;
        const beamH = eff.height;
        const startX = eff.x;
        const startY = eff.y - beamH / 2;

        // Laser Base Glow
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.fillRect(startX, startY - 10, eff.facing * beamL, beamH + 20);

        // Striped pattern
        const stripeW = 20;
        const offset = (time * 80) % (stripeW * 2);
        const endX = startX + eff.facing * beamL;
        const minX = Math.min(startX, endX);
        const maxX = Math.max(startX, endX);

        for (let sx = minX - stripeW * 2; sx < maxX + stripeW * 2; sx += stripeW) {
          const clampedX = Math.max(minX, sx);
          const drawW = Math.min(stripeW, maxX - clampedX);
          if (drawW <= 0) continue;

          const isRed = Math.floor((sx + offset) / stripeW) % 2 === 0;
          ctx.fillStyle = isRed ? '#ef4444' : '#0f172a';
          ctx.fillRect(clampedX, startY, drawW, beamH);
        }

        // Core White Zap
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startX, eff.y);
        ctx.lineTo(endX, eff.y);
        ctx.stroke();
      } else if (eff.type === 'hunter_astro_ring') {
        const maxR = eff.radius || 260;
        const progress = 1 - eff.duration / eff.maxDuration;
        const curR = maxR * progress;

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 8 * (1 - progress) + 2;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3 * (1 - progress) + 1;
        ctx.beginPath();
        ctx.arc(eff.x, eff.y, Math.max(0, curR - 22), 0, Math.PI * 2);
        ctx.stroke();
      } else if (eff.type === 'hunter_flight_slam') {
        const maxR = eff.radius || 220;
        const progress = 1 - eff.duration / eff.maxDuration;
        const curR = maxR * progress;

        const grad = ctx.createRadialGradient(eff.x, eff.y, 10, eff.x, eff.y, Math.max(12, curR));
        grad.addColorStop(0, `rgba(245, 158, 11, ${0.55 * (1 - progress)})`);
        grad.addColorStop(0.7, `rgba(239, 68, 68, ${0.4 * (1 - progress)})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(eff.x, eff.y, curR, curR * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5 * (1 - progress) + 1.5;
        ctx.beginPath();
        ctx.ellipse(eff.x, eff.y, curR, curR * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (eff.type === 'hunter_claw_slash') {
        const alpha = Math.max(0, eff.duration / eff.maxDuration);
        ctx.translate(eff.x, eff.y);
        ctx.scale(eff.facing, 1);
        ctx.strokeStyle = eff.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 4;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(-12, -18 + i * 10);
          ctx.quadraticCurveTo(18, i * 10, 26, 20 + i * 8);
          ctx.stroke();
        }
      } else if (eff.type === 'melee_slash') {
        const progress = 1 - eff.duration / eff.maxDuration;
        ctx.translate(eff.x, eff.y);
        ctx.scale(eff.facing, 1);
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = eff.color;
        ctx.lineWidth = 7 * (1 - progress) + 2;
        ctx.beginPath();
        ctx.arc(-8, 0, 32 + progress * 14, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5 * (1 - progress) + 1;
        ctx.beginPath();
        ctx.arc(-8, 0, 26 + progress * 12, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // Projectiles (Plungers, Daggers)
  private drawProjectiles(projectiles: Projectile[]) {
    const ctx = this.ctx;
    projectiles.forEach((p) => {
      ctx.save();
      ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
      ctx.scale(p.facing, 1);

      if (p.type === 'plunger') {
        // Wooden handle
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-14, -3, 20, 6);
        // Rubber cup
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(10, 0, 10, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
      } else if (p.type === 'knife') {
        // Knife blade
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(14, 0);
        ctx.lineTo(-10, 4);
        ctx.closePath();
        ctx.fill();
        // Handle
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-16, -3, 6, 6);
      }
      ctx.restore();
    });
  }

  // Draw Survivor Characters (Camera, Speaker, TV) with subtle squash & stretch
  private drawSurvivor(s: Entity, time: number, isLow: boolean) {
    const ctx = this.ctx;
    const cfg = CHARACTERS_DATA[s.characterId as keyof typeof CHARACTERS_DATA];
    if (!cfg) return;

    ctx.save();
    ctx.translate(s.x + s.width / 2, s.y + s.height);
    const stretchY = !isLow && !s.isGrounded ? (s.vy < -150 ? 1.08 : 0.96) : 1;
    const stretchX = !isLow && !s.isGrounded ? 1 / stretchY : 1;
    ctx.scale(s.facing * stretchX, stretchY);

    const isMoving = Math.abs(s.vx) > 10;
    const walkBob = isMoving ? Math.sin(time * 14) * 4 : 0;
    const isInvuln = s.statusEffects.some((e) => e.type === 'invulnerable');
    const isStunned = s.statusEffects.some((e) => e.type === 'paralyze');
    const isGrabbed = s.statusEffects.some((e) => e.type === 'grabbed');
    const isSlowed = s.statusEffects.some((e) => e.type === 'slow');

    if (isInvuln) {
      ctx.globalAlpha = 0.55 + Math.sin(time * 20) * 0.35;
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = '#0f172a';
    const legSwing = isMoving ? Math.sin(time * 14) * 8 : 0;
    ctx.fillRect(-8 + legSwing, -16, 6, 16);
    ctx.fillRect(2 - legSwing, -16, 6, 16);

    // Torso / Suit
    ctx.fillStyle = cfg.color;
    ctx.fillRect(-12, -42 + walkBob, 24, 26);

    // Tie or Collar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -42 + walkBob, 6, 14);
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(-2, -38 + walkBob, 4, 10);

    // Arms
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-15, -38 + walkBob, 4, 18);
    ctx.fillRect(11, -38 + walkBob, 4, 18);

    // HEAD RENDERING BY TYPE
    const headY = -58 + walkBob;

    if (cfg.headType === 'camera') {
      // CCTV Security Camera
      ctx.fillStyle = '#475569';
      ctx.fillRect(-10, headY, 20, 14);
      // Lens
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(8, headY + 7, 6, 0, Math.PI * 2);
      ctx.fill();
      // Red recording LED
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2, headY + 2, 3, 3);
    } else if (cfg.headType === 'plunger') {
      // Camera with Plunger
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10, headY, 20, 14);
      // Plungers attached
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(10, headY + 7, 7, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(2, headY + 4, 8, 5);
    } else if (cfg.headType === 'speaker') {
      // Dark Speaker Head
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, headY - 4, 24, 20);
      // Outer Cone
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(2, headY + 6, 8, 0, Math.PI * 2);
      ctx.fill();
      // Inner Core
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(2, headY + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.headType === 'speaker_woman') {
      // Speaker Woman 2.0
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-10, headY, 20, 16);
      // Headphones
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-14, headY - 2, 4, 18);
      ctx.fillRect(10, headY - 2, 4, 18);
      ctx.beginPath();
      ctx.arc(0, headY, 12, Math.PI, 0);
      ctx.stroke();
    } else if (cfg.headType === 'tv_woman') {
      // TV Woman Glowing CRT
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-14, headY - 2, 28, 18);
      // Orange Screen
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-11, headY + 1, 22, 12);
      // Expressive digital face
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, headY + 4, 3, 3);
      ctx.fillRect(3, headY + 4, 3, 3);
      ctx.fillRect(-3, headY + 9, 6, 2);
    } else if (cfg.headType === 'tv_dark') {
      // Dark TV Giant CRT
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-16, headY - 4, 32, 22);
      // Purple Glitch Screen
      ctx.fillStyle = '#7c3aed';
      ctx.fillRect(-13, headY - 1, 26, 16);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(-7, headY + 3, 4, 4);
      ctx.fillRect(3, headY + 3, 4, 4);
    }

    ctx.restore();

    // Floating HP Bar & Status Icons (World Coordinates)
    this.drawEntityHUD(s, cfg.name, cfg.maxHp);
  }

  // Draw Enemy (Dark Speaker Zombie or Hunter Astro Toilet Híbrido)
  private drawZombie(z: ZombieEntity, time: number) {
    if (z.enemyId === 'hunter') {
      this.drawHunter(z, time);
      return;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(z.x + z.width / 2, z.y + z.height);
    ctx.scale(z.facing, 1);

    const isMoving = Math.abs(z.vx) > 10;
    const walkBob = isMoving ? Math.sin(time * 16) * 5 : 0;
    const isStunned = z.statusEffects.some((e) => e.type === 'paralyze');

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tentacle Spikes on back
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -40);
    ctx.quadraticCurveTo(-35, -60, -25, -80);
    ctx.moveTo(-10, -30);
    ctx.quadraticCurveTo(-40, -40, -30, -55);
    ctx.stroke();

    // Decayed Legs
    ctx.fillStyle = '#1c1917';
    const legSwing = isMoving ? Math.sin(time * 16) * 10 : 0;
    ctx.fillRect(-10 + legSwing, -20, 8, 20);
    ctx.fillRect(4 - legSwing, -20, 8, 20);

    // Large Corrupted Torso
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-16, -54 + walkBob, 32, 34);

    // Zombie Decay & Blood Stains
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-10, -48 + walkBob, 8, 12);
    ctx.fillRect(2, -40 + walkBob, 10, 8);

    // Chainsaw Arm
    const isChainsawActive = z.chainsawActiveTimer > 0 || z.chainsawCharging;
    ctx.fillStyle = '#334155';
    ctx.fillRect(12, -48 + walkBob, 14, 10);
    // Blade
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(24, -51 + walkBob, 28, 16);
    // Chainsaw Teeth
    ctx.fillStyle = '#ef4444';
    for (let t = 24; t < 52; t += 5) {
      ctx.fillRect(t, -53 + walkBob, 3, 2);
      ctx.fillRect(t, -35 + walkBob, 3, 2);
    }

    // Corrupted Speaker Head
    const headY = -76 + walkBob;
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(-16, headY, 32, 24);

    // Cracked Speaker Cone
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(4, headY + 12, 10, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Demonic Red Eye
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(6, headY + 10, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Floating HP Bar & Zombie Status
    this.drawZombieHUD(z);
  }

  // Draw Entity Floating Bar & Status Tag
  private drawEntityHUD(e: Entity, name: string, maxHp: number) {
    const ctx = this.ctx;
    const barW = 44;
    const barH = 5;
    const bx = e.x + e.width / 2 - barW / 2;
    const by = e.y - 18;

    // Player indicator triangle
    if (e.isPlayer) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(e.x + e.width / 2, e.y - 24);
      ctx.lineTo(e.x + e.width / 2 - 5, e.y - 32);
      ctx.lineTo(e.x + e.width / 2 + 5, e.y - 32);
      ctx.closePath();
      ctx.fill();
    }

    // Name
    ctx.fillStyle = e.isPlayer ? '#38bdf8' : '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.isPlayer ? `(TÚ) ${name}` : name, e.x + e.width / 2, by - 4);

    // HP Bar background
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx, by, barW, barH);

    // HP Fill
    const hpRatio = Math.max(0, e.hp / maxHp);
    ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillRect(bx, by, barW * hpRatio, barH);

    // Status Tags (Paralyzed, Grabbed, Slowed)
    let tagY = by - 16;
    e.statusEffects.forEach((st) => {
      ctx.font = 'bold 9px sans-serif';
      if (st.type === 'paralyze') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`⚡ PARALIZADO (${st.duration.toFixed(1)}s)`, e.x + e.width / 2, tagY);
        tagY -= 12;
      } else if (st.type === 'grabbed') {
        ctx.fillStyle = '#ef4444';
        ctx.fillText(`💀 ¡AGARRADO!`, e.x + e.width / 2, tagY);
        tagY -= 12;
      } else if (st.type === 'slow') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`❄️ LENTO (-${Math.round((st.value || 0.2) * 100)}%)`, e.x + e.width / 2, tagY);
        tagY -= 12;
      } else if (st.type === 'invulnerable') {
        ctx.fillStyle = '#a855f7';
        ctx.fillText(`✨ INVULNERABLE`, e.x + e.width / 2, tagY);
        tagY -= 12;
      }
    });
  }

  // Draw HUNTER (Astro Toilet Híbrido)
  private drawHunter(z: ZombieEntity, time: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(z.x + z.width / 2, z.y + z.height);

    const isCrouching = z.astroRingCrouchTimer > 0;
    const isFlying = z.flightActiveTimer > 0;
    const isSlamming = z.flightSlamming;
    const isSpinning = z.spinCharging || z.spinDashing;
    const isBoosted = z.astroSpeedTimer > 0;
    const isClawing = z.clawActiveTimer > 0;

    // Spin vortex aura
    if (isSpinning) {
      ctx.save();
      ctx.translate(0, -38);
      ctx.rotate(time * (z.spinDashing ? 28 : 10));
      ctx.strokeStyle = z.spinDashing ? '#f97316' : '#f59e0b';
      ctx.lineWidth = z.spinDashing ? 5 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, z.spinDashing ? 42 : 34, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, z.spinDashing ? 32 : 24, 12, Math.PI / 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground Shadow (shrinks while high in air)
    if (!isFlying) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(z.facing, isCrouching ? 0.78 : 1);

    const isMoving = Math.abs(z.vx) > 10;
    const bob = isFlying ? Math.sin(time * 8) * 3 : isMoving ? Math.sin(time * 18) * 4 : 0;

    // Glowing Astro Halo Ring behind body
    ctx.save();
    ctx.translate(-4, -44 + bob);
    ctx.rotate(time * (isBoosted || isSpinning ? 12 : 3));
    ctx.strokeStyle = isBoosted ? '#fef08a' : '#f59e0b';
    ctx.lineWidth = isBoosted ? 6 : 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 11, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 8, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hover thruster jets while flying or slamming
    if (isFlying || isSlamming) {
      const flameH = isSlamming ? 28 : 16 + Math.sin(time * 40) * 6;
      const grad = ctx.createLinearGradient(0, -10 + bob, 0, flameH + bob);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, isSlamming ? '#ef4444' : '#38bdf8');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-14, -10 + bob);
      ctx.lineTo(-8, flameH + bob);
      ctx.lineTo(-2, -10 + bob);
      ctx.moveTo(2, -10 + bob);
      ctx.lineTo(8, flameH + bob);
      ctx.lineTo(14, -10 + bob);
      ctx.fill();
    }

    // Metallic Astro Toilet Base / Armor
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-22, -34 + bob, 44, 28, [8, 8, 16, 16]);
    ctx.fill();
    ctx.strokeStyle = isBoosted ? '#fbbf24' : '#f97316';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rear Tank / Warp Core
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-20, -64 + bob, 14, 34);
    ctx.fillStyle = isBoosted || isSpinning ? '#fef08a' : '#f59e0b';
    ctx.fillRect(-16, -54 + bob, 6, 14);

    // Hybrid armored legs (tucked while flying)
    if (!isFlying) {
      ctx.fillStyle = '#0f172a';
      const legSwing = isMoving ? Math.sin(time * 18) * 10 : 0;
      ctx.fillRect(-12 + legSwing, -12, 8, 12);
      ctx.fillRect(4 - legSwing, -12, 8, 12);
    }

    // Mechanical Claw Arms (swing wildly alternating during Garras)
    const rightAngle = isClawing ? Math.sin(time * 36) * 0.9 : Math.sin(time * 6) * 0.1;
    const leftAngle = isClawing ? -Math.sin(time * 36) * 0.9 : -Math.sin(time * 6) * 0.1;

    ctx.save();
    ctx.translate(16, -34 + bob);
    ctx.rotate(rightAngle);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, -4, 18, 8);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(16, -7);
    ctx.lineTo(30, -3);
    ctx.lineTo(18, 0);
    ctx.lineTo(30, 5);
    ctx.lineTo(16, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(-12, -32 + bob);
    ctx.rotate(leftAngle);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-14, -4, 14, 8);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-24, -2);
    ctx.lineTo(-14, 1);
    ctx.lineTo(-24, 6);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Hybrid Hunter Head & Glowing Astro Visor
    const headY = -66 + bob;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-8, headY, 26, 26, 6);
    ctx.fill();
    // Helmet crest
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, headY - 4, 30, 8);
    // Glowing orange visor eye
    ctx.fillStyle = isCrouching ? '#fef08a' : '#f97316';
    ctx.fillRect(0, headY + 7, 16, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(8, headY + 8, 5, 4);
    // Menacing grin (opens wide while screaming Aro Astro)
    ctx.fillStyle = isCrouching ? '#ef4444' : '#020617';
    ctx.fillRect(2, headY + 17, 13, isCrouching ? 6 : 3);

    ctx.restore();

    this.drawZombieHUD(z);
  }

  // Draw Enemy Floating HUD
  private drawZombieHUD(z: ZombieEntity) {
    const ctx = this.ctx;
    const barW = 64;
    const barH = 6;
    const bx = z.x + z.width / 2 - barW / 2;
    const by = z.y - 20;
    const isHunter = z.enemyId === 'hunter';

    // Title
    ctx.fillStyle = isHunter ? '#f59e0b' : '#ef4444';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isHunter ? 'HUNTER · ASTRO TOILET' : 'DARK SPEAKER ZOMBIE', z.x + z.width / 2, by - 5);

    // HP Bar
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(bx, by, barW, barH);
    const hpRatio = z.isInfiniteHp ? 1 : Math.max(0, z.hp / z.maxHp);
    ctx.fillStyle = isHunter ? '#f59e0b' : '#dc2626';
    ctx.fillRect(bx, by, barW * hpRatio, barH);

    // Action Tags
    const tagY = by - 16;
    if (z.fatigueStopTimer > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`😫 AGOTADO (${z.fatigueStopTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
      return;
    }
    if (z.fatigueSlowTimer > 0) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`🐢 LENTO -80% (${z.fatigueSlowTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
      return;
    }
    if (z.isSprinting) {
      ctx.fillStyle = '#10b981';
      ctx.fillText(`💨 CORRIENDO (+50%) · ${z.sprintStamina.toFixed(1)}s`, z.x + z.width / 2, tagY - 12);
    }

    if (isHunter) {
      if (z.astroRingCrouchTimer > 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('🟠 ¡ARO ASTRO!', z.x + z.width / 2, tagY);
      } else if (z.spinCharging) {
        ctx.fillStyle = '#ea580c';
        ctx.fillText(`🌀 CARGANDO GIRO (${z.spinChargeTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
      } else if (z.spinDashing) {
        ctx.fillStyle = '#f97316';
        ctx.fillText(`🌀 ¡GIRO! (${z.spinHitIds.length}/3)`, z.x + z.width / 2, tagY);
      } else if (z.spinGrabbingSurvivorId) {
        ctx.fillStyle = '#ef4444';
        ctx.fillText('🔥 ¡LANZANDO SOBREVIVIENTE!', z.x + z.width / 2, tagY);
      } else if (z.clawActiveTimer > 0) {
        ctx.fillStyle = '#ef4444';
        ctx.fillText(`⚔️ GARRAS (${z.clawHitsDone}/10)`, z.x + z.width / 2, tagY);
      } else if (z.flightSlamming) {
        ctx.fillStyle = '#f97316';
        ctx.fillText('☄️ ¡CAÍDA ASTRO!', z.x + z.width / 2, tagY);
      } else if (z.flightActiveTimer > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(
          z.isPlayer
            ? `🚀 VOLANDO ${z.flightActiveTimer.toFixed(1)}s ([X] CAER)`
            : `🚀 VOLANDO (${z.flightActiveTimer.toFixed(1)}s)`,
          z.x + z.width / 2,
          tagY
        );
      } else if (z.astroSpeedTimer > 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`⚡ VELOCIDAD ASTRO (${z.astroSpeedTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
      }
      return;
    }

    if (z.chainsawCharging) {
      ctx.fillStyle = '#fb923c';
      ctx.fillText(`⚙️ CARGANDO SIERRA (${z.chainsawChargeTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
    } else if (z.chainsawActiveTimer > 0) {
      ctx.fillStyle = '#f97316';
      ctx.fillText(`🔥 ¡SIERRA ACTIVA!`, z.x + z.width / 2, tagY);
    } else if (z.laserCharging) {
      ctx.fillStyle = '#dc2626';
      ctx.fillText(`🔴 CARGANDO LÁSER (${z.laserChargeTimer.toFixed(1)}s)`, z.x + z.width / 2, tagY);
    } else if (z.laserActiveTimer > 0) {
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`⚡ DISPARANDO LÁSER`, z.x + z.width / 2, tagY);
    } else if (z.grabbingSurvivorId) {
      ctx.fillStyle = '#991b1b';
      ctx.fillText(`💀 AGARRANDO SOBREVIVIENTE`, z.x + z.width / 2, tagY);
    }
  }

  // Draw Particles
  private drawParticles(particles: Particle[]) {
    const ctx = this.ctx;
    particles.forEach((p) => {
      ctx.save();
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  // Damage / Status Popups
  private drawPopups(popups: DamagePopup[]) {
    const ctx = this.ctx;
    popups.forEach((p) => {
      ctx.save();
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.font = p.isCrit ? 'bold 16px sans-serif' : 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  }

  // Off-screen edge arrows for Portal and Enemy/Target
  private drawOffscreenIndicators(
    camX: number,
    camY: number,
    vw: number,
    vh: number,
    portal: EscapePortal | null,
    survivors: Entity[],
    zombie: ZombieEntity
  ) {
    const ctx = this.ctx;
    const drawArrow = (targetX: number, targetY: number, color: string, label: string) => {
      if (targetX >= camX && targetX <= camX + vw && targetY >= camY && targetY <= camY + vh) return;
      const sx = Math.max(36, Math.min(vw - 36, targetX - camX));
      const sy = Math.max(84, Math.min(vh - 96, targetY - camY));
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(targetX > camX + vw ? '▶' : targetX < camX ? '◀' : '•', sx, sy + 0.5);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(label, sx, sy + 20);
      ctx.restore();
    };

    if (portal && portal.active) {
      drawArrow(portal.x + portal.width / 2, portal.y + portal.height / 2, '#38bdf8', 'PORTAL');
    }

    if (zombie.isPlayer) {
      const living = survivors.filter((s) => !s.isDead && !s.hasEscaped);
      if (living.length > 0) {
        let nearest = living[0];
        let bestD = Math.hypot(nearest.x - zombie.x, nearest.y - zombie.y);
        for (const s of living) {
          const d = Math.hypot(s.x - zombie.x, s.y - zombie.y);
          if (d < bestD) {
            bestD = d;
            nearest = s;
          }
        }
        drawArrow(nearest.x + nearest.width / 2, nearest.y + nearest.height / 2, '#fbbf24', 'PRESA');
      }
    } else if (!zombie.isDead) {
      drawArrow(zombie.x + zombie.width / 2, zombie.y + zombie.height / 2, '#ef4444', 'ENEMIGO');
    }
  }
}
