import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Compass, Eye, ArrowDown } from 'lucide-react';
import { BoardTile } from '../game/dominoEngine';

export interface DominoTable3DProps {
  board: BoardTile[];
  theme: 'ivory' | 'obsidian';
  opponentCounts?: { top: number; left: number; right: number; bottom: number };
  activeSeat?: 'top' | 'left' | 'right' | 'bottom' | null;
}

type CameraPreset = 'angle' | 'top' | 'low';

interface Placed3D {
  tile: BoardTile;
  cx: number;
  cz: number;
  flip: boolean;
  isDouble: boolean;
}

// Compute a crisp serpentine chain layout in 3D world units centered at (0, 0)
const TILE_LONG = 0.94;
const TILE_SHORT = 0.47;
const TILE_H = 0.14;
const TILE_GAP = 0.03;
const MAX_HALF_W = 5.4;

function computeBoardLayout3D(board: BoardTile[]): Placed3D[] {
  if (board.length === 0) return [];
  const openIdx = board.findIndex((t) => t.isOpening);
  const anchorIdx = openIdx >= 0 ? openIdx : Math.floor(board.length / 2);

  const buildArm = (
    tiles: BoardTile[],
    startX: number,
    startZ: number,
    initDir: 'E' | 'W',
    turnDir: 'N' | 'S'
  ): Placed3D[] => {
    const out: Placed3D[] = [];
    let dir: 'E' | 'W' | 'N' | 'S' = initDir;
    let cx = startX;
    let cz = startZ;

    // Track edge of last tile
    let edgeX = startX;
    let edgeZ = startZ;
    let lastWasFirst = true;

    for (const tile of tiles) {
      const isDouble = tile.isDouble;
      const w = isDouble ? TILE_SHORT : TILE_LONG;

      if (lastWasFirst) {
        lastWasFirst = false;
        if (dir === 'E') {
          cx = edgeX + TILE_GAP + w / 2;
          cz = edgeZ;
          edgeX = cx + w / 2;
        } else {
          cx = edgeX - TILE_GAP - w / 2;
          cz = edgeZ;
          edgeX = cx - w / 2;
        }
      } else {
        // Check horizontal bounds and wrap smoothly onto the next row
        if (dir === 'E' && edgeX + TILE_GAP + w > MAX_HALF_W) {
          const stepZ = turnDir === 'S' ? TILE_LONG + 0.14 : -(TILE_LONG + 0.14);
          cz += stepZ;
          edgeZ = cz;
          dir = 'W';
          cx = edgeX - w / 2;
          edgeX = cx - w / 2;
        } else if (dir === 'W' && edgeX - TILE_GAP - w < -MAX_HALF_W) {
          const stepZ = turnDir === 'S' ? TILE_LONG + 0.14 : -(TILE_LONG + 0.14);
          cz += stepZ;
          edgeZ = cz;
          dir = 'E';
          cx = edgeX + w / 2;
          edgeX = cx + w / 2;
        } else if (dir === 'E') {
          cx = edgeX + TILE_GAP + w / 2;
          edgeX = cx + w / 2;
        } else {
          cx = edgeX - TILE_GAP - w / 2;
          edgeX = cx - w / 2;
        }
      }

      // Flip 180° only on wrapped rows where traversal reversed relative to initial arm direction
      const flip = dir !== initDir;
      out.push({ tile, cx, cz, flip, isDouble });
    }

    return out;
  };

  const anchor = board[anchorIdx];
  const anchorPlaced: Placed3D = {
    tile: anchor,
    cx: 0,
    cz: 0,
    flip: false,
    isDouble: anchor.isDouble,
  };
  const halfAnchorW = anchor.isDouble ? TILE_SHORT / 2 : TILE_LONG / 2;

  const leftTiles = board.slice(0, anchorIdx).reverse();
  const rightTiles = board.slice(anchorIdx + 1);

  const leftPlaced = buildArm(leftTiles, -halfAnchorW, 0, 'W', 'N');
  const rightPlaced = buildArm(rightTiles, halfAnchorW, 0, 'E', 'S');

  const all = [...leftPlaced, anchorPlaced, ...rightPlaced];

  // Center entire chain smoothly around (0, 0)
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of all) {
    const hw = p.isDouble ? TILE_SHORT / 2 : TILE_LONG / 2;
    const hd = p.isDouble ? TILE_LONG / 2 : TILE_SHORT / 2;
    minX = Math.min(minX, p.cx - hw);
    maxX = Math.max(maxX, p.cx + hw);
    minZ = Math.min(minZ, p.cz - hd);
    maxZ = Math.max(maxZ, p.cz + hd);
  }
  const shiftX = (minX + maxX) / 2;
  const shiftZ = (minZ + maxZ) / 2;
  for (const p of all) {
    p.cx -= shiftX;
    p.cz -= shiftZ;
  }

  return all;
}

