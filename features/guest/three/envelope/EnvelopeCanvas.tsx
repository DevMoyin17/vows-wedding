"use client";

/**
 * The 3D invitation envelope (React Three Fiber). Everything here is built in
 * code — the paper panels, the hinged flap, the lace, the wax seal with the
 * couple's monogram, the card, pearls and petals — and coloured by the
 * template's theme (themes.ts). Scene01Entrance3D drives it with GSAP through
 * `partsRef`.
 *
 * Browser only: loaded with next/dynamic({ ssr: false }).
 */
import {
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type RefObject,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { OpeningGeometry, Pt } from "../../lib/openingGeometry";
import { fontFamily } from "../../lib/fonts";
import {
  envelopeDims,
  framing,
  pocketTop,
  portraitPiece,
  FOV,
  WRAP_FLAP_EDGE,
  Z,
  type EnvelopeDims,
  type Framing,
} from "./framing";
import {
  cardTexture,
  flapSprigsTexture,
  floralTexture,
  laceTextures,
  paperTextures,
  petalTexture,
  scriptTexture,
  sealTextures,
  sprigTexture,
  vellumTexture,
  wrapCardTexture,
  type CardWords,
} from "./textures";
import { PROPS } from "./props";
import type { EnvelopeStyle, ResolvedTheme } from "./themes";

const V2 = (x: number, y = x) => new THREE.Vector2(x, y);

/* ================================================================ types === */

export type EnvelopeWords = CardWords & { initials: string };

/** The camera rig GSAP animates. */
export type Rig = { s: number; fx: number; fy: number; oy: number; started: boolean };

type FlapUniforms = {
  uBend: { value: number };
  uDepth: { value: number };
  uLiner: { value: THREE.Color };
  uLinerMetal: { value: number };
  uLinerRough: { value: number };
};

/** Everything Scene01Entrance3D's GSAP timeline moves. */
export type EnvelopeParts = {
  /** which opening: the landscape envelope, the Velvet wrap or a gate */
  kind: EnvelopeStyle["layout"];
  /** the tall full-screen envelope in world units */
  piece: PieceWorld;
  rig: Rig;
  f: Framing;
  d: EnvelopeDims;
  flap: THREE.Group;
  /** a gate's right door (its left door is `flap`) */
  flap2: THREE.Group | null;
  flapU: FlapUniforms;
  seal: { group: THREE.Group; whole: THREE.Mesh; main: THREE.Mesh; chip: THREE.Group };
  flakes: { t: number };
  card: THREE.Group;
  cardY0: number;
  cardYOut: number;
  gloss: { uP: { value: number } };
  /** the satin ribbon band (ribbon closure), released as the bow comes off */
  ribbon: THREE.Mesh | null;
  /** the vellum wrap, lifted away as the envelope opens */
  vellum: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial> | null;
  invalidate: () => void;
};

export type EnvelopeCanvasProps = {
  G: OpeningGeometry;
  layoutKey: "portrait" | "wide";
  theme: ResolvedTheme;
  words: EnvelopeWords;
  idleShift: number;
  partsRef: MutableRefObject<EnvelopeParts | null>;
  onReady?: () => void;
  onSealTap?: () => void;
  playing: boolean;
  /** no idle motion (baking the poster) */
  still?: boolean;
};

declare global {
  interface Window {
    /** where the seal is drawn, as shares of the canvas (scripts/bake-envelopes.mjs) */
    __e3dSeal?: { x: number; y: number; r: number };
    /** dev only: the 3D parts, for scrubbing the opening in the console */
    __e3d?: EnvelopeParts & { gl: THREE.WebGLRenderer; scene: THREE.Scene };
  }
}

const SATIN_LUMA = "/assets/three/satin-luma.webp";
// start fetching the satin as soon as the 3D code arrives, not when <Satin> renders
useLoader.preload(THREE.TextureLoader, SATIN_LUMA);

type Textures = {
  paper: ReturnType<typeof paperTextures>;
  lace: ReturnType<typeof laceTextures> | null;
  seal: ReturnType<typeof sealTextures>;
  card: { map: THREE.Texture; aspect: number };
  petal: THREE.Texture | null;
  /** baby's breath under the bow (Heirloom Lace) */
  sprig: ReturnType<typeof sprigTexture> | null;
  /** the names in script on the flap (Garden Romance) */
  script: ReturnType<typeof scriptTexture> | null;
  /** the Velvet wrap's vellum band and the sprigs printed on its flap */
  vellum: THREE.Texture | null;
  flapSprigs: THREE.Texture | null;
};

/*
 * The textures for the current theme and couple, built once and kept while
 * the scene is mounted. React can render the scene more than once before it
 * commits (the first mount suspends while the satin loads); without this the
 * paper, seal and card would be drawn twice.
 */
let textureCache: { key: string; tx: Textures } | null = null;

function texturesFor(theme: ResolvedTheme, words: EnvelopeWords): Textures {
  const fonts = {
    display: fontFamily("display"),
    body: fontFamily("body"),
    script: fontFamily("script"),
  };
  const key = JSON.stringify([theme, words, fonts]);
  if (textureCache?.key === key) return textureCache.tx;
  const tx: Textures = {
    paper: paperTextures(theme.paper),
    lace: theme.lace ? laceTextures() : null,
    seal: sealTextures(words.initials, fonts.display, theme.style.emblem),
    card:
      theme.style.layout === "wrap"
        ? wrapCardTexture(words, fonts)
        : cardTexture(theme.card, words, fonts),
    petal: theme.props.petals ? petalTexture(theme.props.petals) : null,
    sprig: theme.style.sprig ? sprigTexture(theme.style.sprig) : null,
    script: theme.style.flapScript
      ? scriptTexture(["From", words.names.join(" ")], "#efe4d0")
      : null,
    vellum:
      theme.style.vellum && theme.style.layout === "wrap"
        ? vellumTexture(theme.style.vellum)
        : null,
    flapSprigs: theme.style.layout === "wrap" ? flapSprigsTexture() : null,
  };
  textureCache = { key, tx };
  return tx;
}

function forgetTextures(tx: Textures): void {
  if (textureCache?.tx === tx) textureCache = null;
}

// the scene only re-renders when what it shows changes, not with the page's phase
export default memo(EnvelopeCanvas);

function EnvelopeCanvas({ playing, ...props }: EnvelopeCanvasProps) {
  // the flowers load alongside the satin, not once the rest is built
  if (props.theme.style.florals) useLoader.preload(THREE.ImageLoader, props.theme.style.florals);
  return (
    <Canvas
      className="e3d-canvas"
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={playing ? "always" : "demand"}
      gl={{
        antialias: true,
        toneMapping: THREE.NeutralToneMapping,
        powerPreference: "high-performance",
      }}
      camera={{ fov: FOV, near: 0.5, far: 80, position: [0, 0, 12] }}
    >
      <Suspense fallback={null}>
        <World {...props} />
      </Suspense>
    </Canvas>
  );
}

/* ================================================================ world === */

function World({
  G,
  layoutKey,
  theme,
  words,
  idleShift,
  partsRef,
  onReady,
  onSealTap,
  still = false,
}: Omit<EnvelopeCanvasProps, "playing">) {
  const { size, gl, scene, camera, invalidate } = useThree();
  const d = useMemo(() => envelopeDims(G), [G]);
  const layout = theme.style.layout;
  const piece = useMemo(() => pieceWorld(G, d, layout), [G, d, layout]);
  const tall = layout !== "envelope";
  const f = useMemo(() => framing(size, G, d, idleShift, tall), [size, G, d, idleShift, tall]);
  const rig = useRef<Rig>({ s: 1, fx: 0, fy: 0, oy: f.idleY, started: false });

  const keyRef = useRef<THREE.DirectionalLight>(null);
  const flapRef = useRef<THREE.Group>(null);
  const flap2Ref = useRef<THREE.Group>(null);
  const sealRef = useRef<THREE.Group>(null);
  const sealWhole = useRef<THREE.Mesh>(null);
  const sealMain = useRef<THREE.Mesh>(null);
  const sealChip = useRef<THREE.Group>(null);
  const cardRef = useRef<THREE.Group>(null);
  const glossRef = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>(null);
  const ribbonRef = useRef<THREE.Mesh>(null);
  const vellumRef = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>>(null);
  const flakes = useRef({ t: 0 });

  // until the opening starts, the camera follows the idle framing (resizes)
  useLayoutEffect(() => {
    if (!rig.current.started) rig.current.oy = f.idleY;
  }, [f]);

  // the flap's opening and the card's gloss, driven by GSAP
  const flapU = useMemo<FlapUniforms>(
    () => ({
      uBend: { value: 0 },
      uDepth: { value: d.flapDepth },
      uLiner: { value: new THREE.Color(theme.liner.color) },
      uLinerMetal: { value: theme.liner.metalness },
      uLinerRough: { value: theme.liner.roughness },
    }),
    [d, theme],
  );

  // the camera looks straight down; GSAP moves it through `rig`
  // eslint-disable-next-line react-hooks/immutability -- R3F frame loop mutates three.js uniforms/camera by design
  useFrame(({ camera }) => {
    // the flap's paper lags behind as it swings over
    // eslint-disable-next-line react-hooks/immutability -- shader uniform updated every frame
    if (flapRef.current) flapU.uBend.value = -0.16 * Math.sin(-flapRef.current.rotation.x);
    const r = rig.current;
    camera.position.set(r.fx + (f.x - r.fx) / r.s, r.fy + (f.y + r.oy - r.fy) / r.s, f.D / r.s);
  });

  // soft studio reflections for the gold, the pearls and the foil. Set
  // before the first frame: adding it later recompiles every material.
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    // eslint-disable-next-line react-hooks/immutability -- the R3F scene is a mutable three.js object
    scene.environment = env;
    scene.environmentIntensity = 0.42;
    pm.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, invalidate]);

  // textures drawn for this theme and couple, with the page's real fonts
  const tx = useMemo<Textures>(() => texturesFor(theme, words), [theme, words]);
  useEffect(
    () => () => {
      forgetTextures(tx);
      for (const v of Object.values(tx)) {
        if (!v) continue;
        if (v instanceof THREE.Texture) v.dispose();
        else for (const t of Object.values(v)) if (t instanceof THREE.Texture) t.dispose();
      }
    },
    [tx],
  );

  const cardY0 = -d.H / 2 + 0.035 + d.cardH / 2;
  const cardYOut = cardY0 + (pocketTop(d, d.cardW / 2) + 0.06 - (cardY0 - d.cardH / 2));

  // aim the key light's shadow at what the camera sees
  useLayoutEffect(() => {
    const L = keyRef.current;
    if (!L) return;
    L.target.position.set(f.view.x, f.view.y, 0);
    L.position.set(f.view.x - 3.2, f.view.y + 5.2, 6.2);
    scene.add(L.target);
    const cam = L.shadow.camera;
    const half = Math.max(f.view.w, f.view.h) / 2;
    Object.assign(cam, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      near: 0.5,
      far: 30,
    });
    cam.updateProjectionMatrix();
    invalidate();
    return () => {
      scene.remove(L.target);
    };
  }, [f, scene, invalidate]);

  useLayoutEffect(() => {
    const flap = flapRef.current;
    const group = sealRef.current;
    const whole = sealWhole.current;
    const main = sealMain.current;
    const chip = sealChip.current;
    const card = cardRef.current;
    const gloss = glossRef.current;
    if (!flap || !group || !whole || !main || !chip || !card || !gloss) return;
    partsRef.current = {
      kind: layout,
      piece,
      rig: rig.current,
      f,
      d,
      flap,
      flap2: flap2Ref.current,
      flapU,
      seal: { group, whole, main, chip },
      flakes: flakes.current,
      card,
      cardY0,
      cardYOut,
      gloss: gloss.material.uniforms as EnvelopeParts["gloss"],
      ribbon: ribbonRef.current,
      vellum: vellumRef.current,
      invalidate,
    };
    if (process.env.NODE_ENV !== "production") window.__e3d = { ...partsRef.current, gl, scene };
  });

  // Compile every shader up front (in parallel where the browser supports it),
  // then draw, then tell the page. Nothing is drawn until then: a frame drawn
  // earlier compiles every shader at once on the main thread and freezes the
  // page for seconds on a phone.
  const compiled = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    if (compiled.current) gl.render(scene, camera);
  }, 1);
  useEffect(() => {
    let cancelled = false;
    let a = 0;
    const frames = () => {
      if (cancelled) return;
      compiled.current = true;
      const sg = sealRef.current;
      if (sg) {
        // nothing has been drawn yet: bring the camera's matrices up to date
        camera.updateMatrixWorld();
        const v = sg.getWorldPosition(new THREE.Vector3());
        const r = tall ? piece.seal.r : d.sealR;
        const a = v.clone().project(camera);
        const b = v
          .clone()
          .add(new THREE.Vector3(r, 0, 0))
          .project(camera);
        window.__e3dSeal = { x: (a.x + 1) / 2, y: (1 - a.y) / 2, r: Math.abs(b.x - a.x) / 2 };
      }
      invalidate();
      a = requestAnimationFrame(() => {
        invalidate();
        a = requestAnimationFrame(() => onReady?.());
      });
    };
    gl.compileAsync(scene, camera).then(frames, frames);
    return () => {
      cancelled = true;
      cancelAnimationFrame(a);
    };
  }, [onReady, invalidate, gl, scene, camera, f, tx, tall, piece, d]);

  return (
    <>
      <ambientLight intensity={0.28} />
      <directionalLight
        ref={keyRef}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={6}
        shadow-bias={-0.0003}
        shadow-normalBias={0.003}
      />
      <directionalLight position={[3, -2, 6]} intensity={0.3} />

      {layout === "envelope" && <Satin theme={theme} f={f} />}
      {layout === "gate" && (
        <Tilted piece={piece} rig={rig} sway={!still} tilt={GATE_TILT}>
          <Satin theme={theme} f={f} grow={1.8} />
          <Gate
            piece={piece}
            d={d}
            theme={theme}
            tx={tx}
            leftRef={flapRef}
            rightRef={flap2Ref}
            sealRef={sealRef}
            sealWholeRef={sealWhole}
            sealMainRef={sealMain}
            sealChipRef={sealChip}
            cardRef={cardRef}
            glossRef={glossRef}
            onSealTap={onSealTap}
          />
        </Tilted>
      )}
      {layout === "wrap" && (
        <Tilted piece={piece} rig={rig} sway={!still} tilt={WRAP_TILT}>
          <Satin theme={theme} f={f} grow={1.8} />
          <Wrap
            piece={piece}
            d={d}
            theme={theme}
            tx={tx}
            flapU={flapU}
            flapRef={flapRef}
            sealRef={sealRef}
            sealWholeRef={sealWhole}
            sealMainRef={sealMain}
            sealChipRef={sealChip}
            vellumRef={vellumRef}
            cardRef={cardRef}
            glossRef={glossRef}
            onSealTap={onSealTap}
          />
        </Tilted>
      )}
      {layout === "envelope" && (
        <>
          <Props layoutKey={layoutKey} theme={theme} d={d} tx={tx} />

          <Envelope
            d={d}
            theme={theme}
            tx={tx}
            flapU={flapU}
            onSealTap={onSealTap}
            flapRef={flapRef}
            sealRef={sealRef}
            sealWholeRef={sealWhole}
            sealMainRef={sealMain}
            sealChipRef={sealChip}
            ribbonRef={ribbonRef}
            vellumRef={vellumRef}
          />
          <Flakes state={flakes} d={d} theme={theme} />

          <group ref={cardRef} position={[0, cardY0, Z.card]}>
            <Card d={d} theme={theme} tx={tx} glossRef={glossRef} />
          </group>
        </>
      )}
    </>
  );
}

