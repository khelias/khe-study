/**
 * The WebGL night sky (ADR-0007): the only module that imports three.js or
 * the full star catalogue, so both stay in this lazy chunk. It draws what
 * `astro.ts` describes and owns no camera of its own.
 */
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  LinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from 'three';
import catalog from './data/catalog.json';
import milkyWayUrl from './data/milkyway.png?url';
import { bvToRgb, cameraBasis, equatorialVector, magToSize, skyMatrix, type Camera } from './astro';

/** Stars larger than life, as in the pictures round them. */
const STAR_SCALE = 1.35;
const STAR_RADIUS = 700;
const MILKY_WAY_RADIUS = 800;
const DOME_RADIUS = 900;

const STAR_VERTEX = /* glsl */ `
  attribute float size;
  attribute float phase;
  attribute vec3 color;
  uniform float uScale;
  uniform float uTime;
  uniform float uTwinkle;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec3 dir = normalize(world.xyz);
    float up = dir.y;
    float low = 1.0 - smoothstep(0.0, 0.5, up);
    float twinkle = 1.0 + uTwinkle * (0.12 + 0.3 * low) * sin(uTime * (2.0 + phase) + phase * 17.0);
    vColor = color;
    vFade = smoothstep(-0.02, 0.06, up);
    gl_PointSize = size * uScale * twinkle;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float r = length(gl_PointCoord - vec2(0.5));
    float core = smoothstep(0.5, 0.0, r);
    float a = core * core * vFade;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.6 + 0.6 * core), a);
  }
`;