const PIP_MAP: Record<number, [number, number][]> = {
  0: [],
  1: [[0.5, 0.5]],
  2: [
    [0.24, 0.24],
    [0.76, 0.76],
  ],
  3: [
    [0.24, 0.24],
    [0.5, 0.5],
    [0.76, 0.76],
  ],
  4: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.24, 0.76],
    [0.76, 0.76],
  ],
  5: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.5, 0.5],
    [0.24, 0.76],
    [0.76, 0.76],
  ],
  6: [
    [0.24, 0.2],
    [0.76, 0.2],
    [0.24, 0.5],
    [0.76, 0.5],
    [0.24, 0.8],
    [0.76, 0.8],
  ],
};

function createFeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Rich pool-table verde pizarra radial gradient
  const grad = ctx.createRadialGradient(512, 320, 40, 512, 320, 560);
  grad.addColorStop(0, '#1B664C');
  grad.addColorStop(0.55, '#124634');
  grad.addColorStop(1, '#0A291E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle woven baize noise texture
  for (let i = 0; i < 16000; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle antique gold inlaid frame line
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);

  // Center watermark "Dominó Real"
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 68px Georgia, serif';
  ctx.fillStyle = 'rgba(243, 226, 171, 0.12)';
  ctx.fillText('Dominó Real', 512, 312);
  ctx.font = '600 18px sans-serif';
  ctx.fillStyle = 'rgba(212, 175, 55, 0.18)';
  ctx.fillText('SALÓN DE LA REALEZA', 512, 360);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMahoganyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  // Warm natural pine wood (madera pino)
  grad.addColorStop(0, '#E8C17F');
  grad.addColorStop(0.5, '#CFA059');
  grad.addColorStop(1, '#A67536');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Procedural pine wood grain streaks & soft knots
  for (let i = 0; i < 68; i += 1) {
    const y = Math.random() * 128;
    ctx.strokeStyle =
      Math.random() > 0.45 ? 'rgba(130, 82, 28, 0.28)' : 'rgba(255, 240, 200, 0.26)';
    ctx.lineWidth = 1 + Math.random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      170,
      y + (Math.random() - 0.5) * 12,
      340,
      y + (Math.random() - 0.5) * 12,
      512,
      y
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createTileFaceTexture(
  leftVal: number,
  rightVal: number,
  theme: 'ivory' | 'obsidian'
): THREE.CanvasTexture {
  // Drawn horizontal: leftVal on left half, rightVal on right half
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const isObs = theme === 'obsidian';
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  if (isObs) {
    bg.addColorStop(0, '#2C302D');
    bg.addColorStop(0.5, '#191C1A');
    bg.addColorStop(1, '#0F1110');
  } else {
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(0.55, '#F5EFE0');
    bg.addColorStop(1, '#E3D9BE');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle inner rim
  ctx.strokeStyle = isObs ? 'rgba(212,175,55,0.45)' : 'rgba(130,110,70,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  // Center divider line + brass spinner pin
  ctx.strokeStyle = isObs ? '#C9A33A' : '#3A3224';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 14);
  ctx.lineTo(128, 114);
  ctx.stroke();

  // Brass spinner dot
  const pinGrad = ctx.createRadialGradient(126, 62, 1, 128, 64, 9);
  pinGrad.addColorStop(0, '#FFF3B0');
  pinGrad.addColorStop(0.55, '#D4AF37');
  pinGrad.addColorStop(1, '#6E4E10');
  ctx.fillStyle = pinGrad;
  ctx.beginPath();
  ctx.arc(128, 64, 8, 0, Math.PI * 2);
  ctx.fill();

  const drawHalfPips = (val: number, offsetX: number) => {
    const coords = PIP_MAP[val] ?? [];
    for (const [px, py] of coords) {
      const cx = offsetX + px * 116 + 6;
      const cy = py * 116 + 6;
      const r = 10.5;
      // Engraved shadow rim
      ctx.fillStyle = isObs ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(cx, cy + 1.5, r + 1.2, 0, Math.PI * 2);
      ctx.fill();

      const pg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, r);
      if (isObs) {
        pg.addColorStop(0, '#FFF0A8');
        pg.addColorStop(0.55, '#D4AF37');
        pg.addColorStop(1, '#8C6514');
      } else {
        pg.addColorStop(0, '#3C3C3C');
        pg.addColorStop(0.7, '#111111');
        pg.addColorStop(1, '#000000');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawHalfPips(leftVal, 0);
  drawHalfPips(rightVal, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function DominoTable3D({
  board,
  theme,
  opponentCounts = { top: 7, left: 7, right: 7, bottom: 7 },
  activeSeat = null,
}: DominoTable3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraApiRef = useRef<{
    setPreset: (preset: CameraPreset) => void;
    reset: () => void;
  } | null>(null);

  // Refs holding mutable scene groups updated without recreating WebGL context
  const sceneRefs = useRef<{
    tilesGroup: THREE.Group;
    racksGroup: THREE.Group;
    activeRing: THREE.Mesh;
    requestRender: () => void;
    tileTextures: Map<string, THREE.CanvasTexture>;
    tileBoxGeo: THREE.BoxGeometry;
    rackBackGeo: THREE.BoxGeometry;
    themeKey: string;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL per threejs/SKILL.md guidelines
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071B14');
    scene.fog = new THREE.Fog('#071B14', 18, 38);

    // Studio PBR reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 80);
    camera.position.set(0, 8.6, 8.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minPolarAngle = 0.08;
    controls.maxPolarAngle = 1.24;
    controls.minDistance = 4.8;
    controls.maxDistance = 20;

    // Warm royal lounge lighting rig
    scene.add(new THREE.HemisphereLight('#FFF3D1', '#0B2B1F', 0.9));

    const keyLight = new THREE.DirectionalLight('#FFEFC8', 1.65);
    keyLight.position.set(4, 12, 6);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#54D1A1', 0.55);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    // Subtle warm chandelier overhead glow
    const overhead = new THREE.PointLight('#FFE29A', 18, 22, 2);
    overhead.position.set(0, 6.2, 0);
    scene.add(overhead);

    // On-demand render scheduler with software-GL pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let animTarget: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        if (animTarget) {
          camera.position.lerp(animTarget.pos, isSoftwareGl ? 1 : 0.14);
          controls.target.lerp(animTarget.target, isSoftwareGl ? 1 : 0.14);
          if (camera.position.distanceTo(animTarget.pos) < 0.04) {
            camera.position.copy(animTarget.pos);
            controls.target.copy(animTarget.target);
            animTarget = null;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', () => {
      if (!animTarget) requestRender();
    });
    controls.addEventListener('start', () => {
      animTarget = null;
    });

    // Procedural shared textures
    const feltTex = createFeltTexture();
    const woodTex = createMahoganyTexture();

    // Composite 3D Table Group
    const tableGroup = new THREE.Group();

    // Playing felt surface
    const feltGeo = new THREE.BoxGeometry(12.2, 0.28, 7.6);
    const feltMat = new THREE.MeshStandardMaterial({
      map: feltTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const feltMesh = new THREE.Mesh(feltGeo, feltMat);
    feltMesh.position.y = -0.14;
    feltMesh.receiveShadow = true;
    tableGroup.add(feltMesh);

    // Carved pine wooden rails (4 sides)
    const railMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.42,
      metalness: 0.08,
    });
    const railH = 0.56;
    const railT = 0.68;

    const northRail = new THREE.Mesh(new THREE.BoxGeometry(12.2 + railT * 2, railH, railT), railMat);
    northRail.position.set(0, 0.08, -(3.8 + railT / 2));
    northRail.castShadow = true;
    northRail.receiveShadow = true;
    tableGroup.add(northRail);

    const southRail = northRail.clone();
    southRail.position.z = 3.8 + railT / 2;
    tableGroup.add(southRail);

    const westRail = new THREE.Mesh(new THREE.BoxGeometry(railT, railH, 7.6), railMat);
    westRail.position.set(-(6.1 + railT / 2), 0.08, 0);
    westRail.castShadow = true;
    westRail.receiveShadow = true;
    tableGroup.add(westRail);

    const eastRail = westRail.clone();
    eastRail.position.x = 6.1 + railT / 2;
    tableGroup.add(eastRail);

    // Antique brass corner brackets & trim strips
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      metalness: 0.84,
      roughness: 0.26,
    });
    const cornerGeo = new THREE.CylinderGeometry(0.46, 0.46, railH + 0.04, 16);
    const corners: [number, number][] = [
      [-(6.1 + railT / 2), -(3.8 + railT / 2)],
      [6.1 + railT / 2, -(3.8 + railT / 2)],
      [-(6.1 + railT / 2), 3.8 + railT / 2],
      [6.1 + railT / 2, 3.8 + railT / 2],
    ];
    for (const [cx, cz] of corners) {
      const cap = new THREE.Mesh(cornerGeo, brassMat);
      cap.position.set(cx, 0.09, cz);
      cap.castShadow = true;
      tableGroup.add(cap);
    }

    // Table pedestal base so low-angle orbiting looks grounded
    const apron = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.5, 7.0), railMat);
    apron.position.y = -1.03;
    tableGroup.add(apron);

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.2, 48),
      new THREE.MeshStandardMaterial({
        color: '#0B1F17',
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    floorMesh.position.y = -1.9;
    floorMesh.receiveShadow = true;
    tableGroup.add(floorMesh);

    // Subtle brass active seat indicator ring
    const activeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 32),
      new THREE.MeshBasicMaterial({
        color: '#F3E2AB',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    activeRing.rotation.x = -Math.PI / 2;
    activeRing.visible = false;
    activeRing.position.y = 0.015;
    tableGroup.add(activeRing);

    scene.add(tableGroup);

    // Dynamic groups for domino chain & slanted wooden player racks
    const tilesGroup = new THREE.Group();
    scene.add(tilesGroup);

    const racksGroup = new THREE.Group();
    scene.add(racksGroup);

    // Shared geometries
    const tileBoxGeo = new THREE.BoxGeometry(TILE_LONG, TILE_H, TILE_SHORT);
    const rackBackGeo = new THREE.BoxGeometry(0.32, 0.56, 0.12);

    const tileTextures = new Map<string, THREE.CanvasTexture>();

    sceneRefs.current = {
      tilesGroup,
      racksGroup,
      activeRing,
      requestRender,
      tileTextures,
      tileBoxGeo,
      rackBackGeo,
      themeKey: theme,
    };

    const setPreset = (preset: CameraPreset) => {
      if (preset === 'top') {
        animTarget = { pos: new THREE.Vector3(0, 12.6, 0.6), target: new THREE.Vector3(0, 0, 0) };
      } else if (preset === 'low') {
        animTarget = { pos: new THREE.Vector3(0, 3.2, 8.8), target: new THREE.Vector3(0, 0.1, -0.3) };
      } else {
        animTarget = { pos: new THREE.Vector3(0, 8.6, 8.2), target: new THREE.Vector3(0, 0, 0) };
      }
      requestRender();
    };

    cameraApiRef.current = {
      setPreset,
      reset: () => setPreset('angle'),
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      window.clearTimeout(frameId);
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      envTex.dispose();
      feltTex.dispose();
      woodTex.dispose();
      tileTextures.forEach((t) => t.dispose());
      tileTextures.clear();
      tileBoxGeo.dispose();
      rackBackGeo.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
      sceneRefs.current = null;
      cameraApiRef.current = null;
    };
  }, []);

  // Sync domino board chain, player slanted racks & active turn ring whenever props change
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const { tilesGroup, racksGroup, activeRing, tileTextures, tileBoxGeo, rackBackGeo, requestRender } = refs;

    // Clear previous tile meshes (keep shared geometry & cached textures)
    while (tilesGroup.children.length > 0) {
      const child = tilesGroup.children[0] as THREE.Mesh;
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else if (child.material) {
        (child.material as THREE.Material).dispose();
      }
      tilesGroup.remove(child);
    }

    const sideColor = theme === 'obsidian' ? '#171918' : '#D9CFB3';
    const bottomColor = theme === 'obsidian' ? '#0D0F0E' : '#BFB292';

    const placed = computeBoardLayout3D(board);
    for (const p of placed) {
      // Orient face texture cleanly: leftValue on left half of canvas
      const key = `${theme}:${p.tile.left}-${p.tile.right}`;
      let faceTex = tileTextures.get(key);
      if (!faceTex) {
        faceTex = createTileFaceTexture(p.tile.left, p.tile.right, theme);
        tileTextures.set(key, faceTex);
      }

      const sideMat = new THREE.MeshStandardMaterial({
        color: sideColor,
        roughness: 0.35,
        metalness: theme === 'obsidian' ? 0.25 : 0.04,
      });
      const topMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.26,
        metalness: theme === 'obsidian' ? 0.18 : 0.02,
      });
      const botMat = new THREE.MeshStandardMaterial({
        color: bottomColor,
        roughness: 0.5,
        metalness: 0.04,
      });

      // BoxGeometry material order: +x, -x, +y (top), -y (bottom), +z, -z
      const mesh = new THREE.Mesh(tileBoxGeo, [
        sideMat,
        sideMat,
        topMat,
        botMat,
        sideMat,
        sideMat,
      ]);
      mesh.position.set(p.cx, TILE_H / 2 + 0.002, p.cz);

      // Rotate doubles perpendicular to horizontal flow; flip wrapped rows 180°
      if (p.isDouble) {
        mesh.rotation.y = Math.PI / 2;
      } else if (p.flip) {
        mesh.rotation.y = Math.PI;
      }

      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tilesGroup.add(mesh);
    }

    // Update slanted walnut wooden racks + face-down opponent dominoes around all 4 edges
    while (racksGroup.children.length > 0) {
      const grp = racksGroup.children[0];
      grp.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          if (node.geometry !== rackBackGeo) {
            node.geometry.dispose();
          }
          if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
          else node.material?.dispose();
        }
      });
      racksGroup.remove(grp);
    }

    const rackWoodMat = new THREE.MeshStandardMaterial({
      color: '#C99A5B',
      roughness: 0.46,
      metalness: 0.04,
    });
    const backColor = theme === 'obsidian' ? '#1C1F1D' : '#EDE4CE';

    const buildRack = (
      x: number,
      z: number,
      rotY: number,
      count: number
    ) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;

      const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 0.54), rackWoodMat.clone());
      base.position.y = 0.11;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      // Slanted back ledge
      const back = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.42, 0.12), rackWoodMat.clone());
      back.position.set(0, 0.26, -0.2);
      back.rotation.x = -0.28;
      back.castShadow = true;
      g.add(back);

      const safeCount = Math.min(Math.max(count, 0), 7);
      const spacing = 0.39;
      const startX = -((safeCount - 1) * spacing) / 2;
      for (let i = 0; i < safeCount; i += 1) {
        const backTile = new THREE.Mesh(
          rackBackGeo,
          new THREE.MeshStandardMaterial({
            color: backColor,
            roughness: 0.28,
            metalness: theme === 'obsidian' ? 0.22 : 0.05,
          })
        );
        backTile.position.set(startX + i * spacing, 0.36, -0.02);
        backTile.rotation.x = -0.28;
        backTile.castShadow = true;
        g.add(backTile);
      }
      racksGroup.add(g);
    };

    // Place racks on all 4 sides facing the center felt
    buildRack(0, -4.18, 0, opponentCounts.top);
    buildRack(-6.45, 0, Math.PI / 2, opponentCounts.left);
    buildRack(6.45, 0, -Math.PI / 2, opponentCounts.right);
    buildRack(0, 4.18, Math.PI, opponentCounts.bottom);

    // Move active glowing brass marker under current seat
    if (activeSeat === 'top') {
      activeRing.visible = true;
      activeRing.position.set(0, 0.015, -3.25);
    } else if (activeSeat === 'left') {
      activeRing.visible = true;
      activeRing.position.set(-5.35, 0.015, 0);
    } else if (activeSeat === 'right') {
      activeRing.visible = true;
      activeRing.position.set(5.35, 0.015, 0);
    } else if (activeSeat === 'bottom') {
      activeRing.visible = true;
      activeRing.position.set(0, 0.015, 3.25);
    } else {
      activeRing.visible = false;
    }

    requestRender();
  }, [board, theme, opponentCounts.top, opponentCounts.left, opponentCounts.right, opponentCounts.bottom, activeSeat]);

  return (
    <div className="relative w-full h-full min-h-[220px] select-none overflow-hidden rounded-[10px] sm:rounded-[14px] bg-[#071B14]">
      <div
        ref={containerRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        aria-label="Mesa de dominó en 3D con cámara libre. Arrastra para girar y pellizca o usa la rueda para acercar."
      />

      {/* Camera Preset Controls */}
      <div className="pointer-events-auto absolute top-2 right-2 flex items-center gap-1 bg-[#081510]/85 backdrop-blur-sm border border-[#D4AF37]/30 rounded-lg p-1">
        <button
          type="button"
          onClick={() => cameraApiRef.current?.setPreset('top')}
          className="min-h-[28px] px-2 rounded text-[10px] font-semibold text-[#F3E2AB] hover:bg-[#12382A] inline-flex items-center gap-1 cursor-pointer"
          title="Vista superior"
        >
          <ArrowDown className="w-3 h-3 text-[#D4AF37]" />
          <span className="hidden sm:inline">Cénit</span>
        </button>
        <button
          type="button"
          onClick={() => cameraApiRef.current?.setPreset('angle')}
          className="min-h-[28px] px-2 rounded text-[10px] font-semibold text-[#F3E2AB] hover:bg-[#12382A] inline-flex items-center gap-1 cursor-pointer"
          title="Vista 3D inclinada"
        >
          <Compass className="w-3 h-3 text-[#D4AF37]" />
          <span className="hidden sm:inline">Ángulo</span>
        </button>
        <button
          type="button"
          onClick={() => cameraApiRef.current?.setPreset('low')}
          className="min-h-[28px] px-2 rounded text-[10px] font-semibold text-[#F3E2AB] hover:bg-[#12382A] inline-flex items-center gap-1 cursor-pointer"
          title="Vista baja cinematográfica"
        >
          <Eye className="w-3 h-3 text-[#D4AF37]" />
          <span className="hidden sm:inline">Baja</span>
        </button>
        <button
          type="button"
          onClick={() => cameraApiRef.current?.reset()}
          className="min-h-[28px] w-7 rounded text-[#CFCBC0] hover:text-[#F3E2AB] hover:bg-[#12382A] inline-flex items-center justify-center cursor-pointer"
          title="Centrar cámara"
          aria-label="Centrar cámara 3D"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Subtle Orbit Hint */}
      <div className="pointer-events-none absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-[#081510]/80 border border-white/10 text-[10px] text-[#CFCBC0]">
        Arrastra para girar 360° · Rueda o pellizco para zoom
      </div>
    </div>
  );
}