/* ================================================================ satin === */

/**
 * Satin: deep, smooth folds (a warped height field lit like a glossy weave —
 * soft shading in the valleys, bright crests), with the Figma satin photo's
 * luminance laid in for the fine shimmer. Coloured by the theme's ramp, so
 * any satin colour keeps the same folds.
 */
function Satin({ theme, f, grow = 1 }: { theme: ResolvedTheme; f: Framing; grow?: number }) {
  const luma = useLoader(THREE.TextureLoader, SATIN_LUMA);
  const invalidate = useThree((s) => s.invalidate);
  const w = f.view.w * grow;
  const h = f.view.h * grow;
  const { x, y } = f.view;
  const uniforms = useMemo(
    () => ({
      uLuma: { value: luma },
      uScale: { value: V2(1) },
      uSize: { value: V2(1) },
      uCenter: { value: V2(0) },
      c0: { value: new THREE.Color() },
      c1: { value: new THREE.Color() },
      c2: { value: new THREE.Color() },
    }),
    [luma],
  );
  useLayoutEffect(() => {
    const T = 820 / 864;
    const dispW = Math.max(w, h * T);
    uniforms.uScale.value.set(w / dispW, h / (dispW / T));
    uniforms.uSize.value.set(w, h);
    uniforms.uCenter.value.set(x, y);
    uniforms.c0.value.set(theme.satin[0]);
    uniforms.c1.value.set(theme.satin[1]);
    uniforms.c2.value.set(theme.satin[2]);
    invalidate();
  }, [uniforms, w, h, x, y, theme, invalidate]);

  const shadowColor = useMemo(() => new THREE.Color(theme.satin[0]).multiplyScalar(0.55), [theme]);

  return (
    <group position={[x, y, Z.satin]}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <shaderMaterial
          uniforms={uniforms}
          toneMapped={false}
          vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={SATIN_FRAG}
        />
      </mesh>
      {/* shadows only, so the satin keeps its own shading */}
      <mesh position={[0, 0, 0.0005]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <shadowMaterial color={shadowColor} opacity={0.42} />
      </mesh>
    </group>
  );
}

const SATIN_FRAG = /* glsl */ `
  uniform sampler2D uLuma; uniform vec2 uScale; uniform vec2 uSize; uniform vec2 uCenter;
  uniform vec3 c0; uniform vec3 c1; uniform vec3 c2;
  varying vec2 vUv;

  // the cloth's height: a few broad folds running mostly on the diagonal,
  // bent into S-curves by a slow warp (world units; the envelope is 3 wide)
  float fold(vec2 p) {
    vec2 q = p + 0.55 * vec2(sin(p.y * 0.62 + 1.3) + 0.5 * sin(p.y * 1.3 + 4.0), sin(p.x * 0.55 + 0.4));
    float h = 0.0;
    h += 0.60 * sin(dot(q, vec2(0.86, 0.50)) * 1.55 + 0.3);
    h += 0.34 * sin(dot(q, vec2(-0.38, 0.92)) * 2.25 + 1.7);
    h += 0.20 * sin(dot(q, vec2(0.97, -0.24)) * 3.3 + 4.1);
    h += 0.08 * sin(dot(q, vec2(0.55, 0.83)) * 6.1 + 2.2);
    // satin drapes: crests a little sharper than the troughs
    return h - 0.12 * h * h;
  }

  void main() {
    vec2 p = (vUv - 0.5) * uSize + uCenter;
    float e = 0.01;
    float h0 = fold(p);
    vec2 g = vec2(fold(p + vec2(e, 0.0)) - h0, fold(p + vec2(0.0, e)) - h0) / e;
    vec3 n = normalize(vec3(-g * 0.42, 1.0));
    vec3 L = normalize(vec3(-0.45, 0.62, 0.65));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float diff = clamp(dot(n, L), 0.0, 1.0);
    float nh = clamp(dot(n, H), 0.0, 1.0);
    float sheen = pow(nh, 26.0) * 0.2 + pow(nh, 6.0) * 0.07;

    // the photo's fine shimmer
    float photo = texture2D(uLuma, (vUv - 0.5) * uScale + 0.5).r;

    float t = clamp(0.12 + 0.9 * (diff - 0.4) / 0.6, 0.0, 1.0);
    t = clamp(t + (photo - 0.62) * 0.18, 0.0, 1.0);
    vec3 col = t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
    col += sheen * mix(c2, vec3(1.0), 0.25);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/* ============================================================= envelope === */

function paperMaterial(
  theme: ResolvedTheme,
  tx: Textures,
  extra: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial {
  const params: THREE.MeshStandardMaterialParameters = {
    map: tx.paper.map,
    normalMap: tx.paper.normalMap,
    normalScale: V2(0.35),
    roughness: theme.paper.roughness,
    metalness: 0,
    ...extra,
  };
  if (theme.paper.sheen) {
    return new THREE.MeshPhysicalMaterial({
      ...params,
      sheen: 1,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(theme.paper.sheen),
    });
  }
  return new THREE.MeshStandardMaterial(params);
}

/** the flap: paper outside, the liner inside (back face), and a soft bend */
function flapMaterial(theme: ResolvedTheme, tx: Textures, U: FlapUniforms) {
  const m = paperMaterial(theme, tx, { side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uBend; uniform float uDepth;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n{ float t = clamp(-position.y / uDepth, 0.0, 1.0); transformed.z += uBend * t * t; }",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uLiner; uniform float uLinerMetal; uniform float uLinerRough;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = uLiner;",
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif (!gl_FrontFacing) roughnessFactor = uLinerRough;",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nif (!gl_FrontFacing) metalnessFactor = uLinerMetal;",
      );
  };
  return m;
}

type BendUniforms = Pick<FlapUniforms, "uBend" | "uDepth">;
type LaceTx = NonNullable<Textures["lace"]>;

/** lace trim, trimmed to the paper it is stitched to (|x| ≤ maxX, y ≤ maxY) */
const trimLace =
  (maxX: number, maxY: number, bendU?: BendUniforms) =>
  (sh: THREE.WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uMax = { value: V2(maxX, maxY) };
    if (bendU) Object.assign(sh.uniforms, { uBend: bendU.uBend, uDepth: bendU.uDepth });
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec2 vLocal;${bendU ? "\nuniform float uBend; uniform float uDepth;" : ""}`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvLocal = position.xy;${
          bendU
            ? "\n{ float t = clamp(-position.y / uDepth, 0.0, 1.0); transformed.z += uBend * t * t; }"
            : ""
        }`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vLocal; uniform vec2 uMax;")
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (abs(vLocal.x) > uMax.x || vLocal.y > uMax.y) discard;",
      );
  };

function laceDepthMaterial(lace: LaceTx, maxX: number, maxY: number, bendU?: BendUniforms) {
  const m = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaMap: lace.alphaMap,
    alphaTest: 0.35,
  });
  m.onBeforeCompile = trimLace(maxX, maxY, bendU);
  return m;
}

function laceMaterial(
  color: string,
  lace: LaceTx,
  maxX: number,
  maxY: number,
  bendU?: BendUniforms,
) {
  const m = new THREE.MeshStandardMaterial({
    color,
    map: lace.map,
    alphaMap: lace.alphaMap,
    normalMap: lace.normalMap,
    normalScale: V2(1.4),
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  m.onBeforeCompile = trimLace(maxX, maxY, bendU);
  m.customProgramCacheKey = () => (bendU ? "lace-bend" : "lace");
  return m;
}

/**
 * A lace band along the edge p0 → p1. The band's heading lies on the paper
 * (to the left of the direction of travel) and its scallops hang over the
 * edge, as in the Figma photography.
 */
function laceStrip(
  p0: Pt,
  p1: Pt,
  band: number,
  aspect: number,
  overhang = 0.32,
  zAt: (x: number, y: number) => number = () => 0,
  rows = 6,
) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux; // inward
  const seg = Math.max(2, Math.ceil(len / 0.03));
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const s = i / seg;
    const bx = p0[0] + dx * s;
    const by = p0[1] + dy * s;
    const u = (s * len) / (band * aspect);
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const off = band * (v - overhang);
      const x = bx + nx * off;
      const y = by + ny * off;
      pos.push(x, y, zAt(x, y));
      uv.push(u, v);
    }
    if (i < seg)
      for (let r = 0; r < rows; r++) {
        const a = i * (rows + 1) + r;
        const b = a + rows + 1;
        idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const merge = (geos: THREE.BufferGeometry[]) => {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let base = 0;
  for (const g of geos) {
    const p = g.getAttribute("position");
    pos.push(...(p.array as Float32Array));
    uv.push(...(g.getAttribute("uv").array as Float32Array));
    const index = g.getIndex();
    if (index)
      for (const i of index.array as ArrayLike<number> & Iterable<number>) idx.push(i + base);
    base += p.count;
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/**
 * A triangle of paper, tessellated so it can bend and gently domed (paper
 * over a card is never flat; the dome is what makes the folds read).
 * Base edge on y = 0, tip at y = −depth (pass a negative depth to point up).
 */
/**
 * Half the flap's width at t (0 = hinge, 1 = tip) for each outline: the
 * classic point, a scalloped edge, or a rounded flap.
 */
export function flapHalf(shape: EnvelopeStyle["flap"], W: number, t: number) {
  const point = (W / 2) * (1 - t);
  if (shape === "round") return (W / 2) * Math.sqrt(Math.max(0, 1 - t * t ** 0.9));
  if (shape === "scallop") {
    return point + 0.075 * W * Math.abs(Math.sin(4.5 * Math.PI * t)) * Math.sqrt(1 - t);
  }
  return point;
}

const domeAt = (W: number, depth: number, dome: number) => (x: number, y: number) => {
  const t = Math.min(1, Math.max(0, -y / depth));
  const half = (W / 2) * (1 - t);
  if (half <= 1e-6) return 0;
  const j = Math.min(1, Math.max(0, (x / half + 1) / 2));
  return dome * Math.sin(Math.PI * j) * Math.sin(Math.PI * t) ** 0.8;
};

function flapGeometry(
  W: number,
  depth: number,
  dome = 0,
  rows = 28,
  cols = 28,
  shape: EnvelopeStyle["flap"] = "point",
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  // scallops need more rows to read as curves
  if (shape !== "point") rows = Math.max(rows, 64);
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const y = -t * depth;
    for (let j = 0; j <= cols; j++) {
      const x = (j / cols - 0.5) * 2 * flapHalf(shape, W, t);
      pos.push(x, y, dome * Math.sin(Math.PI * (j / cols)) * Math.sin(Math.PI * t) ** 0.8);
      uv.push(x, y);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + 1;
      const c = a + cols + 1;
      if (depth > 0) idx.push(a, c, b, b, c, c + 1);
      else idx.push(a, b, c, b, c + 1, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** a soft, blurred shadow pooled under the envelope (contact shadow) */
function contactShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#000"; // alphaMap reads colour, not canvas alpha
    g.fillRect(0, 0, 256, 256);
    // the shadow of an off-canvas rectangle, so the blur works everywhere
    g.shadowColor = "#fff";
    g.shadowBlur = 34;
    g.shadowOffsetX = 1000;
    g.fillStyle = "#fff";
    g.fillRect(52 - 1000, 52, 152, 152);
  }
  return new THREE.CanvasTexture(c);
}

const FLAP_DOME = 0.01;

const extrude = (pts: Pt[], depth: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x, y))), {
    depth,
    bevelEnabled: false,
  });

type SealRefs = {
  sealWholeRef: RefObject<THREE.Mesh | null>;
  sealMainRef: RefObject<THREE.Mesh | null>;
  sealChipRef: RefObject<THREE.Group | null>;
};

function Envelope({
  d,
  theme,
  tx,
  flapU,
  flapRef,
  sealRef,
  sealWholeRef,
  sealMainRef,
  sealChipRef,
  ribbonRef,
  vellumRef,
  onSealTap,
}: {
  d: EnvelopeDims;
  theme: ResolvedTheme;
  tx: Textures;
  flapU: FlapUniforms;
  flapRef: RefObject<THREE.Group | null>;
  sealRef: RefObject<THREE.Group | null>;
  ribbonRef: RefObject<THREE.Mesh | null>;
  vellumRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial> | null>;
  onSealTap?: () => void;
} & SealRefs) {
  const { W, H } = d;
  const m = useMemo(() => {
    const paper = paperMaterial(theme, tx);
    const liner = new THREE.MeshStandardMaterial({
      color: theme.liner.color,
      normalMap: tx.paper.normalMap,
      normalScale: V2(0.3),
      roughness: theme.liner.roughness,
      metalness: theme.liner.metalness,
    });
    const flap = flapMaterial(theme, tx, flapU);
    const lace = theme.lace && tx.lace ? { color: theme.lace.color, t: tx.lace } : null;
    const laceFlap = lace ? laceMaterial(lace.color, lace.t, W / 2, 0, flapU) : undefined;
    const laceMouth = lace ? laceMaterial(lace.color, lace.t, W / 2, H / 2) : undefined;
    const laceFlapDepth = lace ? laceDepthMaterial(lace.t, W / 2, 0, flapU) : undefined;
    const laceMouthDepth = lace ? laceDepthMaterial(lace.t, W / 2, H / 2) : undefined;
    return { paper, liner, flap, laceFlap, laceMouth, laceFlapDepth, laceMouthDepth };
  }, [theme, tx, flapU, W, H]);

  const g = useMemo(() => {
    const e = 0.004; // keep stacked panels' edges apart
    const back = new THREE.BoxGeometry(W, H, 0.004);
    const pocket = extrude(
      [
        [-W / 2, -H / 2],
        [W / 2, -H / 2],
        [W / 2, H / 2 - e],
        [0, d.vY],
        [-W / 2, H / 2 - e],
      ],
      0.004,
    );
    const bottom = flapGeometry(
      W - 2 * e,
      -(d.bottomApexY + H / 2 - e),
      0.012,
      28,
      28,
      theme.style.pocket,
    );
    const flap = flapGeometry(W, d.flapDepth, FLAP_DOME, 28, 28, theme.style.flap);
    let laceFlap: THREE.BufferGeometry | null = null;
    let laceMouth: THREE.BufferGeometry | null = null;
    if (tx.lace) {
      const a = tx.lace.aspect;
      // the lace lies on the domed paper, a hair above it
      const dome = domeAt(W, d.flapDepth, FLAP_DOME);
      const zAt = (x: number, y: number) => dome(x, y) + 0.0016;
      // trimmed on both faces, as in the Figma "Card reveal" open flap
      const zIn = (x: number, y: number) => dome(x, y) - 0.0016;
      laceFlap = merge([
        laceStrip([-W / 2, 0], [0, -d.flapDepth], d.lace, a, 0.4, zAt),
        laceStrip([0, -d.flapDepth], [W / 2, 0], d.lace, a, 0.4, zAt),
        laceStrip([-W / 2, 0], [0, -d.flapDepth], d.lace, a, 0.4, zIn),
        laceStrip([0, -d.flapDepth], [W / 2, 0], d.lace, a, 0.4, zIn),
      ]);
      laceMouth = merge([
        laceStrip([0, d.vY], [-W / 2, H / 2], d.lace * 0.9, a, 0.28),
        laceStrip([W / 2, H / 2], [0, d.vY], d.lace * 0.9, a, 0.28),
      ]);
    }
    return { back, pocket, bottom, flap, laceFlap, laceMouth };
  }, [W, H, d, tx, theme.style.flap, theme.style.pocket]);
  useEffect(() => () => Object.values(g).forEach((x) => x?.dispose()), [g]);

  const shadowTex = useMemo(() => contactShadowTexture(), []);
  return (
    <group>
      <mesh position={[0.04, -0.07, Z.satin + 0.0008]} scale={[W * 1.3, H * 1.42, 1]}>
        <planeGeometry />
        <meshBasicMaterial
          color="#4a2224"
          alphaMap={shadowTex}
          transparent
          opacity={0.2}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* back panel: its inside (+z) is lined */}
      <mesh
        geometry={g.back}
        position={[0, 0, Z.back + 0.002]}
        material={[m.paper, m.paper, m.paper, m.paper, m.liner, m.paper]}
        receiveShadow
      />
      <mesh
        geometry={g.pocket}
        position={[0, 0, Z.pocket]}
        material={m.paper}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={g.bottom}
        position={[0, -H / 2 + 0.004, Z.bottomFlap]}
        material={m.paper}
        castShadow
        receiveShadow
      />
      {g.laceMouth && (
        <mesh
          geometry={g.laceMouth}
          position={[0, 0, Z.bottomFlap + 0.0034]}
          material={m.laceMouth}
          customDepthMaterial={m.laceMouthDepth}
          castShadow
          receiveShadow
        />
      )}

      {/* the flap, hinged along the top edge */}
      <group ref={flapRef} position={[0, H / 2, Z.hinge]}>
        <mesh
          geometry={g.flap}
          position={[0, 0, Z.flapR]}
          material={m.flap}
          castShadow
          receiveShadow
        />
        {g.laceFlap && (
          <mesh
            geometry={g.laceFlap}
            position={[0, 0, Z.flapR]}
            material={m.laceFlap}
            customDepthMaterial={m.laceFlapDepth}
            castShadow
            receiveShadow
          />
        )}
        {tx.script && <FlapScript d={d} script={tx.script} />}
        {theme.style.florals && theme.style.floralsAt === "diagonal" && (
          <FloralSpray d={d} src={theme.style.florals} corner="flap" />
        )}
      </group>

      {theme.style.ribbon && <RibbonBand d={d} color={theme.style.ribbon} bandRef={ribbonRef} />}
      {theme.style.vellum && <Vellum d={d} color={theme.style.vellum} vellumRef={vellumRef} />}
      {theme.style.florals && theme.style.floralsAt === "bottom" && (
        <Florals d={d} src={theme.style.florals} />
      )}
      {theme.style.florals && theme.style.floralsAt === "diagonal" && (
        <FloralSpray d={d} src={theme.style.florals} corner="bottom-left" />
      )}

      {/* the seal is a button too: tap it to break it */}
      <group
        ref={sealRef}
        position={[0, d.sealY, Z.hinge + Z.flapR + 0.0026]}
        onClick={(e) => {
          e.stopPropagation();
          if (sealRef.current) sealRef.current.userData.opened = true;
          document.body.style.cursor = "";
          onSealTap?.();
        }}
        onPointerOver={() => {
          if (!sealRef.current?.userData.opened) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <Seal
          d={d}
          theme={theme}
          tx={tx}
          sealWholeRef={sealWholeRef}
          sealMainRef={sealMainRef}
          sealChipRef={sealChipRef}
        />
      </group>
    </group>
  );
}

/* ================================================================= seal === */

/** an irregular wax puddle, split by a jagged crack into the seal and a chip */
function sealShapes(R: number) {
  const rad = (a: number) =>
    R *
    (1 +
      0.05 * Math.sin(6 * a + 0.4) +
      0.028 * Math.sin(11 * a + 1.3) +
      0.014 * Math.sin(17 * a + 2.1));
  const at = (a: number): Pt => [Math.cos(a) * rad(a), Math.sin(a) * rad(a)];
  const arc = (a0: number, a1: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / n));
  const aA = (58 * Math.PI) / 180;
  const aB = (-52 * Math.PI) / 180;
  const A = at(aA);
  const B = at(aB);
  const jag = [0.07, -0.06, 0.05, -0.08, 0.04, -0.05];
  const crack = jag.map((j, i): Pt => {
    const t = (i + 1) / (jag.length + 1);
    return [A[0] + (B[0] - A[0]) * t + j * R, A[1] + (B[1] - A[1]) * t];
  });
  const whole = arc(0, Math.PI * 2, 140).slice(0, -1);
  const main = [...arc(aA, aB + Math.PI * 2, 110), ...crack.slice().reverse()];
  const chip = [...arc(aB, aA, 40), ...crack];
  return { whole, main, chip };
}

const SEAL_BEVEL = { t: 0.024, s: 0.032 };

function Seal({
  d,
  theme,
  tx,
  sealWholeRef,
  sealMainRef,
  sealChipRef,
}: {
  d: EnvelopeDims;
  theme: ResolvedTheme;
  tx: Textures;
} & SealRefs) {
  const g = useMemo(() => {
    const sh = sealShapes(d.sealR - SEAL_BEVEL.s);
    const opts: THREE.ExtrudeGeometryOptions = {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: SEAL_BEVEL.t,
      bevelSize: SEAL_BEVEL.s,
      bevelSegments: 7,
      curveSegments: 4,
    };
    const make = (pts: Pt[]) =>
      new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x, y))), opts);
    return { whole: make(sh.whole), main: make(sh.main), chip: make(sh.chip) };
  }, [d.sealR]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);

  const mats = useMemo(() => {
    const S = tx.seal.coverage * d.sealR; // the stamp canvas covers ±S
    const n = tx.seal.normalMap;
    n.repeat.set(1 / (2 * S), 1 / (2 * S));
    n.offset.set(0.5, 0.5);
    const base = {
      color: theme.seal.color,
      metalness: theme.seal.metalness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    };
    const stamp = new THREE.MeshPhysicalMaterial({
      ...base,
      roughness: theme.seal.roughness,
      normalMap: n,
      normalScale: V2(1.15),
    });
    const side = new THREE.MeshPhysicalMaterial({
      ...base,
      roughness: theme.seal.roughness + 0.04,
    });
    return [stamp, side];
  }, [theme, tx, d.sealR]);

  const z = SEAL_BEVEL.t; // seat the puddle on the paper
  if (theme.style.ribbon) {
    return (
      <Bow
        d={d}
        color={theme.style.ribbon}
        sprig={tx.sprig}
        wholeRef={sealWholeRef}
        mainRef={sealMainRef}
        chipRef={sealChipRef}
      />
    );
  }
  return (
    <>
      <mesh
        ref={sealWholeRef}
        geometry={g.whole}
        material={mats}
        position={[0, 0, z]}
        castShadow
        receiveShadow
      />
      {/* the broken pieces wait at zero size (not hidden) so they are drawn
          — and their shaders compiled — before the seal cracks */}
      <mesh
        ref={sealMainRef}
        geometry={g.main}
        material={mats}
        position={[0, 0, z]}
        scale={0.0001}
        castShadow
        receiveShadow
      />
      <group ref={sealChipRef}>
        <mesh
          geometry={g.chip}
          material={mats}
          position={[0, 0, z]}
          scale={0.0001}
          castShadow
          receiveShadow
        />
      </group>
    </>
  );
}

/** gold wax crumbs thrown from the crack */
const FLAKE_COUNT = 34;
const FLAKE_SEEDS = (() => {
  let s = 3;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: FLAKE_COUNT }, () => ({
    a: -1.1 + r() * 2.2,
    dist: 0.12 + r() * 0.55,
    h: 0.08 + r() * 0.3,
    spin: (r() - 0.5) * 14,
    size: 0.6 + r() * 0.9,
  }));
})();

function Flakes({
  state,
  d,
  theme,
}: {
  state: RefObject<{ t: number }>;
  d: EnvelopeDims;
  theme: ResolvedTheme;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: theme.seal.color,
        metalness: theme.seal.metalness,
        roughness: 0.3,
      }),
    [theme],
  );
  const o = useMemo(() => new THREE.Object3D(), []);
  const hasWax = !theme.style.ribbon;
  useFrame(() => {
    const t = state.current.t;
    const m = ref.current;
    if (!m || !hasWax) return;
    const ox = d.sealX + 0.42 * d.sealR;
    const oy = d.sealY;
    const oz = Z.hinge + Z.flapR + 0.06;
    FLAKE_SEEDS.forEach((p, i) => {
      const e = 1 - (1 - t) ** 2;
      o.position.set(
        ox + Math.cos(p.a) * p.dist * e,
        oy + Math.sin(p.a) * p.dist * e,
        oz + p.h * 4 * t * (1 - t),
      );
      o.rotation.set(p.spin * t, p.spin * 0.7 * t, p.spin * 0.4 * t);
      const k = t <= 0 ? 0 : t < 0.8 ? 1 : Math.max(0, (1 - t) / 0.2);
      o.scale.setScalar(k * p.size);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  if (!hasWax) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, mat, FLAKE_COUNT]} castShadow frustumCulled={false}>
      <boxGeometry args={[0.016, 0.011, 0.004]} />
    </instancedMesh>
  );
}

/* ======================================================= closures, wraps === */

/** satin: soft sheen, a little clearcoat */
const satinMaterial = (color: string) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.38,
    sheen: 1,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color("#ffffff"),
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });

/** a flat satin ribbon along a path (a tube pressed flat) */
function ribbonPath(pts: Pt[], width: number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    closed,
    "catmullrom",
    0.5,
  );
  return new THREE.TubeGeometry(curve, 64, width, 10, closed);
}

/**
 * The bow that closes a ribbon-tied envelope, in place of the wax seal: two
 * loops, a knot and two tails. Tapping it unties it (it is the "seal" the
 * opening breaks: the whole bow goes; the broken pieces are never shown).
 */
function Bow({
  d,
  color,
  sprig,
  wholeRef,
  mainRef,
  chipRef,
}: {
  d: EnvelopeDims;
  color: string;
  sprig: Textures["sprig"];
  wholeRef: RefObject<THREE.Mesh | null>;
  mainRef: RefObject<THREE.Mesh | null>;
  chipRef: RefObject<THREE.Group | null>;
}) {
  const R = d.sealR;
  const geo = useMemo(() => {
    const w = R * 0.11;
    const loop = (s: number) =>
      ribbonPath(
        [
          [0, 0],
          [s * R * 0.55, R * 0.42],
          [s * R * 1.05, R * 0.36],
          [s * R * 1.12, R * 0.02],
          [s * R * 0.8, -R * 0.26],
          [s * R * 0.3, -R * 0.12],
        ],
        w,
        true,
      );
    const tail = (s: number) =>
      ribbonPath(
        [
          [0, 0],
          [s * R * 0.25, -R * 0.45],
          [s * R * 0.42, -R * 0.95],
          [s * R * 0.62, -R * 1.42],
        ],
        w * 0.9,
      );
    const knot = new THREE.SphereGeometry(R * 0.2, 24, 16);
    return merge([loop(-1), loop(1), tail(-1), tail(1), knot]);
  }, [R]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useMemo(() => satinMaterial(color), [color]);
  const sprigMat = useMemo(
    () =>
      sprig
        ? new THREE.MeshStandardMaterial({
            map: sprig.map,
            transparent: true,
            alphaTest: 0.05,
            depthWrite: false,
            roughness: 0.8,
          })
        : null,
    [sprig],
  );
  // flattened so the ribbon lies on the paper
  const scale: [number, number, number] = [1, 1, 0.3];
  return (
    <>
      <mesh
        ref={wholeRef}
        geometry={geo}
        material={mat}
        scale={scale}
        position={[0, 0, 0.02]}
        castShadow
      />
      <mesh ref={mainRef} geometry={geo} material={mat} visible={false} />
      <group ref={chipRef}>
        <mesh geometry={geo} material={mat} visible={false} />
      </group>
      {sprig && sprigMat && (
        // tucked under the knot, rising up and to the right
        <mesh material={sprigMat} position={[R * 0.25, R * 0.95, 0.012]} rotation={[0, 0, -0.18]}>
          <planeGeometry args={[R * 1.5, (R * 1.5) / sprig.aspect]} />
        </mesh>
      )}
    </>
  );
}

/** the ribbon band across the envelope, under the bow */
function RibbonBand({
  d,
  color,
  bandRef,
}: {
  d: EnvelopeDims;
  color: string;
  bandRef: RefObject<THREE.Mesh | null>;
}) {
  const mat = useMemo(() => satinMaterial(color), [color]);
  return (
    <mesh
      ref={bandRef}
      position={[0, d.sealY, Z.hinge + Z.flapR + 0.0035]}
      material={mat}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[d.W + 0.02, d.sealR * 0.34, 0.004]} />
    </mesh>
  );
}

/**
 * A sheer vellum sheet wrapped diagonally across the envelope, trimmed to
 * the envelope's edges. It lifts away as the opening starts.
 */
function Vellum({
  d,
  color,
  vellumRef,
}: {
  d: EnvelopeDims;
  color: string;
  vellumRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial> | null>;
}) {
  // the sheet covers the envelope's left side; its free edge runs diagonally
  const geo = useMemo(() => {
    const { W, H } = d;
    const shape = new THREE.Shape([
      V2(-W / 2 - 0.01, H / 2 + 0.01),
      V2(-W * 0.02, H / 2 + 0.01),
      V2(-W * 0.3, -H / 2 - 0.01),
      V2(-W / 2 - 0.01, -H / 2 - 0.01),
    ]);
    return new THREE.ShapeGeometry(shape) as unknown as THREE.PlaneGeometry;
  }, [d]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        roughness: 0.5,
        sheen: 0.5,
        sheenColor: new THREE.Color("#ffffff"),
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [color],
  );
  return (
    <mesh
      ref={vellumRef}
      geometry={geo}
      position={[0, 0, Z.hinge + Z.flapR + 0.005]}
      material={mat}
    />
  );
}

/** the couple's names in script, printed on the flap above the seal */
function FlapScript({ d, script }: { d: EnvelopeDims; script: NonNullable<Textures["script"]> }) {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: script.map,
        transparent: true,
        depthWrite: false,
        roughness: 0.7,
      }),
    [script],
  );
  const w = d.W * 0.4;
  return (
    <mesh material={mat} position={[0, -d.flapDepth * 0.42, Z.flapR + FLAP_DOME + 0.0025]}>
      <planeGeometry args={[w, w / script.aspect]} />
    </mesh>
  );
}

/**
 * One spray of flowers: over the flap's top-right corner (it lifts with the
 * flap), or over the envelope's bottom-left corner. As in the sample, they
 * hang over the edges.
 */
function FloralSpray({
  d,
  src,
  corner,
}: {
  d: EnvelopeDims;
  src: string;
  corner: "flap" | "bottom-left";
}) {
  const img = useLoader(THREE.ImageLoader, src);
  const map = useMemo(() => floralTexture(img), [img]);
  useEffect(() => () => map.dispose(), [map]);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map,
        transparent: true,
        alphaTest: 0.32,
        depthWrite: false,
        roughness: 0.85,
      }),
    [map],
  );
  const aspect = (img.naturalHeight || img.height) / (img.naturalWidth || img.width);
  const w = d.W * 0.36;
  if (corner === "flap") {
    // in the flap's own space: the hinge is y = 0, the flap hangs down
    return (
      <mesh
        material={mat}
        position={[d.W / 2 - w * 0.12, -w * aspect * 0.12, Z.flapR + FLAP_DOME + 0.004]}
        rotation={[0, 0, -Math.PI * 0.2]}
      >
        <planeGeometry args={[w, w * aspect]} />
      </mesh>
    );
  }
  return (
    <mesh
      material={mat}
      position={[-d.W / 2 + w * 0.12, -d.H / 2 + w * aspect * 0.12, Z.hinge + Z.flapR + 0.006]}
      rotation={[0, 0, Math.PI * 0.8]}
    >
      <planeGeometry args={[w, w * aspect]} />
    </mesh>
  );
}

/** flower sprays over the envelope's lower corners (away from the flap's hinge) */
function Florals({ d, src }: { d: EnvelopeDims; src: string }) {
  const img = useLoader(THREE.ImageLoader, src);
  const map = useMemo(() => floralTexture(img), [img]);
  useEffect(() => () => map.dispose(), [map]);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map,
        transparent: true,
        alphaTest: 0.32,
        depthWrite: false,
        roughness: 0.85,
      }),
    [map],
  );
  const aspect = (img.naturalHeight || img.height) / (img.naturalWidth || img.width);
  const w = d.W * 0.34;
  const z = Z.hinge + Z.flapR + 0.006;
  return (
    <>
      <mesh
        material={mat}
        position={[-d.W / 2 + w * 0.32, -d.H / 2 + w * aspect * 0.3, z]}
        rotation={[0, 0, Math.PI * 0.92]}
      >
        <planeGeometry args={[w, w * aspect]} />
      </mesh>
      <mesh
        material={mat}
        position={[d.W / 2 - w * 0.3, -d.H / 2 + w * aspect * 0.26, z]}
        rotation={[0, 0, -Math.PI * 0.08]}
        scale={[-0.82, 0.82, 1]}
      >
        <planeGeometry args={[w, w * aspect]} />
      </mesh>
    </>
  );
}

/* ================================================================= card === */

function Card({
  d,
  theme,
  tx,
  glossRef,
}: {
  d: EnvelopeDims;
  theme: ResolvedTheme;
  tx: Textures;
  glossRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null>;
}) {
  const mats = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color: theme.card.paper, roughness: 0.9 });
    const front = new THREE.MeshStandardMaterial({ map: tx.card.map, roughness: 0.78 });
    const back = new THREE.MeshStandardMaterial({
      color: theme.card.paper,
      roughness: 0.9,
      normalMap: tx.paper.normalMap,
      normalScale: V2(0.25),
    });
    return [edge, edge, edge, edge, front, back];
  }, [theme, tx]);
  const gloss = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uP: { value: -1 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uP; varying vec2 vUv;
          void main(){ float x = vUv.x * 0.8 + vUv.y * 0.55 - uP; float a = exp(-x * x / 0.006) * 0.22; gl_FragColor = vec4(vec3(1.0, 0.98, 0.94) * a, a); }`,
      }),
    [],
  );
  return (
    <>
      <mesh material={mats} castShadow receiveShadow>
        <boxGeometry args={[d.cardW, d.cardH, 0.003]} />
      </mesh>
      <mesh material={gloss} ref={glossRef} position={[0, 0, 0.0018]}>
        <planeGeometry args={[d.cardW, d.cardH]} />
      </mesh>
    </>
  );
}