const MILKY_WAY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  varying float vUp;
  void main() {
    vDir = normalize(position);
    vUp = normalize((modelMatrix * vec4(position, 1.0)).xyz).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MILKY_WAY_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uStrength;
  varying vec3 vDir;
  varying float vUp;
  const float PI = 3.141592653589793;
  void main() {
    float ra = atan(vDir.y, vDir.x);
    float dec = asin(clamp(vDir.z, -1.0, 1.0));
    vec2 uv = vec2(ra / (2.0 * PI) + 0.5, dec / PI + 0.5);
    float v = texture2D(uMap, uv).r;
    float fade = smoothstep(0.0, 0.25, vUp);
    gl_FragColor = vec4(vec3(0.62, 0.68, 0.82) * v * uStrength * fade, 1.0);
  }
`;

const DOME_VERTEX = /* glsl */ `
  varying float vUp;
  void main() {
    vUp = normalize(position).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DOME_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  varying float vUp;
  void main() {
    float u = clamp(vUp, 0.0, 1.0);
    vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.25, u));
    c = mix(c, uZenith, smoothstep(0.25, 0.9, u));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** A colour as it is written, since the shaders put it on the screen unchanged. */
const asWritten = (hex: string): Color => new Color().setStyle(hex, LinearSRGBColorSpace);

export interface SkyRenderer {
  setSize(width: number, height: number, pixelRatio: number): void;
  /** `middle` is where on the canvas the camera looks, in pixels from the top. */
  render(camera: Camera, sceneUtc: number, timeSec: number, middle: number): void;
  setReducedMotion(reduced: boolean): void;
  dispose(): void;
}

class ThreeSkyRenderer implements SkyRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(60, 1, 0.1, 2000);
  private readonly sky = new Scene();
  private readonly starMaterial: ShaderMaterial;
  private readonly milkyWayMaterial: ShaderMaterial;
  private readonly disposables: { dispose(): void }[] = [];
  private texture: Texture | null = null;
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  private readonly domeMaterial: ShaderMaterial;
  private disposed = false;
  /** What the projection was last made for. */
  private view = '';
  private readonly basis = new Matrix4();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly back = new Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, powerPreference: 'low-power' });
    this.renderer.setClearColor(new Color('#0d1e4e'));
    this.sky.matrixAutoUpdate = false;
    this.scene.add(this.sky);

    const dome = new SphereGeometry(DOME_RADIUS, 32, 16);
    this.domeMaterial = new ShaderMaterial({
      vertexShader: DOME_VERTEX,
      fragmentShader: DOME_FRAGMENT,
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: asWritten('#0d1e4e') },
        uMid: { value: asWritten('#183e80') },
        uHorizon: { value: asWritten('#4a86b2') },
      },
    });
    this.scene.add(new Mesh(dome, this.domeMaterial));
    this.disposables.push(dome, this.domeMaterial);

    const mwGeometry = new SphereGeometry(MILKY_WAY_RADIUS, 64, 32);
    this.milkyWayMaterial = new ShaderMaterial({
      vertexShader: MILKY_WAY_VERTEX,
      fragmentShader: MILKY_WAY_FRAGMENT,
      side: BackSide,
      depthWrite: false,
      transparent: true,
      blending: AdditiveBlending,
      uniforms: { uMap: { value: null }, uStrength: { value: 0 } },
    });
    this.sky.add(new Mesh(mwGeometry, this.milkyWayMaterial));
    this.disposables.push(mwGeometry, this.milkyWayMaterial);
    new TextureLoader().load(milkyWayUrl, (texture) => {
      if (this.disposed) {
        texture.dispose();
        return;
      }
      texture.minFilter = LinearFilter;
      texture.generateMipmaps = false;
      this.texture = texture;
      this.milkyWayMaterial.uniforms.uMap!.value = texture;
      this.milkyWayMaterial.uniforms.uStrength!.value = 0.32;
    });

    const rows = catalog as unknown as [number, number, number, number, number][];
    const positions = new Float32Array(rows.length * 3);
    const colors = new Float32Array(rows.length * 3);
    const sizes = new Float32Array(rows.length);
    const phases = new Float32Array(rows.length);
    rows.forEach(([, ra, dec, mag, bv], i) => {
      const v = equatorialVector(ra, dec);
      positions.set([v[0] * STAR_RADIUS, v[1] * STAR_RADIUS, v[2] * STAR_RADIUS], i * 3);
      colors.set(bvToRgb(bv), i * 3);
      sizes[i] = magToSize(mag);
      phases[i] = (i * 0.618) % 1;
    });
    const starGeometry = new BufferGeometry();
    starGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    starGeometry.setAttribute('color', new BufferAttribute(colors, 3));
    starGeometry.setAttribute('size', new BufferAttribute(sizes, 1));
    starGeometry.setAttribute('phase', new BufferAttribute(phases, 1));
    this.starMaterial = new ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uScale: { value: 1 },
        uTime: { value: 0 },
        uTwinkle: { value: 1 },
      },
    });
    const stars = new Points(starGeometry, this.starMaterial);
    stars.frustumCulled = false;
    this.sky.add(stars);
    this.disposables.push(starGeometry, this.starMaterial);
  }

  setSize(width: number, height: number, pixelRatio: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.pixelRatio = pixelRatio;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
  }

  setReducedMotion(reduced: boolean): void {
    this.starMaterial.uniforms.uTwinkle!.value = reduced ? 0 : 1;
  }

  render(camera: Camera, sceneUtc: number, timeSec: number, middle: number): void {
    const m = skyMatrix(sceneUtc);
    this.sky.matrix.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
    this.sky.matrixWorldNeedsUpdate = true;

    const { right, up, forward } = cameraBasis(camera);
    this.basis.makeBasis(
      this.right.set(...right),
      this.up.set(...up),
      this.back.set(-forward[0], -forward[1], -forward[2]),
    );
    this.camera.quaternion.setFromRotationMatrix(this.basis);
    const view = `${camera.fov} ${middle} ${this.width} ${this.height}`;
    if (this.view !== view) {
      this.view = view;
      this.camera.fov = camera.fov;
      const { width, height } = this;
      this.camera.setViewOffset(width, height, 0, height / 2 - middle, width, height);
    }

    this.starMaterial.uniforms.uScale!.value =
      STAR_SCALE * this.pixelRatio * Math.min(1.8, Math.sqrt(60 / camera.fov));
    this.starMaterial.uniforms.uTime!.value = timeSec;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.disposed = true;
    for (const d of this.disposables) d.dispose();
    this.texture?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** A renderer on the canvas, or null when WebGL is not available. */
export function createSkyRenderer(canvas: HTMLCanvasElement): SkyRenderer | null {
  try {
    return new ThreeSkyRenderer(canvas);
  } catch {
    return null;
  }
}
