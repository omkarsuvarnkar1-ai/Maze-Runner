import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MazeData, Point, PowerUpType } from './types';
import {
  createFloorTexture,
  createWallTexture,
  createRunnerModel,
  createMonsterModel,
  createExitPortal,
  animateRunner,
  animateMonster,
  animateExitPortal,
  createFruitModel,
  animateFruit,
  createCartoonMushroom,
  createCartoonFlower,
  createCartoonSignpost,
  RunnerEntity,
  MonsterEntity,
  ExitPortalEntity,
  FruitEntity,
} from './proceduralModels';

interface StarParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface DustParticle {
  mesh: THREE.Mesh;
  vy: number;
  life: number;
  maxLife: number;
}

interface ConfettiParticle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  flutterSpeed: number;
  flutterPhase: number;
  life: number;
  maxLife: number;
}

// Module-scope temporary math vectors to prevent GC allocations in tick loop
const _tempVec3A = new THREE.Vector3();
const _tempVec3B = new THREE.Vector3();
const _dummyMatrix = new THREE.Matrix4();
const _dummyColor = new THREE.Color();

export class MazeThreeScene {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private container: HTMLElement;

  // Key Lights
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private ambientLight: THREE.AmbientLight;
  public playerPointLight: THREE.PointLight;

  // Scene entities
  public runner: RunnerEntity | null = null;
  public monster: MonsterEntity | null = null;
  public exitPortal: ExitPortalEntity | null = null;
  private wallInstancedMesh: THREE.InstancedMesh | null = null;
  private wallCapInstancedMesh: THREE.InstancedMesh | null = null;
  private floorMesh: THREE.Mesh | null = null;
  private perimeterMesh: THREE.Mesh | null = null;

  // Visual Path overlays
  private hintPointsGroup: THREE.Group;
  private enemyPathPointsGroup: THREE.Group;
  private fruitsGroup: THREE.Group;
  private propsGroup: THREE.Group;
  private particlesGroup: THREE.Group;
  private ambientPollen: THREE.Points | null = null;
  private activeStarParticles: StarParticle[] = [];
  private activeDustParticles: DustParticle[] = [];
  private activeConfettiParticles: ConfettiParticle3D[] = [];
  private winFlashIntensity: number = 0;
  private portalPulseIntensity: number = 0;
  private dustSpawnTimer: number = 0;
  public fruitEntities: Map<string, FruitEntity> = new Map();

  // Camera tracking
  private cameraOffset = new THREE.Vector3(0, 7.8, 6.5);
  private currentCameraPos = new THREE.Vector3(0, 15, 15);
  private currentLookAt = new THREE.Vector3(0, 0, 0);
  private cameraShakeIntensity: number = 0;

  // Materials & Geometries to dispose
  private disposables: (THREE.Material | THREE.BufferGeometry | THREE.Texture)[] = [];

  constructor(container: HTMLElement) {
    this.container = container;

    // 1. Sunny Cartoon Sky & Soft Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x38bdf8); // cheerful sky blue
    this.scene.fog = new THREE.FogExp2(0xcffafe, 0.016); // sunny cartoon haze

    // 2. Camera
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 160);
    this.camera.position.set(0, 18, 18);

    // 3. Renderer with ACESFilmicToneMapping & SRGB
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 4. Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTexture;
    pmremGenerator.dispose();

    // 5. Playful Sunny Cartoon Lighting Rig
    // Cheerful ambient bounce from sunny meadow
    this.ambientLight = new THREE.AmbientLight(0xdcfce7, 0.8);
    this.scene.add(this.ambientLight);

    // Sky blue and meadow green hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x4ade80, 0.85);
    this.scene.add(this.hemiLight);

    // Warm friendly point light following player
    this.playerPointLight = new THREE.PointLight(0xfbbf24, 2.8, 9.5, 1.8);
    this.playerPointLight.castShadow = true;
    this.playerPointLight.shadow.mapSize.width = 1024;
    this.playerPointLight.shadow.mapSize.height = 1024;
    this.playerPointLight.shadow.camera.near = 0.2;
    this.playerPointLight.shadow.camera.far = 11;
    this.playerPointLight.shadow.bias = -0.0015;
    this.playerPointLight.shadow.normalBias = 0.04;
    this.playerPointLight.shadow.radius = 3.5;
    this.scene.add(this.playerPointLight);

    // Sunny Golden Afternoon Key Light
    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    this.dirLight.position.set(16, 32, 22);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 100;
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.normalBias = 0.02;