/* ================================================================ props === */

function Props({
  layoutKey,
  theme,
  d,
  tx,
}: {
  layoutKey: "portrait" | "wide";
  theme: ResolvedTheme;
  d: EnvelopeDims;
  tx: Textures;
}) {
  const P = PROPS[layoutKey];
  const pearlR = P.pearlR * d.k;
  const pearls = useMemo(() => {
    if (!theme.props.pearls) return [];
    const out: Pt[] = [];
    for (const strand of P.pearls) {
      const curve = new THREE.CatmullRomCurve3(
        strand.map(([x, y]) => new THREE.Vector3(...d.toW(x, y), 0)),
      );
      const n = Math.floor(curve.getLength() / (pearlR * 2.08));
      for (let i = 0; i <= n; i++) {
        const p = curve.getPointAt(i / n);
        out.push([p.x, p.y]);
      }
    }
    return out;
  }, [P, d, pearlR, theme]);

  const pearlRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = pearlRef.current;
    if (!m) return;
    const o = new THREE.Object3D();
    pearls.forEach(([x, y], i) => {
      o.position.set(x, y, Z.satin + pearlR * 0.92);
      o.scale.setScalar(pearlR * (0.96 + ((i * 37) % 9) / 100));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [pearls, pearlR]);

  const pearlMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: theme.props.pearls || "#ffffff",
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        iridescence: 0.55,
        iridescenceIOR: 1.5,
        sheen: 0.35,
        sheenColor: new THREE.Color("#ffffff"),
      }),
    [theme],
  );

  const petalGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 12, 12);
    const p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      p.setZ(i, 0.42 * x * x + 0.1 * (y + 0.5) ** 2);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const petalMat = useMemo(
    () =>
      tx.petal
        ? new THREE.MeshPhysicalMaterial({
            map: tx.petal,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.55,
            sheen: 1,
            sheenRoughness: 0.6,
            sheenColor: new THREE.Color("#ffffff"),
          })
        : null,
    [tx],
  );

  return (
    <>
      {pearls.length > 0 && (
        <instancedMesh
          ref={pearlRef}
          args={[undefined, pearlMat, pearls.length]}
          castShadow
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 28, 18]} />
        </instancedMesh>
      )}
      {petalMat &&
        P.petals.map(([x, y, s, rot], i) => {
          const [wx, wy] = d.toW(x, y);
          return (
            <mesh
              key={i}
              geometry={petalGeo}
              material={petalMat}
              position={[wx, wy, Z.satin + 0.004]}
              rotation={[0, 0, (rot * Math.PI) / 180]}
              scale={[s * d.k, s * d.k, s * d.k]}
              castShadow
            />
          );
        })}
    </>
  );
}

