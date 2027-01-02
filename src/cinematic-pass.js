/**
 * Cinematic post-processing shader pass.
 *
 * Single-pass color grading that transforms the raw render into something
 * that feels like a graded film frame. Per-biome tint, vignette, saturation
 * boost and subtle film grain in one draw call.
 *
 * Usage:
 *   const cine = createCinematicPass(THREE, ShaderPass);
 *   composer.addPass(cine.pass);        // insert after bloom, before AA
 *   cine.setBiome('orbital');           // call on level change
 *   cine.update(seconds);              // call in animate loop
 */

import {volumeSwitch} from './scenic-light.js';
import {lightDirection} from './bench-light.js';
import {resolveRelief} from './scene-relief.js';
import {bearingSeat} from './abutments.js';

// Only the landscape receives these colours. The instrument grade still
// follows the optical bench, independently of the masonry and its skydome.
// Day air, dusk air, light from the sky in shadow and haze coefficients.
const COURT_AIR={
  japan:  [[.209,.119,.133],[.116,.053,.136],[.82,.73,.88],[.24,.24,.53]],
  greece: [[.183,.286,.323],[.234,.137,.144],[.72,.87,.96],[.18,.19,.52]],
  rome:   [[.238,.132,.083],[.185,.070,.057],[.85,.73,.82],[.19,.25,.58]],
  nordic: [[.108,.193,.294],[.035,.112,.187],[.65,.84,.99],[.28,.22,.46]],
  cyber:  [[.063,.065,.222],[.085,.024,.161],[.62,.65,1.0],[.15,.33,.79]],
  steam:  [[.185,.093,.055],[.117,.044,.036],[.86,.72,.68],[.28,.26,.56]],
  springs:[[.168,.282,.242],[.209,.105,.15],[.77,.87,.96],[.16,.19,.47]],
  ink:    [[.088,.094,.216],[.073,.048,.161],[.68,.73,1.0],[.11,.26,.66]]
};

const BIOME_TINTS = {
  heliostat: {r: 1.055, g: 1.014, b: .971},
  grotto:    {r: 1.024, g: .991, b: 1.052},
  frost:     {r: .968, g: 1.018, b: 1.046},
  forge:     {r: 1.074, g: .985, b: .942},
  abyss:     {r: .936, g: 1.044, b: 1.056},
  sanctuary: {r: 1.046, g: .995, b: 1.023},
  observatory: {r: 1.0, g: 0.995, b: 1.015},
  shipyard: {r: 0.975, g: 1.0, b: 1.04},
  orbital:  {r: 0.92, g: 0.95, b: 1.08},   // cool steel-blue
  verdant:  {r: 0.90, g: 1.06, b: 0.92},   // warm green
  polar:    {r: 0.88, g: 0.96, b: 1.12},   // ice-blue
  nebula:   {r: 1.06, g: 0.88, b: 1.04},   // magenta-violet
};

// Scatter in linear light. Keep the distant rock faces, water and gantries
// in the local palette without tinting the deck or the sky texture.
const AIR = {
  observatory: [.045, .081, .165],
  heliostat:   [.255, .198, .123],
  grotto:      [.096, .052, .182],
  shipyard:    [.052, .109, .150],
  frost:       [.224, .335, .395],
  forge:       [.198, .061, .031],
  abyss:       [.007, .137, .186],
  sanctuary:   [.134, .096, .158],
};

// Shadow-side skylight in linear RGB. Heavy cloud and water remove
// warm light, the two open docks retain more of their local lamps.
const BOUNCE = {
  observatory: [.68, .80, .99],
  heliostat:   [.72, .83, .91],
  grotto:      [.70, .67, .97],
  shipyard:    [.71, .86, .94],
  frost:       [.62, .79, .95],
  forge:       [.80, .70, .92],
  abyss:       [.44, .78, .93],
  sanctuary:   [.75, .68, .89],
};

