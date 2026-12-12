/* eslint-disable */
// Furry Helix Ribbon — Originkit

// Delivered by Originkit · stack: nextjs
"use client";

const RenderTarget = {
  current: () => "preview",
  hasRestrictions: () => false,
  canvas: "canvas",
  export: "export",
  preview: "preview",
  thumbnail: "thumbnail",
};

"use client"

/**
 * ChinchillaRind — a grey-furred ball peeled into one helical ribbon wound
 * about two and a half times round a dark pebbled core. It turns on its axis,
 * so the almond-shaped gaps between the windings screw down its face.
 *
 * Refined from the user's FurryHelixRibbon (every control and key kept) to
 * match a ten-frame reference loop of a long-haired spiral peel:
 *  - Geometry was fitted to the frames, first on gap outlines and then by
 *    image correlation over a full spin: one ribbon, ~67° pitch, gap 34 % of
 *    it, camera 9° above, axis leaning 3°. The reference never shows
 *    background through the ball, so the gaps open onto a core, not a void.
 *  - Fur is strands in clumps that follow the ribbon, criss-cross in the skin's
 *    plane and arc back toward it; the upper lip of every gap carries a
 *    splayed white fringe, the scanning-microscope look of the reference.
 *
 * Built as three things, all generated here:
 *  - the shell: ribbon mesh (outer skin, inner face, cut walls) round a core
 *    sphere. Pebbled faces are lit only through the gaps: each pixel casts one
 *    analytic ray to the light and asks whether it leaves through a ribbon.
 *  - the fur: one curved, tapered strand per hair, drawn as a single indexed
 *    draw with no vertex attributes. Each strand reads its root from a float
 *    texture by gl_VertexID, so software GL pays no per-instance cost. MSAA
 *    plus alpha-to-coverage gives order-independent edges with a depth
 *    buffer, so back hair never paints over front hair.
 *  - the pointer: the ball leans toward it, the fur under it is combed along
 *    the stroke and parts around it, a press ruffles a ring of fur outward
 *    and winds the spin up.
 */

import * as React from "react"
/** Tuning values. Stripped at publish; the tuned values are baked in here. */
const ADVANCED_DEFAULTS = {
    periodMs: 3000,
    bands: 1,
    gap: 34,
    poleLimit: 84,
    taper: 20,
    cameraTilt: 9,
    fov: 30,
    axisLean: -3,
    offsetX: 0,
    offsetY: 0,
    strandTilt: 55,
    comb: 120,
    edgeSplay: 35,
    strandWidth: 28,
    lengthJitter: 60,
    rootColor: "#2A2A2A",
    skinColor: "#262626",
    innerColor: "#FFF300",
    lightAngle: -20,
    lightElevation: 40,
    ambient: 32,
    specular: 70,
    shine: 30,
    speckle: 60,
    speckleSize: 55,
    tiltMax: 15,
    pressBoost: 100,
    hoverBoost: 100,
    brushReach: 30,
    ruffle: 60,
    seed: 7,
    hover: 50,
    grain: 0,
    vignette: 0,
}

// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, any> = { advanced: ADVANCED_DEFAULTS }
function withMovedControls(props: any): any {
    const out = { ...props }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) out[k] = props?.[g]?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] ?? {}), [k]: out[k] }
    }
    return out
}
// ── /moved controls ──

type Advanced = typeof ADVANCED_DEFAULTS

/** Placement: Angle rolls the view, Tilt leans the ball about the screen's
 *  horizontal axis. X/Y offsets are Advanced → Offset X / Offset Y. */
const DEFAULT_PLACEMENT = { angle: 0, tilt: 0 }

/** Core group: show the pebbled ball, its colour (also the shell's inner
 *  face), and the light it gives off. */
const DEFAULT_CORE = { show: true, color: "#FFF300", glow: 60 }

export interface ChinchillaRindProps {
    background?: string
    /** Ribbon crossings down the front of the ball, both ends included. */
    turns?: number
    /** The core group: Show, Colour, Glow. */
    coreLook?: Partial<typeof DEFAULT_CORE>
    /** Older instances: read when the Core group has never been opened. */
    core?: boolean
    innerColor?: string
    /** Diameter of the ball, fur included, at the 1200 × 800 reference frame. */
    size?: number
    furLength?: number
    furDensity?: number
    baseColor?: string
    color?: string
    /** Light the core gives off: a rim glow round it and a halo on the shell behind. */
    glow?: number
    placement?: Partial<typeof DEFAULT_PLACEMENT>
    /** Strength of every pointer response (lean, comb, ruffle, press spin). */
    hover?: number
    speed?: number
    advanced?: Partial<Advanced>
    style?: React.CSSProperties
}

const REF_W = 1200
const REF_H = 800
const REF_ASPECT = REF_W / REF_H
/** Hair length at Fur Length 100 %, in ball radii. */
const FUR_LEN_MAX = 0.7
/** How far combed fur stands proud of the skin, per unit of hair length. */
const FUR_REACH = 0.6
/** Body radius (px) at the reference frame and default size; strand width is quoted at it. */
const REF_RADIUS_PX = 480 / 2 / (1 + 0.5 * FUR_LEN_MAX * FUR_REACH)
/** Canvas box around the ball, as a multiple of Size: room for splayed and brushed tips. */
const BOX_MARGIN = 1.22
/** Shell thickness, in radii: the dark cut wall between the fringe and the inside. */
const SHELL_THICK = 0.035
/** Radius of the pebbled core the ribbons wrap: the reference never shows
 *  background through the ball, only this dark floor through the gaps. */
const CORE_R = 0.8
/** Spin phase of the first reference frame; held for thumbnails and reduced motion. */
const REST_ROT = 240
/** Most device pixels the canvas may hold. */
const MAX_PIXELS = 2.4e6
/** Quality ladder: buffer scale and the share of strands drawn at each step.
 *  Strands are stored in random order, so a prefix is an even thinning; the
 *  survivors widen to keep the coat's cover. */
const LEVELS = [1, 0.85, 0.72, 0.6]
const HAIR_SHARE = [1, 0.85, 0.7, 0.55]
/** How far a combed strand still rises off the skin (tip direction = lift·n + comb·east). */
const HAIR_LIFT = -0.08
/** How hard clump tips gather over the clump centre (0 loose, 1 one point). */
const CLUMP_PULL = 0.4
/** Hairs per clump, and the clump's radius on the skin in ball radii. */
const CLUMP_SIZE = 5
const CLUMP_R = 0.035
/** Edge-on brightening, the scanning-microscope look of the reference. */
const SEM_EDGE = 1.2
/** How far the upper-lip fringe whitens toward the Highlight colour. */
const FRINGE = 0.9
const HAIR_VERTS = 10 // 5 rows × 2 sides: 4 tapered segments per strand
const MAX_STRANDS = 1000 + 100 * 220
const DATA_W = 1024

const TAU = Math.PI * 2
const DEG = Math.PI / 180
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const sstep = (e0: number, e1: number, x: number) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)
}
const num = (v: unknown, d: number) =>
    typeof v === "number" && isFinite(v) ? v : d