/* ============================================== full-screen portrait pieces === */

/** the portrait piece in world units (portraitPiece maps it from the frame) */
export type PieceWorld = {
  cx: number;
  cy: number;
  W: number;
  H: number;
  seal: { x: number; y: number; r: number };
  /** the card's centre, where the camera closes in as it rises */
  card: { x: number; y: number };
};

export function pieceWorld(
  G: OpeningGeometry,
  d: EnvelopeDims,
  kind: EnvelopeStyle["layout"] = "wrap",
): PieceWorld {
  const p = portraitPiece(G, kind === "gate" ? "gate" : "wrap");
  const [cx, cy] = d.toW((p.l + p.r) / 2, (p.t + p.b) / 2);
  const [sx, sy] = d.toW(p.seal.cx, p.seal.cy);
  const W = p.w * d.k;
  return {
    cx,
    cy,
    W,
    H: p.h * d.k,
    seal: { x: sx, y: sy, r: p.seal.r * d.k },
    card: { x: kind === "gate" ? cx : cx + W * 0.07, y: cy },
  };
}

/** a flat polygon with UVs spanning its bounding box (0–1), for printed artwork */
function polygon(pts: Pt[], uvBox?: { x0: number; y0: number; x1: number; y1: number }) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x, y))));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const b = uvBox ?? {
    x0: Math.min(...xs),
    y0: Math.min(...ys),
    x1: Math.max(...xs),
    y1: Math.max(...ys),
  };
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - b.x0) / (b.x1 - b.x0), (pos.getY(i) - b.y0) / (b.y1 - b.y0));
  }
  uv.needsUpdate = true;
  return g;
}