// Light caught by airborne particles, falloff into the lower galleries,
// and compression of hot highlights outside the playing field.
const HAZE = {
  observatory: [.10, .29, .75],  // dark maintenance level below the sunlit ring
  heliostat:   [.36, .18, .46],  // late sunlight through leaves
  grotto:      [.23, .29, .54],  // openings high in the vault
  shipyard:    [.15, .26, .71],  // steel gantries
  frost:       [.29, .18, .60],  // suspended ice
  forge:       [.26, .22, .52],  // warm dust
  abyss:       [.46, .42, .78],  // steep falloff in water
  sanctuary:   [.31, .23, .55],  // diffuse skylight
};

// Light shafts in linear RGB, scale of the gaps, drift in radians per
// second, and extinction. Shafts from fixed orbital trusses stay still.
const LIGHT_WELLS={
  observatory:[.30,.64,1.,   .59,0,    .33],
  shipyard:   [1.,.61,.27,   .82,0,    .36],
  heliostat:  [1.,.79,.32,   .68,.096, .55],
  grotto:     [.44,.56,1.,   1.21,.04, .61],
  frost:      [.47,.84,1.,   .54,.155, .53],
  forge:      [1.,.27,.063,  .67,-.11, .59],
  abyss:      [.082,.88,1.,  1.04,.226,.92],
  sanctuary:  [1.,.49,.29,   .86,.061, .58],
  japan:      [1.,.57,.38,   .78,.083, .51],
  greece:     [1.,.87,.55,   .62,.077, .49],
  rome:       [1.,.63,.24,   .72,.055, .52],
  nordic:     [.48,.91,1.,   .51,.126, .57],
  cyber:      [.26,.47,1.,   .98,-.054,.45],
  steam:      [1.,.56,.19,   .74,.109, .56],
  springs:    [1.,.83,.41,   .61,.108, .38],
  ink:        [1.,.47,.16,  1.17,0,    .28]
};

// Shoulder strength outside the playable surface. Pale limestone and
// neon trim need more headroom than snow in shadow or the orbital decks.
const HIGHLIGHTS={
  observatory:.16,heliostat:.42,grotto:.53,shipyard:.24,
  frost:.27,forge:.38,abyss:.49,sanctuary:.29,
  japan:.35,greece:.61,rome:.37,nordic:.21,
  cyber:.54,steam:.48,springs:.68,ink:.39
};
const BIOME_VIGNETTE = {
  heliostat: .24, grotto: .38, frost: .23, forge: .36, abyss: .40, sanctuary: .30,
  observatory: 0.28,
  shipyard: 0.32,
  orbital:  0.38,
  verdant:  0.32,
  polar:    0.42,
  nebula:   0.45,
};

const BIOME_SATURATION = {
  heliostat: 1.04, grotto: 1.025, frost: 1.015, forge: 1.035, abyss: 1.04, sanctuary: 1.02,
  observatory: 1.02,
  shipyard: 1.04,
  orbital:  1.08,
  verdant:  1.12,
  polar:    1.06,
  nebula:   1.15,
};