function mulberry32(a: number) {
    return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const colorCache = new Map<string, number[]>()
function rgb(input: unknown, fallback: string): number[] {
    let s = typeof input === "string" && input.trim() ? input.trim() : fallback
    const m = /^var\([^,]+,\s*(.+)\)$/.exec(s)
    if (m) s = m[1].trim()
    const hit = colorCache.get(s)
    if (hit) return hit
    let out = [0, 0, 0]
    // Six digits first: tried the other way round, "#7D7D7D" matched as "#7D7"
    // and the grey fur rendered green.
    const hex = /^#([0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(s)
    if (hex) {
        let h = hex[1]
        if (h.length === 3)
            h = h
                .split("")
                .map((c) => c + c)
                .join("")
        out = [
            parseInt(h.slice(0, 2), 16) / 255,
            parseInt(h.slice(2, 4), 16) / 255,
            parseInt(h.slice(4, 6), 16) / 255,
        ]
    } else {
        const n = s.match(/[\d.]+/g)
        if (s.startsWith("rgb") && n && n.length >= 3)
            out = [+n[0] / 255, +n[1] / 255, +n[2] / 255]
        else if (s !== fallback) return rgb(fallback, fallback)
    }
    colorCache.set(s, out)
    return out
}

// ─── Shaders ────────────────────────────────────────────────────────────────

/** Ribbon geometry, shared by every pass. Same model as FurryHelixRibbon:
 *  band b's centre line climbs uRate radians of latitude per radian of
 *  azimuth; v ∈ [-1, 1] crosses it; the width eases to uTaper at the ends. */
const GEO = `
#define TAU 6.28318530718
uniform float uThetaMax;
uniform float uRate;
uniform float uPhiBot;
uniform float uHW;
uniform float uBands;
uniform float uTaper;
float bandW(float a) {
    float e = smoothstep(0.0, 0.16, a) * smoothstep(0.0, 0.16, 1.0 - a);
    return uHW * mix(uTaper, 1.0, e);
}
float bandPhi(float a, float v) {
    return uPhiBot + uRate * a * uThetaMax + v * bandW(a);
}
`

const PROJ = `
uniform mat3 uM;
uniform float uCamD;
uniform float uScale;
uniform vec2 uRoll;
vec3 sph(float th, float ph) {
    return vec3(cos(ph) * sin(th), sin(ph), cos(ph) * cos(th));
}
vec3 bandPoint(float a, float v, float b) {
    return sph(a * uThetaMax + b * TAU / uBands, bandPhi(a, v));
}
// Perspective from an eye at z = uCamD, then the Placement roll (clockwise).
vec4 project(vec3 p) {
    float w = max((uCamD - p.z) / uCamD, 0.05);
    vec2 q = p.xy * uScale;
    q = vec2(uRoll.x * q.x + uRoll.y * q.y, -uRoll.y * q.x + uRoll.x * q.y);
    return vec4(q, -p.z * 0.25 * w, w);
}
`

const SHELL_VS = `#version 300 es
${GEO}
${PROJ}
uniform float uThick;
in vec4 aShell;
out vec3 vObj;
out vec3 vView;
out vec2 vUV;
flat out int vKind;
void main() {
    int kind = int(aShell.w + 0.5);
    if (kind == 4) {
        // Core: (azimuth 0..1, latitude 0..1) on a sphere inside the ribbons.
        float lat = (aShell.y - 0.5) * 3.14159265;
        vec3 o = sph(aShell.x * TAU, lat) * ${CORE_R.toFixed(3)};
        vObj = o;
        vView = uM * o;
        vUV = vec2(aShell.x, lat * ${CORE_R.toFixed(3)});
        vKind = 3;
        gl_Position = project(vView);
        return;
    }
    float r = (kind == 1 || kind == 3) ? 1.0 - uThick : 1.0;
    vec3 o = bandPoint(aShell.x, aShell.y, aShell.z) * r;
    vObj = o;
    vView = uM * o;
    // Pebble chart: arc length along the centre line (closed form of the
    // integral of cos(phi) d(theta)) by arc length across it.
    float ph = bandPhi(aShell.x, 0.0);
    float along = (sin(ph) - sin(uPhiBot)) / max(uRate, 1e-4);
    vUV = vec2(along + aShell.z * 7.31, aShell.y * bandW(aShell.x));
    vKind = kind >= 2 ? 2 : kind;
    gl_Position = project(vView);
}
`

const SHELL_FS = `#version 300 es
precision highp float;
precision highp int;
${GEO}
uniform vec3 uLightV;
uniform vec3 uLightO;
uniform vec3 uSkin;
uniform vec3 uInner;
uniform float uAmb;
uniform float uSpeck;
uniform float uCell;
uniform float uGlow;
uniform float uCamD;
uniform sampler2D uPebble;
in vec3 vObj;
in vec3 vView;
in vec2 vUV;
flat in int vKind;
out vec4 outColor;
// Signed latitude distance to the nearest ribbon (positive on a ribbon).
float bandSD(vec3 p) {
    float th = atan(p.x, p.z + 1e-6);
    float ph = asin(clamp(p.y / max(length(p), 1e-4), -1.0, 1.0));
    float best = -1e3;
    for (int b = 0; b < 4; b++) {
        if (float(b) >= uBands) break;
        float base = th - float(b) * TAU / uBands;
        float k0 = floor(((ph - uPhiBot) / max(uRate, 1e-4) - base) / TAU + 0.5);
        for (int j = -1; j <= 1; j++) {
            float tp = base + TAU * (k0 + float(j));
            float a = tp / uThetaMax;
            float d = bandW(clamp(a, 0.0, 1.0)) - abs(ph - (uPhiBot + uRate * tp));
            float over = max(-a, a - 1.0) * uThetaMax * max(cos(ph), 0.05);
            best = max(best, min(d, -over));
        }
    }
    return best;
}
void main() {
    vec3 col;
    if (vKind == 0) {
        vec3 n = normalize(vView);
        col = uSkin * (uAmb + (1.0 - uAmb) * max(dot(n, uLightV), 0.0));
    } else if (vKind == 1 || vKind == 3) {
        // Pebbled faces: the shell's inside, and the core it wraps.
        bool core = vKind == 3;
        vec3 nOut = normalize(vObj);
        vec3 e1 = vec3(nOut.z, 0.0, -nOut.x);
        float l1 = length(e1);
        e1 = l1 > 1e-4 ? e1 / l1 : vec3(1.0, 0.0, 0.0);
        vec3 e2 = cross(nOut, e1);
        // The core's chart wraps a whole number of tiles, so it has no seam.
        vec2 uv = core
            ? vec2(vUV.x * max(floor(TAU * ${CORE_R.toFixed(3)} / uCell + 0.5), 1.0), vUV.y / uCell)
            : vUV / uCell;
        vec4 t = texture(uPebble, uv);
        vec2 slope = (t.xy * 2.0 - 1.0) * 2.4;
        vec3 n = normalize((core ? nOut : -nOut) + slope.x * e1 + slope.y * e2);
        // One ray to the light: lit only where it leaves the shell through a gap.
        vec3 p = vObj;
        float pl = dot(p, uLightO);
        float tx = -pl + sqrt(max(pl * pl - dot(p, p) + 1.0, 0.0));
        float lit = 1.0 - smoothstep(-0.12, 0.12, bandSD(p + uLightO * tx));
        float dif = max(dot(n, uLightO), 0.0);
        float h = t.z;
        float cav = mix(1.0 - uSpeck * 0.85, 1.0 + uSpeck * 0.35, h);
        // Soft light through the gaps over a dim bounce that fades toward the
        // back of the bowl; the pebbles catch it on their upper sides.
        float bounce = 0.3 + 0.3 * smoothstep(-1.0, 0.6, vView.z);
        col = uInner * (bounce * (0.6 + 0.6 * dif) + 1.1 * dif * lit) * cav;
        // Glow: the core gives off light of its own, brightest at its rim,
        // and throws a halo onto the bowl behind it, round its silhouette.
        if (core) {
            float rim = 1.0 - max(normalize(vView).z, 0.0);
            col += uInner * uGlow * (0.35 + 1.4 * rim * rim);
        } else {
            vec2 q = vView.xy * uCamD / max(uCamD - vView.z, 0.05);
            float rc = ${CORE_R.toFixed(3)} * uCamD / sqrt(max(uCamD * uCamD - ${(CORE_R * CORE_R).toFixed(3)}, 1e-3));
            float d = max(length(q) - rc, 0.0);
            col += uInner * uGlow * (0.25 + 1.2 * exp(-d * d / 0.03));
        }
    } else {
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        col = uSkin * (0.35 + 0.4 * abs(dot(n, uLightV)));
        // Cut walls catch the core's glow, most on their inner edge.
        float deep = smoothstep(0.0, ${SHELL_THICK.toFixed(3)}, 1.0 - length(vObj));
        col += uInner * uGlow * (0.15 + 0.6 * deep);
    }
    outColor = vec4(max(col, vec3(0.0)), 1.0);
}
`

const HAIR_VS = `#version 300 es
${GEO}
${PROJ}
uniform highp sampler2D uData;
uniform float uLen;
uniform float uLenJit;
uniform float uTilt;
uniform float uComb;
uniform float uSplay;
uniform float uWidthPx;
uniform float uPxClip;
uniform vec3 uLightV;
uniform float uAmb;
uniform float uShine;
uniform float uSpecK;
uniform vec3 uRootCol;
uniform vec3 uBodyCol;
uniform vec3 uTipCol;
uniform vec4 uBrush;
uniform vec2 uStroke;
uniform vec4 uRipple;
uniform float uGlow;
uniform vec3 uGlowCol;
#define HAIR_LIFT ${HAIR_LIFT.toFixed(3)}
#define CLUMP_PULL ${CLUMP_PULL.toFixed(3)}
#define SEM_EDGE ${SEM_EDGE.toFixed(3)}
#define FRINGE ${FRINGE.toFixed(3)}
out vec3 vCol;
out float vSide;
out float vHalfPx;
out float vCov;
vec2 unroll(vec2 d) {
    return vec2(uRoll.x * d.x - uRoll.y * d.y, uRoll.y * d.x + uRoll.x * d.y);
}
void main() {
    int id = gl_VertexID / ${HAIR_VERTS};
    int j = gl_VertexID - id * ${HAIR_VERTS};
    float s = float(j >> 1) * 0.25;
    float side = float(j & 1) * 2.0 - 1.0;
    int t0 = id * 2;
    ivec2 tc = ivec2(t0 & ${DATA_W - 1}, t0 >> ${Math.log2(DATA_W)});
    vec4 A = texelFetch(uData, tc, 0);
    vec4 R = texelFetch(uData, tc + ivec2(1, 0), 0);
    float band = floor(A.z + 1e-3);
    float bright = fract(A.z) * 2.0;
    vec3 n = bandPoint(A.x, A.y, band);
    vec3 nV = uM * n;
    vec3 eye = vec3(0.0, 0.0, uCamD);
    float edge = smoothstep(0.62, 1.0, abs(A.y));
    vCol = vec3(0.0);
    vSide = 0.0;
    vHalfPx = 1.0;
    vCov = 0.0;
    // Far side: hidden by the shell unless it is fringe showing through a gap.
    if (dot(nV, normalize(eye - nV)) < -0.45 && edge < 0.15) {
        gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        return;
    }
    float th = atan(n.x, n.z + 1e-6);
    vec3 t1 = vec3(cos(th), 0.0, -sin(th));
    vec3 t2 = cross(n, t1);
    // Each clump's flow turns up to ±uTilt·1.3 rad in the skin's plane (the
    // reference's criss-cross), but never down over a lower lip, or the gap
    // the reference keeps open closes. A quarter of the clumps bristle up.
    float ang = (R.y * 2.0 - 1.0) * uTilt * 1.3;
    float bristle = step(0.88, fract(R.z * 7.13 + R.y * 3.7));
    float south = 1.0 - smoothstep(-0.9, -0.4, A.y);
    ang = mix(ang, max(ang, -0.12), south);
    // Flow follows the ribbon as it climbs (cos φ·east + rate·north), so
    // hair at a lip runs along it rather than straight east across the gap.
    vec3 along = normalize(cos(asin(clamp(n.y, -1.0, 1.0))) * t1 + uRate * t2);
    vec3 across = cross(n, along);
    vec3 flow = cos(ang) * along + sin(ang) * across;
    vec2 jit = vec2(R.x * 2.0 - 1.0, 0.0) * uTilt;
    float len = uLen * (1.0 - 0.5 * uLenJit + uLenJit * R.z) * mix(1.0, 0.7, edge);

    // Pointer, measured at the root in screen space.
    vec4 rc = project(nV);
    vec2 pr = rc.xy / rc.w;
    vec2 rel = pr - uBrush.xy;
    float wB = exp(-dot(rel, rel) / max(uBrush.z * uBrush.z, 1e-6));
    vec2 pushS = (uStroke + rel / max(length(rel), 1e-3) * uBrush.w) * wB;
    float ring = 0.0;
    if (uRipple.w > 0.0) {
        float rd = length(pr - uRipple.xy) - uRipple.z;
        ring = uRipple.w * exp(-rd * rd / 0.008);
    }

    // Strand: leaves the skin near the normal, then lies over along the comb
    // (eastward, the way the ribbons run); fringe hairs splay over the gap.
    // Strands come in clumps sharing one lean, and their tips gather over the
    // clump's centre: that is what makes the coat read as spiky tufts.
    // The fringe stands up off each ribbon's upper (north) lip, lit and seen
    // from above as the reference's white rim; the lower lip only droops a
    // little, so the gap below it stays open.
    float splay = A.y > 0.0 ? uSplay : -0.25 * uSplay;
    vec3 d0 = normalize(n * (0.75 + 0.3 * jit.x + bristle) + 0.9 * uComb * flow);
    vec3 d1 = n * (HAIR_LIFT + 0.25 * jit.x + 0.6 * bristle) + uComb * flow + edge * splay * t2;
    len *= 1.0 - 0.35 * bristle;
    d1 = normalize(mix(d1, n * 2.5, clamp(ring, 0.0, 1.0)));
    len *= 1.0 + 0.3 * ring;
    vec3 toClump = t1 * A.w + t2 * R.w;
    vec3 r0 = n * 0.995;
    vec3 c1 = r0 + d0 * len * 0.4;
    // Curl: the tip half bends on round to one side, so strands arc like the
    // reference's rather than running ruler-straight.
    float curl = (fract(R.x * 5.31 + R.y * 2.17) * 2.0 - 1.0) * 0.35;
    vec3 e1 = c1 + normalize(d1 + curl * across) * len * 0.7 + toClump * CLUMP_PULL;
    vec3 pushV = vec3(unroll(pushS), 0.0) * 1.1 - nV * 0.35 * length(pushS);
    float s2 = s < 0.9 ? s + 0.1 : s - 0.1;
    vec3 P = uM * mix(mix(r0, c1, s), mix(c1, e1, s), s) + pushV * len * s * s;
    vec3 P2 = uM * mix(mix(r0, c1, s2), mix(c1, e1, s2), s2) + pushV * len * s2 * s2;
    vec3 T = (P2 - P) * (s2 > s ? 1.0 : -1.0);
    T = T / max(length(T), 1e-6);

    // Shading: Kajiya-Kay diffuse and sheen, darkened toward the root by the
    // pile, brighter where the coat is seen edge-on.
    vec3 L = uLightV;
    vec3 V = normalize(eye - P);
    float shade = smoothstep(-0.35, 0.85, dot(nV, L));
    float tl = dot(T, L);
    float kd = sqrt(max(1.0 - tl * tl, 0.0));
    vec3 H = normalize(L + V);
    float th2 = dot(T, H);
    float ks = pow(sqrt(max(1.0 - th2 * th2, 0.0)), uShine);
    float occl = mix(0.25, 1.0, pow(s, 0.7));
    float graze = 1.0 - abs(dot(nV, V));
    vec3 base = mix(uRootCol, uBodyCol, smoothstep(0.0, 0.5, s)) * (0.55 + 0.9 * bright);
    vec3 col = base * (uAmb + (1.0 - uAmb) * kd * shade) * occl;
    col += uTipCol * ks * uSpecK * shade * smoothstep(0.1, 0.9, s);
    col *= 1.0 + SEM_EDGE * graze * graze;
    // The upper-lip fringe is the brightest thing in the reference: seen
    // from above and lit, it reads as a white rim along every gap.
    float lip = A.y > 0.0 ? edge : 0.0;
    col = mix(col, uTipCol * (0.7 + 0.3 * shade), lip * FRINGE * smoothstep(0.0, 0.45, s));
    col += uTipCol * 0.12 * ring;
    // Fur at the gap lips is lit from below by the core's glow, roots most.
    col += uGlowCol * uGlow * edge * (1.0 - s) * 0.7;

    // Screen-space ribbon of the strand's width, tapered to the tip.
    vec4 cP = project(P);
    vec4 cQ = project(P + T * 0.02);
    vec2 sd = cQ.xy / cQ.w - cP.xy / cP.w;
    float sl = length(sd);
    vec2 dir = sl > 1e-6 ? sd / sl : vec2(0.0, 1.0);
    float wpx = uWidthPx * pow(max(1.0 - s * s, 0.0), 0.7);
    float hpx = max(wpx, 1.0) * 0.5 + 0.5;
    cP.xy += vec2(-dir.y, dir.x) * side * hpx * uPxClip * cP.w;
    gl_Position = cP;
    vCol = col;
    vSide = side;
    vHalfPx = hpx;
    // Roots fade in from the pile instead of ending in square cut-offs.
    vCov = clamp(wpx, 0.0, 1.0) * min(s * 4.0, 1.0);
}
`

const HAIR_FS = `#version 300 es
precision highp float;
in vec3 vCol;
in float vSide;
in float vHalfPx;
in float vCov;
out vec4 outColor;
void main() {
    float x = abs(vSide);
    float a = clamp((1.0 - x) * vHalfPx, 0.0, 1.0) * vCov;
    vec3 c = min(vCol * (0.6 + 0.4 * sqrt(max(1.0 - x * x, 0.0))), vec3(1.0));
    // Premultiplied: alpha-to-coverage drops samples by a, the rest store c·a.
    outColor = vec4(c * a, a);
}
`

const GEO_U = ["uThetaMax", "uRate", "uPhiBot", "uHW", "uBands", "uTaper"]
const PROJ_U = ["uM", "uCamD", "uScale", "uRoll"]

// ─── Geometry builders ──────────────────────────────────────────────────────

type Geo = {
    thetaMax: number
    rate: number
    phiBot: number
    hw: number
    bands: number
    taper: number
}

/** Ribbon model from the panel values. Turns counts the ribbon crossings down
 *  the front, the part-crossings at the two capped ends included, so the
 *  pitch is 2·pole / (turns − 0.25 − gap) and the ribbons run from
 *  −(pole − hw) to pole − hw. At 3 turns this is the reference's ~67° pitch,
 *  measured between the gaps down the front of its frames. */
function geometry(turns: number, gapF: number, pole: number, taper: number, bands: number): Geo {
    const pitch = (2 * pole) / Math.max(turns - 0.25 - gapF, 0.5)
    const hw = 0.5 * pitch * (1 - gapF)
    const span = pitch * Math.max(turns - 1.25, 0.25)
    const rate = (pitch * bands) / TAU
    return { thetaMax: span / rate, rate, phiBot: -pole + hw, hw, bands, taper }
}

/** Two texels per strand: (a, v, band + brightness/2, east offset to the
 *  clump centre) and (lean x, lean y, length, north offset to the clump centre). */
function buildStrands(count: number, seed: number, g: Geo) {
    const rand = mulberry32(seed * 9973 + 17)
    const rows = Math.max(1, Math.ceil((count * 2) / DATA_W))
    const data = new Float32Array(rows * DATA_W * 4)
    let k = 0
    let guard = 0
    while (k < count && guard < count * 20) {
        guard++
        const a = rand()
        // An eighth of the clumps sit on the upper lips: that dense, splayed
        // fringe is the bright rim the reference shows along every gap.
        const v = rand() < 0.125 ? 0.8 + 0.2 * rand() : rand() * 2 - 1
        const b = Math.floor(rand() * g.bands)
        const e = sstep(0, 0.16, a) * sstep(0, 0.16, 1 - a)
        const width = g.taper + (1 - g.taper) * e
        const ph = g.phiBot + g.rate * a * g.thetaMax + v * g.hw * width
        const cph = Math.cos(ph)
        if (rand() > cph * width) continue
        const lx = rand()
        const ly = rand()
        const ln = rand()
        for (let m = 0; m < CLUMP_SIZE && k < count; m++) {
            const ang = rand() * TAU
            const rr = CLUMP_R * Math.sqrt(rand())
            const ox = Math.cos(ang) * rr
            const oy = Math.sin(ang) * rr
            const o = k * 8
            data[o] = clamp(a + ox / (g.thetaMax * Math.max(cph, 0.1)), 0, 1)
            data[o + 1] = clamp(v + oy / (g.hw * width), -1, 1)
            data[o + 2] = b + rand() * 0.499
            data[o + 3] = -ox
            data[o + 4] = clamp(lx + (rand() - 0.5) * 0.3, 0, 1)
            data[o + 5] = clamp(ly + (rand() - 0.5) * 0.3, 0, 1)
            data[o + 6] = clamp(ln + (rand() - 0.5) * 0.4, 0, 1)
            data[o + 7] = -oy
            k++
        }
    }
    return { data, rows, count: k }
}

/** Ribbon shell (outer skin, inner face, cut walls, end caps) around a core. */
function buildShell(bands: number) {
    const A = 320
    const VN = 12
    const verts: number[] = []
    const idx: number[] = []
    const grid = (nu: number, nv: number, at: (i: number, j: number) => number[]) => {
        const base = verts.length / 4
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) verts.push(...at(i, j))
        for (let j = 0; j < nv; j++)
            for (let i = 0; i < nu; i++) {
                const p = base + j * (nu + 1) + i
                idx.push(p, p + 1, p + nu + 2, p, p + nu + 2, p + nu + 1)
            }
    }
    // Core sphere first, so hiding it is a draw that starts past its indices.
    grid(96, 48, (i, j) => [i / 96, j / 48, 0, 4])
    const coreCount = idx.length
    for (let b = 0; b < bands; b++) {
        for (const layer of [0, 1]) grid(A, VN, (i, j) => [i / A, (j / VN) * 2 - 1, b, layer])
        for (const v of [-1, 1]) grid(A, 1, (i, j) => [i / A, v, b, 2 + j])
        for (const a of [0, 1]) grid(VN, 1, (i, j) => [a, (i / VN) * 2 - 1, b, 2 + j])
    }
    return { verts: new Float32Array(verts), idx: new Uint16Array(idx), coreCount }
}