/** the same polygon with UVs in world units (tiling paper grain) */
function polygonWorldUv(pts: Pt[]) {
  return new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x, y))));
}

/**
 * Velvet Vows: a tall burgundy envelope lying on the satin, tilted towards
 * you, a card inside it. A side flap (hinged on the left edge, pale gold
 * sprigs printed on it) and a band of vellum meet at the gold seal; the
 * card's wording shows through the vellum. Everything has its thickness —
 * the envelope's walls, the flap's paper — and the envelope stands a little
 * off the satin, so its shadow falls there. While it waits it sways gently.
 * Opening: the seal cracks, the flap swings up and over to the left, the
 * vellum lifts away, the card rises towards you.
 */

type Tilt = { x: number; y: number; z: number };
/** the scene's tilt (radians): the envelope's top leans away, its right towards you */
const WRAP_TILT: Tilt = { x: -0.2, y: 0.1, z: -0.03 };
/** the gates lean back a little less: they are symmetrical, seen nearly head on */
const GATE_TILT: Tilt = { x: -0.22, y: 0.09, z: -0.02 };
/** it lies on the satin, a hair above it */
const WRAP_LIFT = 0.004;

/**
 * The Velvet scene seen at an angle: the satin and the envelope on it tilt
 * together about the envelope's centre (as if the camera leaned), so the
 * envelope keeps lying on the cloth. While it waits it sways gently, easing
 * in after the first (poster) frame and out as the opening starts.
 */