export function createCinematicPass(THREE, ShaderPass) {
  const shader = {
    uniforms: {
      tDiffuse:     {value: null},
      uTime:        {value: 0},
      uSun:         {value: new THREE.Vector3(...lightDirection('observatory')).normalize()},
      uHaze:        {value: new THREE.Vector3(...HAZE.observatory)},
      uShoulder:    {value: HIGHLIGHTS.observatory},
      uAir:         {value: new THREE.Vector3(...AIR.observatory)},
      uShaftTint:   {value: new THREE.Vector3(...LIGHT_WELLS.observatory)},
      uShaftShape:  {value: new THREE.Vector3(...LIGHT_WELLS.observatory.slice(3))},
      uBounce:      {value: new THREE.Vector3(...BOUNCE.observatory)},
      uFoot:        {value: new THREE.Vector3(...bearingSeat('observatory'))},
      uTint:        {value: new THREE.Vector3(0.92, 0.95, 1.08)},
      uVignette:    {value: 0.38},
      uSaturation:  {value: 1.08},
      uGrainAmount: {value: 0.035},
      uExposure:    {value: 1.0},
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      ${resolveRelief}
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uVignette;
      uniform float uSaturation;
      uniform float uGrainAmount;
      uniform float uExposure;
      varying vec2 vUv;

      // Compact grain function — animated noise per pixel
      float grain(vec2 uv, float t) {
        return fract(sin(dot(uv + t * 0.1, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      }

      void main() {
        vec4 texel = texture2D(tDiffuse, vUv);
        vec3 color = texel.rgb;
        #ifdef SCENE_RELIEF
          float z = eyeDistance(vUv);
          vec3 terrain;
          color = focusLandscape(tDiffuse, color, vUv, z, uTime, terrain);
          color = shadeRecesses(color, vUv, z, terrain);
        #endif

        // ── Exposure ──
        color *= uExposure;

        // Ease the grade off luminous beam cores, crystals and bright ice.
        float grade = 1.0 - smoothstep(.54, 1.12, max(color.r, max(color.g, color.b)));
        color *= mix(vec3(1.), uTint, grade);

        // ── Saturation boost ──
        float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = mix(vec3(luminance), color, mix(1., uSaturation, grade));

        // ── Vignette (smooth radial darken) ──
        vec2 center = vUv - 0.5;
        float dist = length(center);
        // Soft falloff: start at ~40% of frame, full dark at corners
        float vig = 1.0 - smoothstep(0.3, 0.85, dist) * uVignette;
        color *= vig;

        // ── Film grain (subtle, animated) ──
        if (uGrainAmount > 0.0) {
          float noise = grain(vUv * 512.0, uTime);
          color += noise * uGrainAmount * (1.0 - dist * 0.5);
        }

        // ── Subtle lift in shadows (cinematic look) ──
        color = max(color, vec3(0.008));

        gl_FragColor = vec4(color, texel.a);
      }
    `
  };

  const pass = new ShaderPass(shader);
  pass.renderToScreen = false;

  let currentBiome = 'orbital', currentQuality = 'balanced';
  const syncGrain=()=>{
    pass.uniforms.uGrainAmount.value = currentQuality==='performance'||
      !['orbital','verdant','polar','nebula'].includes(currentBiome) ? 0 : 0.035;
  };

  function setBiome(biomeId,sun,region,dusk=false) {
    const id = biomeId || 'orbital';
    currentBiome = id;
    const tint = BIOME_TINTS[id] || BIOME_TINTS.orbital;
    pass.uniforms.uSun.value.set(...(sun??lightDirection(id))).normalize();
    const district=COURT_AIR[region];
    const [red,green,blue,spacing,drift,density]=LIGHT_WELLS[region]??LIGHT_WELLS[id]??LIGHT_WELLS.observatory;
    pass.uniforms.uShaftTint.value.set(red,green,blue);
    pass.uniforms.uShaftShape.value.set(spacing,drift,density*(dusk?.74:1));
    pass.uniforms.uFoot.value.set(...bearingSeat(region??id));
    pass.uniforms.uHaze.value.set(...(district?.[3] ?? HAZE[id] ?? HAZE.observatory));
    pass.uniforms.uShoulder.value=(HIGHLIGHTS[region]??HIGHLIGHTS[id]??.22)*(dusk?.72:1);
    pass.uniforms.uAir.value.set(...(district?.[dusk?1:0] ?? AIR[id] ?? AIR.observatory));
    pass.uniforms.uBounce.value.set(...(district?.[2] ?? BOUNCE[id] ?? BOUNCE.observatory));
    pass.uniforms.uTint.value.set(tint.r, tint.g, tint.b);
    pass.uniforms.uVignette.value = BIOME_VIGNETTE[id] || 0.38;
    pass.uniforms.uSaturation.value = BIOME_SATURATION[id] || 1.08;
    syncGrain();
  }

  function update(seconds) {
    pass.uniforms.uTime.value = seconds;
  }

  function setQuality(quality) {
    // Disable grain on performance mode to save shader instructions
    currentQuality=quality;
    volumeSwitch(THREE).value=quality==='cinematic'||quality==='ultra';
    syncGrain();
  }

  return {pass, setBiome, update, setQuality, getBiome: () => currentBiome};
}