/** Indices for every strand: four quads up the five rows of each. */
function buildHairIndex(maxStrands: number) {
    const idx = new Uint32Array(maxStrands * 24)
    for (let i = 0, o = 0; i < maxStrands; i++)
        for (let r = 0; r < 4; r++) {
            const p = i * HAIR_VERTS + r * 2
            idx[o++] = p
            idx[o++] = p + 1
            idx[o++] = p + 2
            idx[o++] = p + 1
            idx[o++] = p + 3
            idx[o++] = p + 2
        }
    return idx
}

/** Tileable pebbles (16 × 16 Worley cells): slope in RG, height in B. */
function buildPebbles() {
    const N = 128
    const C = 16
    const cell = N / C
    const rand = mulberry32(911)
    const px = new Float32Array(C * C)
    const py = new Float32Array(C * C)
    for (let j = 0; j < C; j++)
        for (let i = 0; i < C; i++) {
            px[j * C + i] = (i + 0.15 + 0.7 * rand()) * cell
            py[j * C + i] = (j + 0.15 + 0.7 * rand()) * cell
        }
    const h = new Float32Array(N * N)
    for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
            const ci = Math.floor(x / cell)
            const cj = Math.floor(y / cell)
            let f1 = 1e9
            let f2 = 1e9
            for (let dj = -1; dj <= 1; dj++)
                for (let di = -1; di <= 1; di++) {
                    const ii = (ci + di + C) % C
                    const jj = (cj + dj + C) % C
                    const qx = px[jj * C + ii] + (ci + di - ii) * cell
                    const qy = py[jj * C + ii] + (cj + dj - jj) * cell
                    const d = Math.hypot(x + 0.5 - qx, y + 0.5 - qy)
                    if (d < f1) {
                        f2 = f1
                        f1 = d
                    } else if (d < f2) f2 = d
                }
            // Rounded domes with a crease where neighbours meet.
            const dome = Math.sqrt(clamp(1 - (f1 / (cell * 0.75)) ** 2, 0, 1))
            h[y * N + x] = dome * sstep(0, cell * 0.22, f2 - f1)
        }
    const out = new Uint8Array(N * N * 4)
    for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
            const at = (xx: number, yy: number) => h[((yy + N) % N) * N + ((xx + N) % N)]
            const sx = (at(x + 1, y) - at(x - 1, y)) * 1.5
            const sy = (at(x, y + 1) - at(x, y - 1)) * 1.5
            const o = (y * N + x) * 4
            out[o] = clamp(Math.round(128 + sx * 127), 0, 255)
            out[o + 1] = clamp(Math.round(128 + sy * 127), 0, 255)
            out[o + 2] = Math.round(h[y * N + x] * 255)
            out[o + 3] = 255
        }
    return { N, data: out }
}