function Tilted({
  piece,
  rig,
  sway,
  tilt,
  children,
}: {
  piece: PieceWorld;
  rig: RefObject<Rig>;
  /** false while baking the poster: hold still */
  sway: boolean;
  tilt: Tilt;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const sw = useRef({ amp: 0, t: 0 });
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const s2 = sw.current;
    const target = sway && !rig.current?.started ? 1 : 0;
    s2.amp += (target - s2.amp) * Math.min(1, dt * (target ? 0.6 : 3));
    s2.t += dt;
    g.rotation.set(
      tilt.x + s2.amp * 0.04 * Math.sin(s2.t * 0.7),
      tilt.y + s2.amp * 0.06 * Math.sin(s2.t * 0.5 + 1.2),
      tilt.z,
    );
  });
  return (
    <group position={[piece.cx, piece.cy, 0]}>
      <group ref={ref} rotation={[tilt.x, tilt.y, tilt.z]}>
        <group position={[-piece.cx, -piece.cy, 0]}>{children}</group>
      </group>
    </group>
  );
}
/** the envelope's walls: the back and the pocket around the card */
const WRAP_DEPTH = 0.05;

function Wrap({
  piece,
  d,
  theme,
  tx,
  flapU,
  flapRef,
  sealRef,
  vellumRef,
  cardRef,
  glossRef,
  onSealTap,
  ...sealRefs
}: {
  piece: PieceWorld;
  d: EnvelopeDims;
  theme: ResolvedTheme;
  tx: Textures;
  flapU: FlapUniforms;
  flapRef: RefObject<THREE.Group | null>;
  sealRef: RefObject<THREE.Group | null>;
  vellumRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial> | null>;
  cardRef: RefObject<THREE.Group | null>;
  glossRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null>;
  onSealTap?: () => void;
} & SealRefs) {
  const { cx, cy, W, H, seal } = piece;
  // everything below is in the envelope's own space: its centre is 0, 0
  const hx = -W / 2; // the hinge: the left edge
  const sealLocal: [number, number] = [seal.x - cx - hx, seal.y - cy];
  const apex = sealLocal[0] + seal.r * 0.2;
  const sealY = sealLocal[1];
  const g = useMemo(() => {
    // the flap covers about nine tenths of the envelope, its edge notched in
    // to the seal; the vellum fills the notch and the strip beside it
    const edgeX = W * WRAP_FLAP_EDGE;
    const flapPts: Pt[] = [
      [0, H / 2],
      [edgeX, H / 2],
      [apex, sealY],
      [edgeX, -H / 2],
      [0, -H / 2],
    ];
    const box = { x0: 0, y0: -H / 2, x1: edgeX, y1: H / 2 };
    const vellumPts: Pt[] = [
      [edgeX, H / 2],
      [W, H / 2],
      [W, -H / 2],
      [edgeX, -H / 2],
      [apex, sealY],
    ];
    // the vellum's print at its own proportions (560 × 2048), from the right edge
    const vellumBox = { x0: W - H * (560 / 2048), y0: -H / 2, x1: W, y1: H / 2 };
    // the flap's paper has a thickness: its edge, under the printed face
    const edge = new THREE.ExtrudeGeometry(new THREE.Shape(flapPts.map(([x, y]) => V2(x, y))), {
      depth: 0.012,
      bevelEnabled: false,
    });
    edge.translate(0, 0, -0.0145); // its top a little under the printed face (no z-fighting)
    return {
      flap: polygonWorldUv(flapPts),
      edge,
      sprigs: polygon(flapPts, box),
      vellum: polygon(vellumPts, vellumBox),
    };
  }, [W, H, apex, sealY]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);

  const m = useMemo(() => {
    const paper = paperMaterial(theme, tx);
    // the walls' cut edges, a shade deeper than the face
    const wall = paperMaterial(theme, tx, {
      color: new THREE.Color(theme.paper.color).multiplyScalar(0.72),
    });
    const flap = flapMaterial(theme, tx, flapU);
    const liner = new THREE.MeshStandardMaterial({
      color: theme.liner.color,
      metalness: theme.liner.metalness,
      roughness: theme.liner.roughness,
    });
    const sprigs = new THREE.MeshStandardMaterial({
      map: tx.flapSprigs ?? null,
      transparent: true,
      depthWrite: false,
      roughness: 0.45,
      metalness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const vellum = new THREE.MeshPhysicalMaterial({
      map: tx.vellum ?? null,
      transparent: true,
      roughness: 0.4,
      sheen: 0.7,
      sheenColor: new THREE.Color("#ffffff"),
      clearcoat: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    return { paper, wall, flap, liner, sprigs, vellum };
  }, [theme, tx, flapU]);

  const cardW = W * 0.78;
  const cardH = cardW / (tx.card.aspect || 0.6);
  const cardDims = { ...d, cardW, cardH };
  const shadowTex = useMemo(() => contactShadowTexture(), []);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  const tap = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSealTap?.();
  };
  const top = WRAP_DEPTH; // the envelope's front face, above its back
  return (
    <>
      {/* the soft pool of shadow right under it, on the satin */}
      <mesh position={[cx + 0.08, cy - 0.12, Z.satin + 0.0008]} scale={[W * 1.35, H * 1.2, 1]}>
        <planeGeometry />
        <meshBasicMaterial
          color="#14040a"
          alphaMap={shadowTex}
          transparent
          opacity={0.45}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group position={[cx, cy, WRAP_LIFT]}>
        {/* the envelope's body: a shallow box, open at the front where the card sits */}
        <mesh
          position={[0, 0, top / 2]}
          material={[m.wall, m.wall, m.wall, m.wall, m.paper, m.paper]}
          castShadow
          receiveShadow
          onClick={tap}
        >
          <boxGeometry args={[W, H, top]} />
        </mesh>
        {/* the card, sitting in it */}
        <group ref={cardRef} position={[hx + W * 0.18 + cardW / 2, 0, top + 0.004]} onClick={tap}>
          <Card d={cardDims} theme={theme} tx={tx} glossRef={glossRef} />
        </group>
        <mesh
          ref={vellumRef}
          geometry={g.vellum as unknown as THREE.PlaneGeometry}
          material={m.vellum}
          position={[hx, 0, top + 0.009]}
          onClick={tap}
        />
        {/* the flap, hinged on the left edge, carrying the seal */}
        <group ref={flapRef} position={[hx, 0, top + 0.024]}>
          <mesh
            geometry={g.edge}
            material={[m.liner, m.wall]}
            castShadow
            receiveShadow
            onClick={tap}
          />
          <mesh geometry={g.flap} material={m.flap} castShadow receiveShadow onClick={tap} />
          <mesh geometry={g.sprigs} material={m.sprigs} position={[0, 0, 0.0004]} />
          <SealMount
            sealRef={sealRef}
            position={[sealLocal[0], sealLocal[1], 0.0026]}
            onSealTap={onSealTap}
          >
            <Seal d={{ ...d, sealR: seal.r }} theme={theme} tx={tx} {...sealRefs} />
          </SealMount>
        </group>
      </group>
    </>
  );
}

/** the tall pieces' wax seal: tapping it opens the envelope */
function SealMount({
  sealRef,
  position,
  onSealTap,
  children,
}: {
  sealRef: RefObject<THREE.Group | null>;
  position: [number, number, number];
  onSealTap?: () => void;
  children: React.ReactNode;
}) {
  return (
    <group
      ref={sealRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (sealRef.current) sealRef.current.userData.opened = true;
        document.body.style.cursor = "";
        onSealTap?.();
      }}
      onPointerOver={() => {
        if (!sealRef.current?.userData.opened) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {children}
    </group>
  );
}

/* ================================================================ gate === */

/** a door's card stock: thick, its edges gilded */
const DOOR_T = 0.03;
/** the doors rest a hair apart, so the seam and the paper's thickness show */
const GATE_AJAR = 0.045;

/** a rectangle's outline, counter-clockwise */
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/**
 * The outline of a door, inset by i, in the door's own space: its hinge,
 * on the piece's outer edge, is x = 0 (side −1: the left door, reaching
 * right to the seam; 1: the right door, reaching left).
 */
function doorOutline(W: number, H: number, seam: number, i: number, side: -1 | 1): Pt[] {
  const reach = W / 2 - seam - i;
  return side < 0 ? rect(i, -H / 2 + i, reach, H / 2 - i) : rect(-reach, -H / 2 + i, -i, H / 2 - i);
}

/** the whole piece's outline, inset by i */
const pieceOutline = (W: number, H: number, i: number) =>
  rect(-W / 2 + i, -H / 2 + i, W / 2 - i, H / 2 - i);

const shapeOf = (pts: Pt[]) => new THREE.Shape(pts.map(([x, y]) => V2(x, y)));

/** an embossed rule: the band between two insets of the outline, raised and bevelled */
function embossedRule(outer: Pt[], inner: Pt[], height: number) {
  const s = shapeOf(outer);
  s.holes.push(new THREE.Path(inner.map(([x, y]) => V2(x, y))));
  const bevel = height * 0.6;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: height - bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: Math.min(bevel, 0.0035),
    bevelSegments: 2,
    curveSegments: 4,
  });
  return g;
}

/**
 * Modern Royalty and Terracotta & Gold: a tall envelope that fills
 * the screen and opens like a gate. Two doors of thick card, their edges
 * gilded, each with a raised gold double frame, meet at a seam down the
 * middle, resting a hair ajar; a satin ribbon runs across them and the wax
 * seal sits on the seam, holding them shut. The card waits inside.
 * Opening: the seal cracks, the doors swing open to the left and the right
 * (the seal goes with the left one), the card rises towards you.
 */
function Gate({
  piece,
  d,
  theme,
  tx,
  leftRef,
  rightRef,
  sealRef,
  cardRef,
  glossRef,
  onSealTap,
  ...sealRefs
}: {
  piece: PieceWorld;
  d: EnvelopeDims;
  theme: ResolvedTheme;
  tx: Textures;
  leftRef: RefObject<THREE.Group | null>;
  rightRef: RefObject<THREE.Group | null>;
  sealRef: RefObject<THREE.Group | null>;
  cardRef: RefObject<THREE.Group | null>;
  glossRef: RefObject<THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null>;
  onSealTap?: () => void;
} & SealRefs) {
  const { cx, cy, W, H, seal } = piece;
  const half = W / 2;
  const seam = 0.004; // half the gap between the doors
  const bandH = seal.r * 1.05;
  const sealY = seal.y - cy;

  const g = useMemo(() => {
    const bevel = 0.006;
    const doorGeo = (side: -1 | 1) => {
      const geo = new THREE.ExtrudeGeometry(shapeOf(doorOutline(W, H, seam, 0, side)), {
        depth: DOOR_T - 2 * bevel,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 4,
      });
      geo.translate(0, 0, -(DOOR_T - 2 * bevel) / 2);
      return geo;
    };
    const rules = (side: -1 | 1) => {
      const o = (i: number) => doorOutline(W, H, seam, i, side);
      return [
        embossedRule(o(W * 0.045), o(W * 0.058), 0.007),
        embossedRule(o(W * 0.072), o(W * 0.077), 0.005),
      ];
    };
    // the back: one piece, a gold frame inside it
    const back = new THREE.ExtrudeGeometry(shapeOf(pieceOutline(W, H, 0)), {
      depth: WRAP_DEPTH,
      bevelEnabled: false,
      curveSegments: 4,
    });
    return {
      left: doorGeo(-1),
      right: doorGeo(1),
      leftRules: rules(-1),
      rightRules: rules(1),
      leftLiner: new THREE.ShapeGeometry(shapeOf(doorOutline(W, H, seam, 0.002, -1))),
      rightLiner: new THREE.ShapeGeometry(shapeOf(doorOutline(W, H, seam, 0.002, 1))),
      back,
      backRule: embossedRule(pieceOutline(W, H, W * 0.04), pieceOutline(W, H, W * 0.048), 0.004),
    };
  }, [W, H]);
  useEffect(
    () => () => {
      for (const v of Object.values(g)) {
        if (Array.isArray(v)) v.forEach((x) => x.dispose());
        else v.dispose();
      }
    },
    [g],
  );

  const m = useMemo(() => {
    const paper = paperMaterial(theme, tx);
    const gold = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.card.border).lerp(new THREE.Color("#f3d88f"), 0.25),
      metalness: 1,
      roughness: 0.26,
    });
    const liner = new THREE.MeshStandardMaterial({
      color: theme.liner.color,
      metalness: theme.liner.metalness,
      roughness: theme.liner.roughness,
      side: THREE.BackSide,
    });
    // inside, behind the card: the liner's colour on plain paper (a foil
    // liner would fill the screen with flat gold once the doors are open)
    const inner = new THREE.MeshStandardMaterial({
      color:
        theme.liner.metalness > 0.5
          ? new THREE.Color(theme.paper.color).lerp(new THREE.Color(theme.liner.color), 0.2)
          : theme.liner.color,
      normalMap: tx.paper.normalMap,
      normalScale: V2(0.25),
      roughness: 0.92,
    });
    const ribbon = satinMaterial(theme.style.vellum ?? theme.liner.color);
    return { paper, gold, liner, inner, ribbon };
  }, [theme, tx]);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);

  // the card stands inside the gold frame
  const cardTop = H / 2 - W * 0.07;
  const cardBottom = -H / 2 + W * 0.07;
  const aspect = tx.card.aspect || 0.7;
  const cardH = Math.min(cardTop - cardBottom, (W * 0.8) / aspect);
  const cardDims = { ...d, cardW: cardH * aspect, cardH };
  const shadowTex = useMemo(() => contactShadowTexture(), []);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  const tap = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSealTap?.();
  };
  const top = WRAP_DEPTH;
  const doorZ = top + 0.004 + DOOR_T / 2;
  const face = DOOR_T / 2; // the door's printed face, above its centre
  const door = (side: -1 | 1) => (
    <>
      <mesh
        geometry={side < 0 ? g.left : g.right}
        material={[m.paper, m.gold]}
        castShadow
        receiveShadow
        onClick={tap}
      />
      <mesh
        geometry={side < 0 ? g.leftLiner : g.rightLiner}
        material={m.liner}
        position={[0, 0, -face - 0.002]}
      />
      {(side < 0 ? g.leftRules : g.rightRules).map((r, i) => (
        <mesh key={i} geometry={r} material={m.gold} position={[0, 0, face]} castShadow />
      ))}
      <mesh
        position={[(-side * half) / 2, sealY, face + 0.006]}
        material={m.ribbon}
        castShadow
        receiveShadow
        onClick={tap}
      >
        <boxGeometry args={[half, bandH, 0.006]} />
      </mesh>
    </>
  );
  return (
    <>
      {/* the soft pool of shadow right under it, on the satin */}
      <mesh position={[cx + 0.08, cy - 0.12, Z.satin + 0.0008]} scale={[W * 1.35, H * 1.2, 1]}>
        <planeGeometry />
        <meshBasicMaterial
          color="#1a120c"
          alphaMap={shadowTex}
          transparent
          opacity={0.42}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group position={[cx, cy, WRAP_LIFT]}>
        {/* the back the doors close over, gilded at its edge */}
        <mesh
          geometry={g.back}
          material={[m.inner, m.gold]}
          castShadow
          receiveShadow
          onClick={tap}
        />
        <mesh geometry={g.backRule} material={m.gold} position={[0, 0, top]} />
        <group ref={cardRef} position={[0, (cardTop + cardBottom) / 2, top + 0.003]} onClick={tap}>
          <Card d={cardDims} theme={theme} tx={tx} glossRef={glossRef} />
        </group>
        {/* the left door, hinged on the left edge; the seal rides on it */}
        <group ref={leftRef} position={[-W / 2, 0, doorZ]} rotation={[0, -GATE_AJAR, 0]}>
          {door(-1)}
          <SealMount
            sealRef={sealRef}
            position={[half, sealY, face + 0.0095]}
            onSealTap={onSealTap}
          >
            <Seal d={{ ...d, sealR: seal.r }} theme={theme} tx={tx} {...sealRefs} />
          </SealMount>
        </group>
        {/* the right door, hinged on the right edge */}
        <group ref={rightRef} position={[W / 2, 0, doorZ]} rotation={[0, GATE_AJAR, 0]}>
          {door(1)}
        </group>
      </group>
    </>
  );
}