    const shadowD = 25;
    this.dirLight.shadow.camera.left = -shadowD;
    this.dirLight.shadow.camera.right = shadowD;
    this.dirLight.shadow.camera.top = shadowD;
    this.dirLight.shadow.camera.bottom = -shadowD;
    this.scene.add(this.dirLight);

    // Cheerful warm cyan rim light
    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-20, 15, -20);
    this.scene.add(rimLight);

    // Groups for Hint, Enemy A* routes, fruits, and props
    this.hintPointsGroup = new THREE.Group();
    this.scene.add(this.hintPointsGroup);

    this.enemyPathPointsGroup = new THREE.Group();
    this.scene.add(this.enemyPathPointsGroup);

    this.fruitsGroup = new THREE.Group();
    this.scene.add(this.fruitsGroup);

    this.propsGroup = new THREE.Group();
    this.scene.add(this.propsGroup);

    this.particlesGroup = new THREE.Group();
    this.scene.add(this.particlesGroup);

    // Resize listener
    window.addEventListener('resize', this.onResize);
  }

  public onResize = () => {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  /**
   * Builds the 3D maze environment from MazeData
   */
  public buildMaze(maze: MazeData) {
    this.clearMaze();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // 1. Floor Pavers
    const floorTexture = createFloorTexture();
    floorTexture.anisotropy = maxAniso;
    floorTexture.repeat.set(maze.width / 2, maze.height / 2);
    this.disposables.push(floorTexture);

    const floorGeo = new THREE.PlaneGeometry(maze.width * 2, maze.height * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.65,
      metalness: 0.15,
    });
    this.disposables.push(floorGeo, floorMat);

    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.set(maze.width / 2, 0, maze.height / 2);
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // 2. Outer Natural Perimeter Terrain (so maze never floats in empty void)
    const perimGeo = new THREE.PlaneGeometry(maze.width * 8, maze.height * 8);
    const perimMat = new THREE.MeshStandardMaterial({
      color: 0x060b17,
      roughness: 0.9,
    });
    this.disposables.push(perimGeo, perimMat);
    this.perimeterMesh = new THREE.Mesh(perimGeo, perimMat);
    this.perimeterMesh.rotation.x = -Math.PI / 2;
    this.perimeterMesh.position.set(maze.width / 2, -0.05, maze.height / 2);
    this.perimeterMesh.receiveShadow = true;
    this.scene.add(this.perimeterMesh);

    // 3. Count walls to allocate InstancedMesh
    let wallCount = 0;
    for (let z = 0; z < maze.height; z++) {
      for (let x = 0; x < maze.width; x++) {
        if (maze.grid[z][x] === 0) {
          wallCount++;
        }
      }
    }

    // Wall Texture
    const wallTexture = createWallTexture();
    wallTexture.anisotropy = maxAniso;
    wallTexture.repeat.set(1, 1);
    this.disposables.push(wallTexture);

    const wallHeight = 2.4;
    const wallGeo = new THREE.BoxGeometry(1.0, wallHeight, 1.0);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTexture,
      roughness: 0.55,
      metalness: 0.1,
    });
    this.disposables.push(wallGeo, wallMat);

    this.wallInstancedMesh = new THREE.InstancedMesh(wallGeo, wallMat, wallCount);
    this.wallInstancedMesh.castShadow = true;
    this.wallInstancedMesh.receiveShadow = true;

    // Decorative wall cap (crenelations / beveled top stone)
    const capGeo = new THREE.BoxGeometry(1.08, 0.22, 1.08);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.35,
      metalness: 0.2,
    });
    this.disposables.push(capGeo, capMat);
    this.wallCapInstancedMesh = new THREE.InstancedMesh(capGeo, capMat, wallCount);
    this.wallCapInstancedMesh.castShadow = true;
    this.wallCapInstancedMesh.receiveShadow = true;

    let instanceIdx = 0;
    for (let z = 0; z < maze.height; z++) {
      for (let x = 0; x < maze.width; x++) {
        if (maze.grid[z][x] === 0) {
          // Wall body
          _dummyMatrix.makeTranslation(x + 0.5, wallHeight / 2, z + 0.5);
          this.wallInstancedMesh.setMatrixAt(instanceIdx, _dummyMatrix);

          // Wall top cap
          _dummyMatrix.makeTranslation(x + 0.5, wallHeight + 0.11, z + 0.5);
          this.wallCapInstancedMesh.setMatrixAt(instanceIdx, _dummyMatrix);

          // Subtle variation in cap tone
          const tint = 0.9 + Math.random() * 0.2;
          _dummyColor.setRGB(0.01 * tint, 0.52 * tint, 0.78 * tint);
          this.wallCapInstancedMesh.setColorAt(instanceIdx, _dummyColor);

          instanceIdx++;
        }
      }
    }

    this.wallInstancedMesh.instanceMatrix.needsUpdate = true;
    this.wallCapInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.wallCapInstancedMesh.instanceColor) {
      this.wallCapInstancedMesh.instanceColor.needsUpdate = true;
    }

    this.scene.add(this.wallInstancedMesh);
    this.scene.add(this.wallCapInstancedMesh);

    // 4. Runner Entity
    this.runner = createRunnerModel();
    this.runner.group.position.set(maze.start.x + 0.5, 0, maze.start.z + 0.5);
    this.scene.add(this.runner.group);

    // 5. Monster Entity
    this.monster = createMonsterModel();
    this.monster.group.position.set(maze.enemyStart.x + 0.5, 0, maze.enemyStart.z + 0.5);
    this.scene.add(this.monster.group);

    // 6. Exit Portal Entity
    this.exitPortal = createExitPortal();
    this.exitPortal.group.position.set(maze.exit.x + 0.5, 0, maze.exit.z + 0.5);
    this.scene.add(this.exitPortal.group);

    // 7. Collectible Fruits & Super Power-Ups
    maze.fruits.forEach((item) => {
      if (!item.collected) {
        const fruit = createFruitModel(item);
        this.fruitEntities.set(item.id, fruit);
        this.fruitsGroup.add(fruit.group);
      }
    });

    // Initialize camera position near player
    this.currentCameraPos.set(
      maze.start.x + 0.5 + this.cameraOffset.x,
      this.cameraOffset.y,
      maze.start.z + 0.5 + this.cameraOffset.z
    );
    this.currentLookAt.set(maze.start.x + 0.5, 0.8, maze.start.z + 0.5);
    this.camera.position.copy(this.currentCameraPos);
    this.camera.lookAt(this.currentLookAt);

    // 8. Whimsical Miniature World Props (Flowers, Mushrooms, Signs tucked against walls)
    for (let z = 1; z < maze.height - 1; z++) {
      for (let x = 1; x < maze.width - 1; x++) {
        if (maze.grid[z][x] === 1) {
          if ((x === maze.start.x && z === maze.start.z) || (x === maze.exit.x && z === maze.exit.z)) {
            continue;
          }
          const hash = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
          const rand = hash - Math.floor(hash);

          const leftWall = maze.grid[z][x - 1] === 0;
          const rightWall = maze.grid[z][x + 1] === 0;
          const topWall = maze.grid[z - 1][x] === 0;
          const bottomWall = maze.grid[z + 1][x] === 0;

          if (rand < 0.24 && (leftWall || rightWall || topWall || bottomWall)) {
            let px = x + 0.5;
            let pz = z + 0.5;
            if (leftWall) px -= 0.35;
            else if (rightWall) px += 0.35;
            if (topWall) pz -= 0.35;
            else if (bottomWall) pz += 0.35;

            if (rand < 0.12) {
              const mushroom = createCartoonMushroom();
              mushroom.position.set(px, 0, pz);
              mushroom.scale.setScalar(0.75 + rand * 0.4);
              mushroom.rotation.y = rand * Math.PI * 2;
              this.propsGroup.add(mushroom);
            } else {
              const flowerColor = rand > 0.18 ? 0xfacc15 : rand > 0.15 ? 0xf43f5e : 0x38bdf8;
              const flower = createCartoonFlower(flowerColor);
              flower.position.set(px, 0, pz);
              flower.scale.setScalar(0.8 + rand * 0.3);
              this.propsGroup.add(flower);
            }
          } else if (rand > 0.94 && (leftWall || rightWall)) {
            const angle = Math.atan2(maze.exit.z - z, maze.exit.x - x);
            const sign = createCartoonSignpost(angle);
            sign.position.set(leftWall ? x + 0.16 : x + 0.84, 0, z + 0.5);
            sign.scale.setScalar(0.7);
            this.propsGroup.add(sign);
          }
        }
      }
    }

    // 9. Ambient floating sunny pollen / sparkles in maze air
    const pollenCount = Math.min(100, maze.width * 4);
    const pollenGeo = new THREE.BufferGeometry();
    const pollenPos = new Float32Array(pollenCount * 3);
    for (let i = 0; i < pollenCount; i++) {
      pollenPos[i * 3] = Math.random() * maze.width;
      pollenPos[i * 3 + 1] = 0.4 + Math.random() * 2.2;
      pollenPos[i * 3 + 2] = Math.random() * maze.height;
    }
    pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
    const pollenMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.08,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    this.disposables.push(pollenGeo, pollenMat);
    this.ambientPollen = new THREE.Points(pollenGeo, pollenMat);
    this.scene.add(this.ambientPollen);

    // Adjust shadow bounds to maze center
    this.dirLight.position.set(maze.width / 2 + 10, 32, maze.height / 2 + 15);
    this.dirLight.target.position.set(maze.width / 2, 0, maze.height / 2);
    this.scene.add(this.dirLight.target);
  }

  /**
   * Triggers visual collection animation for a fruit item
   */
  public collectFruit(fruitId: string) {
    const fruit = this.fruitEntities.get(fruitId);
    if (fruit && !fruit.isCollected) {
      fruit.isCollected = true;
      this.triggerCameraShake(0.14);
      this.spawnFruitCollectionSparkles(
        fruit.group.position.x,
        fruit.group.position.y + 0.35,
        fruit.group.position.z,
        fruit.item.isPowerUp
      );
    }
  }

  public spawnFruitCollectionSparkles(x: number, y: number, z: number, isPowerUp: boolean) {
    const count = isPowerUp ? 16 : 9;
    const colors = isPowerUp ? [0xfacc15, 0x38bdf8, 0xf472b6, 0xffffff] : [0xfacc15, 0xf97316, 0xffffff];
    const starGeo = new THREE.OctahedronGeometry(isPowerUp ? 0.09 : 0.065, 0);

    for (let i = 0; i < count; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.MeshBasicMaterial({ color: col });
      const mesh = new THREE.Mesh(starGeo, mat);
      mesh.position.set(x, y, z);
      this.particlesGroup.add(mesh);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = (isPowerUp ? 2.8 : 2.0) + Math.random() * 1.2;
      const vy = (isPowerUp ? 3.0 : 2.2) + Math.random() * 1.5;

      this.activeStarParticles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.2,
      });
    }
  }

  public spawnDustPuff(x: number, z: number) {
    const dustGeo = new THREE.SphereGeometry(0.08, 6, 6);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
    });
    const mesh = new THREE.Mesh(dustGeo, dustMat);
    mesh.position.set(x + (Math.random() - 0.5) * 0.15, 0.08, z + (Math.random() - 0.5) * 0.15);
    this.particlesGroup.add(mesh);

    this.activeDustParticles.push({
      mesh,
      vy: 0.4 + Math.random() * 0.3,
      life: 0,
      maxLife: 0.35,
    });
  }

  /**
   * Spawns a localized 3D burst of celebratory confetti particles right at the portal coordinates.
   * Features dynamic ribbons, squares, and star diamonds with physics, air flutter, and 3D tumbling.
   */
  public spawnPortalConfettiBurst(x: number, z: number) {
    const confettiCount = 140;
    const colors = [
      0xfacc15, // Golden yellow
      0xf43f5e, // Hot neon pink
      0x06b6d4, // Cyan blue
      0x10b981, // Emerald green
      0xa855f7, // Royal purple
      0xf97316, // Tangy orange
      0x38bdf8, // Sky blue
      0xffffff, // White glint
      0xffe600, // Sunburst gold
    ];

    const stripGeo = new THREE.PlaneGeometry(0.12, 0.05);
    const squareGeo = new THREE.PlaneGeometry(0.08, 0.08);
    const diamondGeo = new THREE.OctahedronGeometry(0.065, 0);

    for (let i = 0; i < confettiCount; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
      });

      const shapeType = i % 3;
      const geo = shapeType === 0 ? stripGeo : shapeType === 1 ? squareGeo : diamondGeo;
      const mesh = new THREE.Mesh(geo, mat);

      // Erupt from slightly above the portal plinth
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.45,
        1.05 + (Math.random() - 0.5) * 0.35,
        z + (Math.random() - 0.5) * 0.45
      );
      this.particlesGroup.add(mesh);

      // Dynamic 3D fountain velocity
      const angle = (i / confettiCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spread = 1.3 + Math.random() * 3.5;
      const vx = Math.cos(angle) * spread;
      const vy = 5.2 + Math.random() * 5.2; // Rocket upward above walls
      const vz = Math.sin(angle) * spread;

      this.activeConfettiParticles.push({
        mesh,
        vx,
        vy,
        vz,
        rx: (Math.random() - 0.5) * 16,
        ry: (Math.random() - 0.5) * 16,
        rz: (Math.random() - 0.5) * 16,
        flutterSpeed: 8 + Math.random() * 8,
        flutterPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 2.8 + Math.random() * 1.0,
      });
    }
  }

  /**
   * Triggers the dynamic Level Win visual sequence:
   * 1. High-intensity light flare from the portal
   * 2. Overexposed screen bloom that rapidly decays
   * 3. Localized 3D confetti burst erupting directly from the portal coordinates
   * 4. Camera celebration impulse
   */
  public triggerPortalWinEffect(x: number, z: number) {
    this.winFlashIntensity = 1.0;
    this.portalPulseIntensity = 1.0;
    this.spawnPortalConfettiBurst(x, z);
    this.triggerCameraShake(0.32, { x, y: 1.0, z });

    if (this.exitPortal) {
      this.exitPortal.light.intensity = 18.0;
      this.exitPortal.light.distance = 18.0;
    }
  }

  /**
   * Projects a 3D world coordinate into normalized [0, 1] viewport screen percentages.
   */
  public getScreenCoordinates(worldX: number, worldY: number, worldZ: number): { x: number; y: number } {
    _tempVec3A.set(worldX, worldY, worldZ);
    _tempVec3A.project(this.camera);

    // Map from NDC (-1 to 1) to screen space percentage (0 to 1)
    const normX = (_tempVec3A.x + 1) * 0.5;
    const normY = (-_tempVec3A.y + 1) * 0.5;

    return {
      x: THREE.MathUtils.clamp(normX, 0.08, 0.92),
      y: THREE.MathUtils.clamp(normY, 0.08, 0.92),
    };
  }

  /**
   * Updates hint path visual markers (BFS shortest path)
   */
  public updateHintPath(path: Point[], isVisible: boolean) {
    while (this.hintPointsGroup.children.length > 0) {
      const child = this.hintPointsGroup.children.pop()!;
      this.hintPointsGroup.remove(child);
    }

    if (!isVisible || path.length === 0) return;

    const gemGeo = new THREE.OctahedronGeometry(0.18, 0);
    const gemMat = new THREE.MeshBasicMaterial({
      color: 0x10b981, // Emerald green beacon
    });

    path.forEach((pt, i) => {
      // Skip the tile player is already on
      if (i === 0) return;
      const mesh = new THREE.Mesh(gemGeo, gemMat);
      mesh.position.set(pt.x + 0.5, 0.45 + Math.sin(i * 0.4) * 0.1, pt.z + 0.5);
      mesh.scale.set(0.8, 1.2, 0.8);
      this.hintPointsGroup.add(mesh);
    });
  }

  /**
   * Updates enemy A* search path visual markers
   */
  public updateEnemyPath(path: Point[], isVisible: boolean) {
    while (this.enemyPathPointsGroup.children.length > 0) {
      const child = this.enemyPathPointsGroup.children.pop()!;
      this.enemyPathPointsGroup.remove(child);
    }

    if (!isVisible || path.length === 0) return;

    const dotGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xef4444, // Glowing crimson track
    });

    path.forEach((pt, i) => {
      if (i === 0) return;
      const mesh = new THREE.Mesh(dotGeo, dotMat);
      mesh.position.set(pt.x + 0.5, 0.35, pt.z + 0.5);
      this.enemyPathPointsGroup.add(mesh);
    });
  }

  /**
   * Triggers a screen shake effect. Uses camera position and impact source distance to calculate dynamic intensity.
   */
  public triggerCameraShake(
    intensity: number = 0.35,
    sourcePos?: { x: number; y?: number; z: number } | THREE.Vector3
  ) {
    let positionScale = 1.0;
    if (sourcePos) {
      // Calculate 3D distance between camera's current world position and impact origin
      const cam = this.camera.position;
      const dx = cam.x - sourcePos.x;
      const dy = cam.y - (sourcePos.y ?? 0.5);
      const dz = cam.z - sourcePos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Camera position scaling: closer impacts produce punchier shake; height maintains perspective feel
      const refDist = 10.0;
      const distScale = THREE.MathUtils.clamp(refDist / Math.max(dist, 3.5), 0.6, 1.75);
      const heightScale = THREE.MathUtils.clamp(cam.y / 7.8, 0.75, 1.4);
      positionScale = distScale * heightScale;
    } else {
      // Use camera elevation to ensure consistent viewport displacement
      positionScale = THREE.MathUtils.clamp(this.camera.position.y / 7.8, 0.75, 1.4);
    }

    const effectiveIntensity = intensity * positionScale;
    this.cameraShakeIntensity = Math.min(1.2, Math.max(this.cameraShakeIntensity, effectiveIntensity));
  }

  /**
   * Frame-by-frame tick
   */
  public render(
    dt: number,
    playerPos: { x: number; z: number; rotation: number; isMoving: boolean },
    enemyPos: { x: number; z: number; rotation: number; isMoving: boolean; isSleeping: boolean },
    gameState: 'TITLE' | 'PLAYING' | 'PAUSED' | 'WIN' | 'GAMEOVER' | 'HOW_TO_PLAY',
    powerUpState: PowerUpType = 'NONE'
  ) {
    // 1. Update entities
    if (this.runner) {
      this.runner.group.position.x = playerPos.x;
      this.runner.group.position.z = playerPos.z;

      // Smooth rotation dampening
      this.runner.group.rotation.y = playerPos.rotation;

      const runnerState = gameState === 'WIN' ? 'WIN' : gameState === 'GAMEOVER' ? 'CAUGHT' : 'NORMAL';
      animateRunner(this.runner, dt, playerPos.isMoving, runnerState);

      // Spawn cartoon dust puffs behind runner when sprinting
      if (playerPos.isMoving && gameState === 'PLAYING') {
        this.dustSpawnTimer += dt;
        if (this.dustSpawnTimer > 0.08) {
          this.dustSpawnTimer = 0;
          this.spawnDustPuff(playerPos.x, playerPos.z);
        }
      }
    }

    // Warm point light follows the player casting soft cinematic dynamic shadows
    const lightFlicker = 1.0 + Math.sin(performance.now() * 0.005) * 0.05;
    this.playerPointLight.position.set(playerPos.x, 1.85, playerPos.z);
    this.playerPointLight.intensity = 3.4 * lightFlicker;

    if (this.monster) {
      this.monster.group.position.x = enemyPos.x;
      this.monster.group.position.z = enemyPos.z;
      this.monster.group.rotation.y = enemyPos.rotation;

      animateMonster(this.monster, dt, enemyPos.isSleeping, enemyPos.isMoving, powerUpState);
    }

    // Animate fruit collectibles with bobbing and dissolve upon pickup
    this.fruitEntities.forEach((fruit, id) => {
      animateFruit(fruit, dt);
      if (fruit.isCollected && fruit.collectAnim >= 1.0) {
        this.fruitsGroup.remove(fruit.group);
        this.fruitEntities.delete(id);
      }
    });

    if (this.exitPortal) {
      animateExitPortal(this.exitPortal, dt);
      if (this.portalPulseIntensity > 0.001) {
        this.portalPulseIntensity = Math.max(0, this.portalPulseIntensity - dt * 1.5);
        this.exitPortal.light.intensity = 3.5 + this.portalPulseIntensity * 14.5;
        const pulseScale = 1.0 + this.portalPulseIntensity * 0.45;
        this.exitPortal.coreStar.scale.setScalar(pulseScale);
        this.exitPortal.haloRing1.scale.setScalar(pulseScale);
        this.exitPortal.haloRing2.scale.setScalar(pulseScale);
      }
    }

    // Dynamic screen-flash exposure bloom
    if (this.winFlashIntensity > 0.001) {
      this.renderer.toneMappingExposure = 1.18 + this.winFlashIntensity * 1.45;
      this.winFlashIntensity = Math.max(0, this.winFlashIntensity - dt * 2.2);
    } else if (this.renderer.toneMappingExposure !== 1.18) {
      this.renderer.toneMappingExposure = 1.18;
    }

    // Animate hint gems floating/rotating
    if (this.hintPointsGroup.children.length > 0) {
      this.hintPointsGroup.children.forEach((child) => {
        child.rotation.y += dt * 3;
      });
    }

    // 2. Animate Star & Dust particles
    for (let i = this.activeStarParticles.length - 1; i >= 0; i--) {
      const p = this.activeStarParticles[i];
      p.life += dt;
      p.vy -= 9.8 * dt; // gravity
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 10;
      const scale = Math.max(0, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);

      if (p.life >= p.maxLife) {
        this.particlesGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach((m) => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
        this.activeStarParticles.splice(i, 1);
      }
    }

    for (let i = this.activeDustParticles.length - 1; i >= 0; i--) {
      const d = this.activeDustParticles[i];
      d.life += dt;
      d.mesh.position.y += d.vy * dt;
      const progress = d.life / d.maxLife;
      const scale = 1.0 + progress * 1.6;
      d.mesh.scale.setScalar(scale);
      (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.45 * (1 - progress));

      if (d.life >= d.maxLife) {
        this.particlesGroup.remove(d.mesh);
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.MeshBasicMaterial).dispose();
        this.activeDustParticles.splice(i, 1);
      }
    }

    // 3. Animate 3D Confetti Particles
    for (let i = this.activeConfettiParticles.length - 1; i >= 0; i--) {
      const c = this.activeConfettiParticles[i];
      c.life += dt;
      // Gravity & air drag
      c.vy -= 6.2 * dt;
      c.vx *= (1 - 0.35 * dt);
      c.vz *= (1 - 0.35 * dt);

      // Horizontal fluttering drift motion
      const flutterOffset = Math.sin(c.life * c.flutterSpeed + c.flutterPhase) * 0.45;
      c.mesh.position.x += (c.vx + flutterOffset) * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += (c.vz + Math.cos(c.life * c.flutterSpeed + c.flutterPhase) * 0.45) * dt;

      // 3D tumbling
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      c.mesh.rotation.z += c.rz * dt;

      // Scale fade-out as life finishes
      if (c.life > c.maxLife * 0.75) {
        const remaining = (c.maxLife - c.life) / (c.maxLife * 0.25);
        c.mesh.scale.setScalar(Math.max(0, remaining));
      }

      if (c.life >= c.maxLife) {
        this.particlesGroup.remove(c.mesh);
        c.mesh.geometry.dispose();
        if (Array.isArray(c.mesh.material)) {
          c.mesh.material.forEach((m) => m.dispose());
        } else {
          c.mesh.material.dispose();
        }
        this.activeConfettiParticles.splice(i, 1);
      }
    }

    // Drift ambient sunny pollen in breeze
    if (this.ambientPollen) {
      const posAttr = this.ambientPollen.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + Math.sin(performance.now() * 0.0012 + i) * 0.002;
        if (y < 0.2) y = 2.4;
        if (y > 2.5) y = 0.3;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // 3. Camera Tracking
    if (gameState === 'TITLE') {
      // Cinematic live-world slow orbit over maze center
      const time = performance.now() * 0.0003;
      const orbitRadius = 14;
      const centerX = playerPos.x || 10;
      const centerZ = playerPos.z || 10;
      this.camera.position.x = centerX + Math.cos(time) * orbitRadius;
      this.camera.position.z = centerZ + Math.sin(time) * orbitRadius;
      this.camera.position.y = 12 + Math.sin(time * 0.5) * 2;
      this.camera.lookAt(centerX, 0.8, centerZ);
    } else if (gameState === 'WIN') {
      // Triumphant victory orbit around runner
      const time = performance.now() * 0.0012;
      const targetX = playerPos.x + Math.cos(time) * 4.5;
      const targetZ = playerPos.z + Math.sin(time) * 4.5;
      THREE.MathUtils.damp(this.camera.position.x, targetX, 4, dt);
      THREE.MathUtils.damp(this.camera.position.z, targetZ, 4, dt);
      this.camera.position.y = 3.5;
      this.camera.lookAt(playerPos.x, 1.2, playerPos.z);
    } else {
      // Smooth dynamic third-person follow
      const targetCamX = playerPos.x + this.cameraOffset.x;
      const targetCamY = this.cameraOffset.y;
      const targetCamZ = playerPos.z + this.cameraOffset.z;

      this.currentCameraPos.x = THREE.MathUtils.damp(this.currentCameraPos.x, targetCamX, 6.0, dt);
      this.currentCameraPos.y = THREE.MathUtils.damp(this.currentCameraPos.y, targetCamY, 6.0, dt);
      this.currentCameraPos.z = THREE.MathUtils.damp(this.currentCameraPos.z, targetCamZ, 6.0, dt);

      // Multi-axis screen shake using camera's position for intensity & perspective
      let shakeOffsetX = 0;
      let shakeOffsetY = 0;
      let shakeOffsetZ = 0;

      if (this.cameraShakeIntensity > 0.003) {
        // Perspective multiplier based on camera height and distance
        const perspectiveScale = Math.max(0.75, this.currentCameraPos.y / 7.8);
        const shakeMagnitude = this.cameraShakeIntensity * perspectiveScale;
        const time = performance.now() * 0.042; // Rapid arcade rumble frequency

        // Harmonic multi-axis vibration with high-frequency noise
        shakeOffsetX = (Math.sin(time * 2.3) * 0.72 + (Math.random() - 0.5) * 0.45) * shakeMagnitude;
        shakeOffsetY = (Math.cos(time * 2.9) * 0.62 + (Math.random() - 0.5) * 0.38) * shakeMagnitude;
        shakeOffsetZ = Math.sin(time * 1.7) * 0.38 * shakeMagnitude;

        // Exponential decay towards 0
        this.cameraShakeIntensity = THREE.MathUtils.damp(this.cameraShakeIntensity, 0, 9.5, dt);
      }

      this.camera.position.set(
        this.currentCameraPos.x + shakeOffsetX,
        this.currentCameraPos.y + shakeOffsetY,
        this.currentCameraPos.z + shakeOffsetZ
      );

      // Smooth look-at centered on player with subtle dynamic shock reflection
      const targetLookAtX = playerPos.x;
      const targetLookAtY = 1.0;
      const targetLookAtZ = playerPos.z;

      this.currentLookAt.x = THREE.MathUtils.damp(this.currentLookAt.x, targetLookAtX, 8.0, dt);
      this.currentLookAt.y = THREE.MathUtils.damp(this.currentLookAt.y, targetLookAtY, 8.0, dt);
      this.currentLookAt.z = THREE.MathUtils.damp(this.currentLookAt.z, targetLookAtZ, 8.0, dt);

      this.camera.lookAt(
        this.currentLookAt.x + shakeOffsetX * 0.25,
        this.currentLookAt.y + shakeOffsetY * 0.25,
        this.currentLookAt.z + shakeOffsetZ * 0.25
      );
    }

    // 4. Render frame
    this.renderer.render(this.scene, this.camera);
  }

  private clearMaze() {
    if (this.wallInstancedMesh) {
      this.scene.remove(this.wallInstancedMesh);
      this.wallInstancedMesh.dispose();
      this.wallInstancedMesh = null;
    }
    if (this.wallCapInstancedMesh) {
      this.scene.remove(this.wallCapInstancedMesh);
      this.wallCapInstancedMesh.dispose();
      this.wallCapInstancedMesh = null;
    }
    if (this.floorMesh) {
      this.scene.remove(this.floorMesh);
      this.floorMesh = null;
    }
    if (this.perimeterMesh) {
      this.scene.remove(this.perimeterMesh);
      this.perimeterMesh = null;
    }
    if (this.runner) {
      this.scene.remove(this.runner.group);
      this.runner = null;
    }
    if (this.monster) {
      this.scene.remove(this.monster.group);
      this.monster = null;
    }
    if (this.exitPortal) {
      this.scene.remove(this.exitPortal.group);
      this.exitPortal = null;
    }
    if (this.fruitsGroup) {
      while (this.fruitsGroup.children.length > 0) {
        const child = this.fruitsGroup.children.pop()!;
        this.fruitsGroup.remove(child);
      }
    }
    if (this.propsGroup) {
      while (this.propsGroup.children.length > 0) {
        const child = this.propsGroup.children.pop()!;
        this.propsGroup.remove(child);
      }
    }
    if (this.particlesGroup) {
      while (this.particlesGroup.children.length > 0) {
        const child = this.particlesGroup.children.pop()!;
        this.particlesGroup.remove(child);
      }
    }
    if (this.ambientPollen) {
      this.scene.remove(this.ambientPollen);
      this.ambientPollen = null;
    }
    this.activeStarParticles = [];
    this.activeDustParticles = [];
    this.activeConfettiParticles = [];
    this.winFlashIntensity = 0;
    this.portalPulseIntensity = 0;
    if (this.renderer) {
      this.renderer.toneMappingExposure = 1.18;
    }
    this.fruitEntities.clear();
  }

  public dispose() {
    window.removeEventListener('resize', this.onResize);
    this.clearMaze();

    this.disposables.forEach((item) => {
      if ('dispose' in item) {
        item.dispose();
      }
    });
    this.disposables = [];

    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}