// ─── GL helpers ─────────────────────────────────────────────────────────────

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram | null {
    const make = (type: number, src: string) => {
        const s = gl.createShader(type)
        if (!s) return null
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
            console.warn("ChinchillaRind shader:", gl.getShaderInfoLog(s))
            return null
        }
        return s
    }
    const v = make(gl.VERTEX_SHADER, vs)
    const f = make(gl.FRAGMENT_SHADER, fs)
    const p = gl.createProgram()
    if (!v || !f || !p) return null
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    gl.deleteShader(v)
    gl.deleteShader(f)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        if (!gl.isContextLost()) console.warn("ChinchillaRind link:", gl.getProgramInfoLog(p))
        gl.deleteProgram(p)
        return null
    }
    return p
}

type Uniforms = Record<string, WebGLUniformLocation | null>
function locs(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]): Uniforms {
    const o: Uniforms = {}
    for (const n of names) o[n] = gl.getUniformLocation(p, n)
    return o
}

type Values = {
    turns: number
    core: boolean
    size: number
    furLength: number
    furDensity: number
    baseColor: string
    color: string
    glow: number
    speed: number
    adv: Advanced
    place: typeof DEFAULT_PLACEMENT
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
function __OriginkitBase_ChinchillaRind(rawProps: ChinchillaRindProps) {
    const props = withMovedControls(rawProps)
    const {
        background = "#000000",
        turns = 5,
        coreLook = {},
        size = 661,
        furLength = 50,
        furDensity = 60,
        baseColor = "#0074FF",
        color = "#F2F2F2",
        placement,
        speed = 50,
        style,
    } = props

    const rootRef = React.useRef<HTMLDivElement>(null)
    const canvasRef = React.useRef<HTMLCanvasElement>(null)
    const grainRef = React.useRef<HTMLDivElement>(null)
    const vigRef = React.useRef<HTMLDivElement>(null)
    const wakeRef = React.useRef<(() => void) | null>(null)
    const valuesRef = React.useRef<Values | null>(null)
    const sigRef = React.useRef("")

    // The group arrives undefined until opened; older instances kept these top-level.
    const coreG = {
        show: coreLook.show ?? props.core ?? DEFAULT_CORE.show,
        color: coreLook.color ?? props.innerColor ?? props.advanced?.innerColor ?? DEFAULT_CORE.color,
        glow: coreLook.glow ?? props.glow ?? DEFAULT_CORE.glow,
    }

    // Merged once per render, never inside the loop.
    const values: Values = {
        turns,
        core: coreG.show,
        size,
        furLength,
        furDensity,
        baseColor,
        color,
        glow: coreG.glow,
        speed,
        adv: { ...ADVANCED_DEFAULTS, ...(props.advanced ?? {}), innerColor: coreG.color },
        place: { ...DEFAULT_PLACEMENT, ...(placement ?? {}) },
    }
    valuesRef.current = values

    React.useEffect(() => {
        // Framer re-renders without changes; only a real change draws a frame.
        const sig = JSON.stringify(values)
        if (sig !== sigRef.current) {
            sigRef.current = sig
            wakeRef.current?.()
        }
    })

    React.useEffect(() => {
        const rootMaybe = rootRef.current
        const canvasMaybe = canvasRef.current
        if (!rootMaybe || !canvasMaybe) return
        const root: HTMLDivElement = rootMaybe
        const canvas: HTMLCanvasElement = canvasMaybe
        const glMaybe = canvas.getContext("webgl2", {
            antialias: true,
            alpha: true,
            premultipliedAlpha: true,
            preserveDrawingBuffer: false,
            depth: true,
            powerPreference: "low-power",
        })
        if (!glMaybe) return
        const gl: WebGL2RenderingContext = glMaybe

        const target = RenderTarget.current()
        const isStatic = target === RenderTarget.thumbnail || target === RenderTarget.export
        const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
        let reduced = !!mq?.matches

        // ── GL resources (rebuilt after a context loss) ──
        type Res = {
            shellProg: WebGLProgram
            hairProg: WebGLProgram
            uS: Uniforms
            uH: Uniforms
            shellVao: WebGLVertexArrayObject
            shellBuf: WebGLBuffer
            shellIdx: WebGLBuffer
            hairVao: WebGLVertexArrayObject
            hairIdx: WebGLBuffer
            dataTex: WebGLTexture
            pebbleTex: WebGLTexture
        }
        let res: Res | null = null
        let shellCount = 0
        let coreCount = 0
        let shellBands = -1
        let hairCount = 0
        let hairSig = ""
        let failed = false
        const pebbles = buildPebbles()
        const hairIndex = buildHairIndex(MAX_STRANDS)

        const setup = (): Res | null => {
            const shellProg = compile(gl, SHELL_VS, SHELL_FS)
            const hairProg = compile(gl, HAIR_VS, HAIR_FS)
            if (!shellProg || !hairProg) return null
            const uS = locs(gl, shellProg, [
                ...GEO_U,
                ...PROJ_U,
                "uThick",
                "uLightV",
                "uLightO",
                "uSkin",
                "uInner",
                "uAmb",
                "uSpeck",
                "uCell",
                "uGlow",
                "uPebble",
            ])
            const uH = locs(gl, hairProg, [
                ...GEO_U,
                ...PROJ_U,
                "uData",
                "uLen",
                "uLenJit",
                "uTilt",
                "uComb",
                "uSplay",
                "uWidthPx",
                "uPxClip",
                "uLightV",
                "uAmb",
                "uShine",
                "uSpecK",
                "uRootCol",
                "uBodyCol",
                "uTipCol",
                "uBrush",
                "uStroke",
                "uRipple",
                "uGlow",
                "uGlowCol",
            ])
            const shellVao = gl.createVertexArray()!
            const shellBuf = gl.createBuffer()!
            const shellIdx = gl.createBuffer()!
            gl.bindVertexArray(shellVao)
            gl.bindBuffer(gl.ARRAY_BUFFER, shellBuf)
            const aShell = gl.getAttribLocation(shellProg, "aShell")
            gl.enableVertexAttribArray(aShell)
            gl.vertexAttribPointer(aShell, 4, gl.FLOAT, false, 0, 0)
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shellIdx)
            gl.bindVertexArray(null)

            const hairVao = gl.createVertexArray()!
            const hairIdx = gl.createBuffer()!
            gl.bindVertexArray(hairVao)
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hairIdx)
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, hairIndex, gl.STATIC_DRAW)
            gl.bindVertexArray(null)

            const dataTex = gl.createTexture()!
            gl.bindTexture(gl.TEXTURE_2D, dataTex)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

            const pebbleTex = gl.createTexture()!
            gl.bindTexture(gl.TEXTURE_2D, pebbleTex)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pebbles.N, pebbles.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, pebbles.data)
            gl.generateMipmap(gl.TEXTURE_2D)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
            gl.bindTexture(gl.TEXTURE_2D, null)

            shellBands = -1
            hairSig = ""
            return { shellProg, hairProg, uS, uH, shellVao, shellBuf, shellIdx, hairVao, hairIdx, dataTex, pebbleTex }
        }
        const dispose = () => {
            if (!res || gl.isContextLost()) {
                res = null
                return
            }
            gl.deleteProgram(res.shellProg)
            gl.deleteProgram(res.hairProg)
            gl.deleteVertexArray(res.shellVao)
            gl.deleteVertexArray(res.hairVao)
            gl.deleteBuffer(res.shellBuf)
            gl.deleteBuffer(res.shellIdx)
            gl.deleteBuffer(res.hairIdx)
            gl.deleteTexture(res.dataTex)
            gl.deleteTexture(res.pebbleTex)
            res = null
        }
        res = setup()
        if (!res) {
            failed = true
            canvas.style.display = "none"
        }

        // Grain tile, jittered on drawn frames while grain is on.
        const grainEl = grainRef.current
        if (grainEl) {
            const g = document.createElement("canvas")
            g.width = g.height = 128
            const c = g.getContext("2d")
            if (c) {
                const img = c.createImageData(128, 128)
                const r = mulberry32(4242)
                for (let i = 0; i < img.data.length; i += 4) {
                    const v = r() * 255
                    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
                    img.data[i + 3] = r() * 120
                }
                c.putImageData(img, 0, 0)
                grainEl.style.backgroundImage = `url(${g.toDataURL()})`
            }
        }

        // ── Layout (ResizeObserver only; one rect read per resize) ──
        const lay = { W: 1, H: 1, shown: 1, dirty: true }
        const ro = new ResizeObserver((entries) => {
            const r = entries[0]?.contentRect
            if (!r) return
            lay.W = Math.max(1, r.width)
            lay.H = Math.max(1, r.height)
            const br = root.getBoundingClientRect()
            const sh = br.width > 0 ? br.width / lay.W : 1
            if (Math.abs(sh - lay.shown) > lay.shown * 0.05) lay.shown = sh
            lay.dirty = true
            wake()
        })
        ro.observe(root)
        const cur = { box: 0, side: 0, tx: NaN, ty: NaN, cx: 0, cy: 0, half: 1, radiusPx: 1 }

        // ── Pointer (handlers record; the frame reads the rect) ──
        const ptr = {
            x: 0,
            y: 0,
            moved: false,
            inside: false,
            down: false,
            u: 0.5,
            v: 0.5,
            has: false,
            pressAt: -1,
        }
        const onMove = (e: PointerEvent) => {
            // Chrome re-sends moves at the same spot after layout; ignore them
            // or a resting cursor keeps the loop awake.
            if (ptr.inside && e.clientX === ptr.x && e.clientY === ptr.y) return
            ptr.x = e.clientX
            ptr.y = e.clientY
            ptr.moved = true
            ptr.inside = true
            wake()
        }
        const onLeave = (e: PointerEvent) => {
            ptr.inside = false
            if (e.pointerType !== "mouse") ptr.down = false
            wake()
        }
        const onDown = (e: PointerEvent) => {
            ptr.x = e.clientX
            ptr.y = e.clientY
            ptr.moved = true
            ptr.inside = true
            ptr.down = true
            ptr.pressAt = 0
            wake()
        }
        const onUp = (e: PointerEvent) => {
            ptr.down = false
            if (e.pointerType !== "mouse") ptr.inside = false
            wake()
        }
        const onScroll = () => {
            if (ptr.inside) {
                ptr.moved = true
                wake()
            }
        }
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerenter", onMove)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("pointerdown", onDown)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)
        window.addEventListener("scroll", onScroll, { passive: true, capture: true })

        // ── Visibility ──
        let onScreen = true
        let tabVisible = document.visibilityState !== "hidden"
        const io =
            typeof IntersectionObserver !== "undefined"
                ? new IntersectionObserver((en) => {
                      onScreen = en[en.length - 1]?.isIntersecting ?? true
                      if (onScreen) wake()
                  })
                : null
        io?.observe(root)
        const onVis = () => {
            tabVisible = document.visibilityState !== "hidden"
            if (tabVisible) wake()
        }
        document.addEventListener("visibilitychange", onVis)
        const onMq = () => {
            reduced = !!mq?.matches
            wake()
        }
        mq?.addEventListener?.("change", onMq)

        // ── Context loss: pause, rebuild on restore ──
        let lost = false
        const onLost = (e: Event) => {
            e.preventDefault()
            lost = true
            res = null
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            running = false
        }
        const onRestored = () => {
            lost = false
            res = setup()
            failed = !res
            canvas.style.display = res ? "block" : "none"
            cur.side = 0
            lay.dirty = true
            wake()
        }
        canvas.addEventListener("webglcontextlost", onLost)
        canvas.addEventListener("webglcontextrestored", onRestored)

        // ── Motion state ──
        const M = new Float32Array(9)
        const st = {
            rot: REST_ROT * DEG,
            ex: 0,
            ey: 0,
            boost: 0,
            over: 0,
            dent: 0,
            sx: 0,
            sy: 0,
            px: 9,
            py: 9,
            lpx: 9,
            lpy: 9,
            ripT: -1,
            ripX: 0,
            ripY: 0,
            grainTick: 0,
            framesSinceRect: 0,
        }

        // ── Pacing: vsync-locked 60 fps, resolution ladder on late frames ──
        let raf = 0
        let running = false
        let lastTick = 0
        let lastDraw = 0
        const tickGaps: number[] = []
        let cadence = 1000 / 60
        let divisor = 1
        const drawGaps: number[] = []
        let level = 0
        let probe: { from: number; t0: number; before: number } | null = null
        const banUntil = [0, 0, 0, 0]
        const banLen = [20000, 20000, 20000, 20000]
        let goodSince = 0
        let lastStep = 0
        const median = (a: number[]) => {
            const s = a.slice().sort((x, y) => x - y)
            return s[s.length >> 1]
        }

        function wake() {
            if (running || lost || failed || !onScreen || !tabVisible) return
            running = true
            lastTick = 0
            lastDraw = 0
            raf = requestAnimationFrame(tick)
        }
        wakeRef.current = wake

        function tick(now: number) {
            raf = 0
            if (lost || !onScreen || !tabVisible) {
                running = false
                return
            }
            if (lastTick) {
                const gap = now - lastTick
                if (gap > 0 && gap < 100) {
                    tickGaps.push(gap)
                    if (tickGaps.length > 15) tickGaps.shift()
                    if (tickGaps.length >= 5) {
                        cadence = median(tickGaps)
                        // Draw every Nth vsync; change N only past a margin
                        // so a ~165 Hz panel does not flip 82 ↔ 55 fps.
                        const x = 16.67 / cadence
                        if (x < divisor - 0.1 || x >= divisor + 1.1) divisor = Math.max(1, Math.floor(x + 0.1))
                    }
                }
            }
            lastTick = now
            if (lastDraw && now - lastDraw < (divisor - 0.5) * cadence) {
                raf = requestAnimationFrame(tick)
                return
            }
            const dtMs = lastDraw ? now - lastDraw : 0
            if (lastDraw && dtMs < 200) {
                drawGaps.push(dtMs)
                if (drawGaps.length > 12) drawGaps.shift()
                ladder(now)
            } else drawGaps.length = 0
            lastDraw = now
            const busy = frame(Math.min(dtMs, 50) / 1000)
            if (busy || lay.dirty) raf = requestAnimationFrame(tick)
            else running = false
        }

        function ladder(now: number) {
            if (drawGaps.length < 8) return
            const target = Math.min(divisor * cadence, 33.4)
            const med = median(drawGaps)
            if (probe) {
                if (now - probe.t0 > 1500) {
                    if (med > probe.before * 0.87) {
                        // No faster at the lower level: the GPU is not the limit.
                        banUntil[level] = now + 30000
                        level = probe.from
                        lay.dirty = true
                    } else {
                        banUntil[probe.from] = now + banLen[probe.from]
                        banLen[probe.from] *= 2
                    }
                    probe = null
                    lastStep = now
                    drawGaps.length = 0
                }
                return
            }
            if (med > target * 1.3 && level < LEVELS.length - 1 && now - lastStep > 1500 && now > banUntil[level + 1]) {
                probe = { from: level, t0: now, before: med }
                level++
                lay.dirty = true
                drawGaps.length = 0
                goodSince = 0
                return
            }
            if (level > 0 && med < target * 1.1) {
                if (!goodSince) goodSince = now
                if (now - goodSince > 5000 && now > banUntil[level - 1]) {
                    level--
                    lay.dirty = true
                    goodSince = 0
                    lastStep = now
                }
            } else goodSince = 0
        }

        // ── One frame. Returns whether anything is still moving. ──
        function frame(dt: number): boolean {
            const val = valuesRef.current
            if (!val || !res) return false
            const adv = val.adv
            const hoverK = clamp(num(adv.hover, 50), 0, 100) / 50

            // Layout: frame → box, contained to the 1200 × 800 composition.
            const furLen = (clamp(num(val.furLength, 50), 0, 100) / 100) * FUR_LEN_MAX
            const S = Math.min(lay.H, lay.W / REF_ASPECT)
            const fit = S / REF_H
            const sizePx = clamp(num(val.size, 480) * fit, 16, 0.95 * Math.min(lay.W, lay.H))
            const radiusPx = sizePx / 2 / (1 + furLen * FUR_REACH)
            const box = Math.max(8, Math.ceil(sizePx * BOX_MARGIN))
            const cx = lay.W / 2 + (num(adv.offsetX, 0) / 100) * lay.W
            const cy = lay.H / 2 + (num(adv.offsetY, 0) / 100) * lay.H
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            let scale = dpr * clamp(lay.shown, 1, 2) * LEVELS[level]
            scale = Math.min(scale, Math.sqrt(MAX_PIXELS) / box)
            const side = Math.max(8, Math.round(box * scale))
            if (box !== cur.box) {
                canvas.style.width = `${box}px`
                canvas.style.height = `${box}px`
                cur.box = box
            }
            const tx = Math.round(cx - box / 2)
            const ty = Math.round(cy - box / 2)
            if (tx !== cur.tx || ty !== cur.ty) {
                canvas.style.transform = `translate(${tx}px, ${ty}px)`
                cur.tx = tx
                cur.ty = ty
            }
            if (side !== cur.side) {
                // Resized right before the draw below, so a wiped buffer is never shown.
                canvas.width = side
                canvas.height = side
                cur.side = side
            }
            cur.cx = tx + box / 2
            cur.cy = ty + box / 2
            cur.half = box / 2
            cur.radiusPx = radiusPx
            lay.dirty = false

            // Re-measure the on-screen scale now and then (Framer canvas zoom).
            if (++st.framesSinceRect > 90 || ptr.moved) {
                st.framesSinceRect = 0
                const r = root.getBoundingClientRect()
                const sh = r.width > 0 ? r.width / lay.W : 1
                if (Math.abs(sh - lay.shown) > lay.shown * 0.05) {
                    lay.shown = sh
                    lay.dirty = true
                }
                if (ptr.moved) {
                    ptr.u = r.width > 0 ? (ptr.x - r.left) / r.width : 0.5
                    ptr.v = r.height > 0 ? (ptr.y - r.top) / r.height : 0.5
                    ptr.moved = false
                    ptr.has = true
                }
            }

            // Pointer → canvas clip space (shares the frame's one layout path).
            let busy = false
            const k12 = 1 - Math.exp(-dt / 0.12)
            const inside = ptr.inside && ptr.has
            const ux = ptr.u * 2 - 1
            const uy = ptr.v * 2 - 1
            const tex = inside ? clamp(ux, -1, 1) : 0
            const tey = inside ? clamp(uy, -1, 1) : 0
            st.ex += (tex - st.ex) * k12
            st.ey += (tey - st.ey) * k12
            if (Math.abs(tex - st.ex) > 1e-4 || Math.abs(tey - st.ey) > 1e-4) busy = true
            else {
                st.ex = tex
                st.ey = tey
            }
            const pxClip = (ptr.u * lay.W - cur.cx) / cur.half
            const pyClip = -(ptr.v * lay.H - cur.cy) / cur.half
            if (inside) {
                if (st.lpx > 8) {
                    st.lpx = pxClip
                    st.lpy = pyClip
                }
                st.px = pxClip
                st.py = pyClip
            }
            // Stroke: the pointer's velocity combs the fur; it springs back in ~0.3 s.
            if (dt > 0) {
                const vx = inside ? (st.px - st.lpx) / dt : 0
                const vy = inside ? (st.py - st.lpy) / dt : 0
                st.lpx = st.px
                st.lpy = st.py
                const want = Math.hypot(vx, vy)
                const g = want > 1e-3 ? Math.min(want * 0.35, 1.2) * hoverK : 0
                const tx2 = want > 1e-3 ? (vx / want) * g : 0
                const ty2 = want > 1e-3 ? (vy / want) * g : 0
                const kk = 1 - Math.exp(-dt / (g > Math.hypot(st.sx, st.sy) ? 0.05 : 0.3))
                st.sx += (tx2 - st.sx) * kk
                st.sy += (ty2 - st.sy) * kk
                if (Math.hypot(st.sx, st.sy) < 2e-3) {
                    st.sx = 0
                    st.sy = 0
                } else busy = true
            }
            if (!inside) {
                st.lpx = 9
                st.lpy = 9
            }
            const dentT = inside ? 0.22 * hoverK : 0
            st.dent += (dentT - st.dent) * k12
            if (Math.abs(dentT - st.dent) > 1e-3) busy = true
            else st.dent = dentT
            // Press: ruffle ring from the press point, and the spin winds up.
            if (ptr.pressAt === 0) {
                ptr.pressAt = -1
                st.ripT = 0
                st.ripX = pxClip
                st.ripY = pyClip
            }
            if (st.ripT >= 0) {
                st.ripT += dt
                if (st.ripT > 1.6) st.ripT = -1
                else busy = true
            }
            // Hover: the spin winds up while the pointer is over the ball
            // and winds back down after it leaves (~0.4 s either way).
            const overT = inside && !reduced ? 1 : 0
            st.over += (overT - st.over) * (1 - Math.exp(-dt / 0.4))
            if (Math.abs(overT - st.over) > 1e-3) busy = true
            else st.over = overT
            const boostT = ptr.down ? 1 : 0
            st.boost += (boostT - st.boost) * (1 - Math.exp(-dt / 0.3))
            if (Math.abs(boostT - st.boost) > 1e-3) busy = true
            else st.boost = boostT

            // Spin.
            const sp = clamp(num(val.speed, 50), 0, 100) / 50
            const spins = !isStatic && !reduced && sp > 0
            if (isStatic) st.rot = REST_ROT * DEG
            else {
                const period = Math.max(200, num(adv.periodMs, 3000)) / 1000
                const auto = reduced ? 0 : sp
                const boost = st.boost * (num(adv.pressBoost, 100) / 100) * hoverK
                const hov = st.over * (num(adv.hoverBoost, 100) / 100) * hoverK
                const rate = (TAU / period) * (auto + (boost + hov) * Math.max(auto, 0.5))
                st.rot = (st.rot + dt * rate) % TAU
                if (spins || boost + hov > 1e-3) busy = true
            }

            // Ribbon geometry.
            const bands = clamp(Math.round(num(adv.bands, 1)), 1, 4)
            const turnsN = clamp(num(val.turns, 3), 2, 5)
            const gapF = clamp(num(adv.gap, 34), 0, 80) / 100
            const pole = clamp(num(adv.poleLimit, 84), 40, 89) * DEG
            const taper = 1 - clamp(num(adv.taper, 20), 0, 95) / 100
            const geo = geometry(turnsN, gapF, pole, taper, bands)

            if (bands !== shellBands) {
                const sh = buildShell(bands)
                gl.bindVertexArray(res.shellVao)
                gl.bindBuffer(gl.ARRAY_BUFFER, res.shellBuf)
                gl.bufferData(gl.ARRAY_BUFFER, sh.verts, gl.STATIC_DRAW)
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, res.shellIdx)
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sh.idx, gl.STATIC_DRAW)
                gl.bindVertexArray(null)
                shellCount = sh.idx.length
                coreCount = sh.coreCount
                shellBands = bands
            }
            const density = clamp(num(val.furDensity, 60), 0, 100)
            const count = Math.round(1000 + density * 220)
            const seed = Math.round(num(adv.seed, 7))
            const sig = `${count}|${seed}|${bands}|${turnsN}|${gapF}|${pole}|${taper}`
            if (sig !== hairSig) {
                const s = buildStrands(count, seed, geo)
                gl.bindTexture(gl.TEXTURE_2D, res.dataTex)
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, DATA_W, s.rows, 0, gl.RGBA, gl.FLOAT, s.data)
                gl.bindTexture(gl.TEXTURE_2D, null)
                hairCount = s.count
                hairSig = sig
            }

            // Camera: reference tilt + pointer lean − Placement tilt (positive
            // tips the top away), spin about the ball's own axis.
            const tiltMax = num(adv.tiltMax, 15) * DEG * hoverK
            const tilt = num(adv.cameraTilt, 9) * DEG + st.ey * tiltMax - num(val.place.tilt, 0) * DEG
            const yaw = st.ex * tiltMax + st.rot
            const ct = Math.cos(tilt)
            const s1 = Math.sin(tilt)
            const cyw = Math.cos(yaw)
            const syw = Math.sin(yaw)
            // M = Rx(tilt)·Ry(yaw), column-major.
            M[0] = cyw
            M[1] = s1 * syw
            M[2] = -ct * syw
            M[3] = 0
            M[4] = ct
            M[5] = s1
            M[6] = syw
            M[7] = -s1 * cyw
            M[8] = ct * cyw
            const fov = clamp(num(adv.fov, 30), 10, 80) * DEG
            const camD = 1 / Math.tan(fov / 2)
            const ang = (num(val.place.angle, 0) + num(adv.axisLean, -3)) * DEG
            const rollC = Math.cos(ang)
            const rollS = Math.sin(ang)

            const la = num(adv.lightAngle, -20) * DEG
            const le = num(adv.lightElevation, 40) * DEG
            const Lx = Math.sin(la) * Math.cos(le)
            const Ly = Math.cos(la) * Math.cos(le)
            const Lz = Math.sin(le)
            // Light in object space (Mᵀ·L) for the inner face's gap test.
            const Ox = M[0] * Lx + M[1] * Ly + M[2] * Lz
            const Oy = M[3] * Lx + M[4] * Ly + M[5] * Lz
            const Oz = M[6] * Lx + M[7] * Ly + M[8] * Lz
            const amb = clamp(num(adv.ambient, 32), 0, 100) / 100
            const uScale = radiusPx / cur.half

            const setGeo = (u: Uniforms) => {
                gl.uniform1f(u.uThetaMax, geo.thetaMax)
                gl.uniform1f(u.uRate, geo.rate)
                gl.uniform1f(u.uPhiBot, geo.phiBot)
                gl.uniform1f(u.uHW, geo.hw)
                gl.uniform1f(u.uBands, bands)
                gl.uniform1f(u.uTaper, taper)
                gl.uniformMatrix3fv(u.uM, false, M)
                gl.uniform1f(u.uCamD, camD)
                gl.uniform1f(u.uScale, uScale)
                gl.uniform2f(u.uRoll, rollC, rollS)
                gl.uniform3f(u.uLightV, Lx, Ly, Lz)
                gl.uniform1f(u.uAmb, amb)
            }

            gl.viewport(0, 0, side, side)
            gl.clearColor(0, 0, 0, 0)
            gl.clearDepth(1)
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            gl.enable(gl.DEPTH_TEST)
            gl.depthFunc(gl.LEQUAL)
            gl.depthMask(true)
            gl.disable(gl.BLEND)
            gl.disable(gl.CULL_FACE)

            // Shell.
            gl.useProgram(res.shellProg)
            const uS = res.uS
            setGeo(uS)
            gl.uniform1f(uS.uThick, SHELL_THICK)
            gl.uniform3f(uS.uLightO, Ox, Oy, Oz)
            const skin = rgb(adv.skinColor, ADVANCED_DEFAULTS.skinColor)
            const inner = rgb(adv.innerColor, ADVANCED_DEFAULTS.innerColor)
            gl.uniform3f(uS.uSkin, skin[0], skin[1], skin[2])
            gl.uniform3f(uS.uInner, inner[0], inner[1], inner[2])
            // The glow is the core's own light: no core, no glow (its control hides too).
            const glowK = val.core === false ? 0 : clamp(num(val.glow, 60), 0, 100) / 100
            gl.uniform1f(uS.uGlow, glowK)
            gl.uniform1f(uS.uSpeck, clamp(num(adv.speckle, 60), 0, 100) / 100)
            // Tile size in radii. Fineness 55 % matches the reference's pebble
            // grain (autocorrelation of the inner face, ref vs render).
            gl.uniform1f(uS.uCell, 0.6 * Math.exp(-clamp(num(adv.speckleSize, 55), 0, 100) * 0.011))
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, res.pebbleTex)
            gl.uniform1i(uS.uPebble, 0)
            gl.bindVertexArray(res.shellVao)
            const skip = val.core === false ? coreCount : 0
            gl.drawElements(gl.TRIANGLES, shellCount - skip, gl.UNSIGNED_SHORT, skip * 2)

            // Fur.
            gl.useProgram(res.hairProg)
            const uH = res.uH
            setGeo(uH)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, res.dataTex)
            gl.uniform1i(uH.uData, 1)
            gl.uniform1f(uH.uLen, furLen)
            gl.uniform1f(uH.uLenJit, clamp(num(adv.lengthJitter, 60), 0, 100) / 100)
            gl.uniform1f(uH.uTilt, num(adv.strandTilt, 55) / 100)
            gl.uniform1f(uH.uComb, num(adv.comb, 120) / 100)
            gl.uniform1f(uH.uSplay, num(adv.edgeSplay, 35) / 100)
            const bufPerCss = side / box
            const sizeK = clamp(radiusPx / REF_RADIUS_PX, 0.45, 1.6)
            const share = HAIR_SHARE[level]
            gl.uniform1f(uH.uWidthPx, (Math.max(1, num(adv.strandWidth, 28)) / 10) * bufPerCss * sizeK / Math.sqrt(share))
            gl.uniform1f(uH.uPxClip, 2 / side)
            gl.uniform1f(uH.uShine, Math.max(1, num(adv.shine, 30)))
            gl.uniform1f(uH.uSpecK, clamp(num(adv.specular, 70), 0, 100) / 100)
            const rc = rgb(adv.rootColor, ADVANCED_DEFAULTS.rootColor)
            const bc = rgb(val.baseColor, "#505050")
            const tc = rgb(val.color, "#F2F2F2")
            gl.uniform3f(uH.uRootCol, rc[0], rc[1], rc[2])
            gl.uniform3f(uH.uBodyCol, bc[0], bc[1], bc[2])
            gl.uniform3f(uH.uTipCol, tc[0], tc[1], tc[2])
            gl.uniform1f(uH.uGlow, glowK)
            gl.uniform3f(uH.uGlowCol, inner[0], inner[1], inner[2])
            const reach = (clamp(num(adv.brushReach, 30), 1, 100) / 100) * uScale
            gl.uniform4f(uH.uBrush, st.px, st.py, reach, st.dent)
            gl.uniform2f(uH.uStroke, st.sx, st.sy)
            if (st.ripT >= 0) {
                const t = st.ripT
                const amp = (clamp(num(adv.ruffle, 60), 0, 100) / 100) * hoverK * Math.exp(-t / 0.45) * Math.min(1, t * 12)
                gl.uniform4f(uH.uRipple, st.ripX, st.ripY, t * 1.4 * uScale, amp)
            } else gl.uniform4f(uH.uRipple, 0, 0, 0, 0)
            gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
            gl.bindVertexArray(res.hairVao)
            gl.drawElements(gl.TRIANGLES, Math.round(hairCount * share) * 24, gl.UNSIGNED_INT, 0)
            gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
            gl.bindVertexArray(null)

            // Overlays.
            if (grainEl) {
                const gA = clamp(num(adv.grain, 0), 0, 100) / 100
                grainEl.style.opacity = String(gA * 0.6)
                if (gA > 0 && ++st.grainTick % 2 === 0)
                    grainEl.style.backgroundPosition = `${(st.grainTick * 37) % 128}px ${(st.grainTick * 71) % 128}px`
            }
            if (vigRef.current) vigRef.current.style.opacity = String(clamp(num(adv.vignette, 0), 0, 100) / 100)
            return busy
        }

        wake()

        return () => {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            running = true // block late wakes
            wakeRef.current = null
            ro.disconnect()
            io?.disconnect()
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerenter", onMove)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointerdown", onDown)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            window.removeEventListener("scroll", onScroll, { capture: true })
            document.removeEventListener("visibilitychange", onVis)
            mq?.removeEventListener?.("change", onMq)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            dispose()
        }
    }, [])

    return (
        <div
            ref={rootRef}
            style={{
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                ...style,
                position: "relative",
                overflow: "hidden",
                background,
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: 0,
                    height: 0,
                    display: "block",
                    pointerEvents: "none",
                }}
            />
            <div
                ref={grainRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    opacity: 0,
                    backgroundRepeat: "repeat",
                }}
            />
            <div
                ref={vigRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    opacity: 0,
                    background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.9) 100%)",
                }}
            />
        </div>
    )
}

// Control order arranged in the builder.

const __originkitPresetProps = {
  "size": 549,
  "furLength": 54,
  "furDensity": 100,
  "hover": 36,
  "speed": 36
};

export default function ChinchillaRind(props: Record<string, unknown>) {
  return <__OriginkitBase_ChinchillaRind {...(__originkitPresetProps as Record<string, unknown>)} {...props} />;
}
