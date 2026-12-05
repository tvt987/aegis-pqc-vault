import * as THREE from 'three';

// ---------------------------------------------------------------------------
// 1. LatticeCrystalRefractGLSL (Squadron 11F Mandatory Frontier Shader #1)
// Faceted Fresnel quartz/emerald chromatic dispersion + internal MLWE q=3329
// lattice plane shimmer + incoming violet Shor-CRQC ricochet flash.
// ---------------------------------------------------------------------------

export const LATTICE_CRYSTAL_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const LATTICE_CRYSTAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uShorIntensity;
  uniform float uIsPqcArmed;
  uniform float uDuskFactor;
  uniform float uSecurityRank;
  uniform vec3 uSunDirection;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDirection);
    float NdotV = max(abs(dot(N, V)), 0.001);

    // Schlick Fresnel + subtle chromatic dispersion across R/G/B refractive indices
    float fresnelR = pow(1.0 - NdotV, 2.2);
    float fresnelG = pow(1.0 - NdotV, 2.6);
    float fresnelB = pow(1.0 - NdotV, 3.1);

    // Internal Module-LWE q = 3329 orthogonal interference lattice planes
    vec3 lp = vLocalPos * (3.2 + uSecurityRank * 0.65);
    float p1 = pow(0.5 + 0.5 * cos(lp.x * 3.14159 + uTime * 0.7), 6.0);
    float p2 = pow(0.5 + 0.5 * cos(lp.y * 3.14159 - uTime * 0.6), 6.0);
    float p3 = pow(0.5 + 0.5 * cos(lp.z * 3.14159 + uTime * 0.5), 6.0);
    float latticeGrid = clamp(p1 * 0.45 + p2 * 0.45 + p3 * 0.45, 0.0, 1.0);

    // Specular facet glint (horological jewel polish)
    vec3 H = normalize(V + L);
    float spec = pow(max(dot(N, H), 0.0), 64.0) * 1.15;
    vec3 H2 = normalize(V + normalize(vec3(-0.7, 0.6, -0.5)));
    float specRim = pow(max(dot(N, H2), 0.0), 28.0) * 0.45;

    // Palette: emerald-quartz when PQC armed vs muted Prussian-slate / crimson breach when classical
    vec3 emeraldCore = vec3(0.03, 0.48, 0.36);
    vec3 emeraldRim = vec3(0.24, 0.90, 0.68);
    vec3 goldHighlight = vec3(0.95, 0.80, 0.44);
    vec3 classicalCore = vec3(0.14, 0.25, 0.42);
    vec3 breachCrimson = vec3(0.90, 0.14, 0.20);
    vec3 shorViolet = vec3(0.58, 0.30, 0.98);

    vec3 baseCore = mix(classicalCore, emeraldCore, uIsPqcArmed);
    vec3 baseRim = mix(vec3(0.42, 0.60, 0.84), emeraldRim, uIsPqcArmed);

    // Chromatic dispersion tint along grazing facets
    vec3 disp = vec3(
      baseRim.r * fresnelR + goldHighlight.r * fresnelR * 0.28,
      baseRim.g * fresnelG + 0.18 * fresnelG,
      baseRim.b * fresnelB + 0.22 * fresnelB
    );

    // Incoming Shor CRQC interference beam ricochet flash
    float ricochetWave = smoothstep(0.35, 0.98, sin(vLocalPos.y * 8.0 - uTime * 7.5 + length(vLocalPos.xz) * 4.0) * 0.5 + 0.5);
    float topImpact = smoothstep(0.1, 1.05, vLocalPos.y);
    vec3 shorDefenseFlash = mix(shorViolet, emeraldRim, 0.55) * (0.45 + ricochetWave * 0.85) * topImpact * uShorIntensity * uIsPqcArmed;
    vec3 shorBreachFlash = breachCrimson * (0.55 + 0.45 * sin(uTime * 11.0)) * uShorIntensity * (1.0 - uIsPqcArmed);

    vec3 col = baseCore * (0.72 + 0.28 * uDuskFactor);
    col += disp * (0.95 + 0.35 * uDuskFactor);
    col += mix(vec3(0.55, 0.72, 0.95), vec3(0.30, 0.95, 0.72), uIsPqcArmed) * latticeGrid * 0.48;
    col += vec3(1.0, 0.96, 0.88) * spec + goldHighlight * specRim;
    col += shorDefenseFlash + shorBreachFlash;

    float alpha = clamp(0.54 + fresnelG * 0.38 + latticeGrid * 0.14 + uShorIntensity * 0.12, 0.42, 0.94);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createLatticeCrystalRefractMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexShader: LATTICE_CRYSTAL_VERTEX_SHADER,
    fragmentShader: LATTICE_CRYSTAL_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uShorIntensity: { value: 0 },
      uIsPqcArmed: { value: 1 },
      uDuskFactor: { value: 0 },
      uSecurityRank: { value: 3 },
      uSunDirection: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() }
    }
  });
  mat.userData.tvtCustomShader = 'LatticeCrystalRefractGLSL';
  return mat;
}

// ---------------------------------------------------------------------------
// 2. SectionCutawayGLSL (Zero renderer.clippingPlanes — smooth titanium HSM cutaway!)
// Solid architectural poche cap + brushed champagne-gold cut-edge bevel rim.
// ---------------------------------------------------------------------------

export const SECTION_CUTAWAY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SECTION_CUTAWAY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec4 uClipPlane;
  uniform float uCutEnabled;
  uniform float uRimWidth;
  uniform vec3 uBaseColor;
  uniform vec3 uPocheColor;
  uniform vec3 uRimColor;
  uniform vec3 uSunDirection;
  uniform vec3 uSunColor;
  uniform vec3 uAmbientColor;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;

  void main() {
    float clipDist = dot(vWorldPos, uClipPlane.xyz) + uClipPlane.w;
    if (uCutEnabled > 0.5 && clipDist < 0.0) {
      discard;
    }

    vec3 N = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDirection);
    float rimMask = uCutEnabled > 0.5 ? (1.0 - smoothstep(0.0, max(uRimWidth, 0.02), clipDist)) : 0.0;

    vec3 col;
    if (!gl_FrontFacing && uCutEnabled > 0.5) {
      float hatch = 0.92 + 0.08 * sin((vWorldPos.x + vWorldPos.z) * 18.0);
      col = mix(uPocheColor * hatch, uRimColor * 1.18, rimMask * 0.92);
    } else {
      float brush = 0.95 + 0.05 * sin(vUv.x * 160.0 + vWorldPos.y * 24.0);
      float diff = max(dot(N, L), 0.0);
      vec3 H = normalize(V + L);
      float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.35;
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.22;
      float hemi = 0.5 + 0.5 * N.y;

      vec3 lit = uBaseColor * brush * (uAmbientColor * (0.48 + 0.42 * hemi) + uSunColor * diff * 0.82)
        + uSunColor * (spec + fresnel);
      col = mix(lit, uRimColor * 1.25, rimMask);
    }

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSectionCutawayMaterial(options: {
  baseColorHex?: string;
  pocheColorHex?: string;
  rimColorHex?: string;
  rimWidth?: number;
} = {}): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: SECTION_CUTAWAY_VERTEX_SHADER,
    fragmentShader: SECTION_CUTAWAY_FRAGMENT_SHADER,
    uniforms: {
      uClipPlane: { value: new THREE.Vector4(0, -1, 0, 10.0) },
      uCutEnabled: { value: 0.0 },
      uRimWidth: { value: options.rimWidth ?? 0.14 },
      uBaseColor: { value: new THREE.Color(options.baseColorHex ?? '#94a0ad') },
      uPocheColor: { value: new THREE.Color(options.pocheColorHex ?? '#1b2b42') },
      uRimColor: { value: new THREE.Color(options.rimColorHex ?? '#d4af5f') },
      uSunDirection: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
      uSunColor: { value: new THREE.Color('#fff1d6') },
      uAmbientColor: { value: new THREE.Color('#c8d5e4') }
    }
  });
  mat.userData.tvtCustomShader = 'SectionCutawayGLSL';
  return mat;
}

// ---------------------------------------------------------------------------
// 3. ShorQuantumBeamGLSL
// Overhead violet Quantum Fourier Transform (QFT) attack beam & phase rings.
// ---------------------------------------------------------------------------

export const SHOR_BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SHOR_BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAttackActive;
  uniform float uQubitIntensity;
  uniform float uIsPqcArmed;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float edgeFade = pow(abs(dot(N, V)), 0.75);

    // Helical QFT phase-estimation wave striations descending down the cone
    float qftWave = 0.5 + 0.5 * sin(vUv.y * 36.0 + uTime * (6.0 + uQubitIntensity * 6.0) + vUv.x * 12.566);
    float pulseBand = smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(vUv.y * 14.0 + uTime * 5.0));
    float verticalFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.85, vUv.y);

    vec3 violetBeam = vec3(0.52, 0.24, 0.96);
    vec3 crimsonBreach = vec3(0.95, 0.14, 0.22);
    vec3 emeraldRicochet = vec3(0.14, 0.88, 0.64);
    vec3 idlePrussian = vec3(0.22, 0.44, 0.78);

    // When PQC is armed, the lower tip of the beam shifts emerald as it ricochets off ML-KEM!
    float lowerRicochet = (1.0 - smoothstep(0.0, 0.42, vUv.y)) * uIsPqcArmed;
    vec3 activeCol = mix(crimsonBreach, violetBeam, 0.35 + 0.65 * uIsPqcArmed);
    activeCol = mix(activeCol, emeraldRicochet, lowerRicochet * 0.88);

    vec3 col = mix(idlePrussian, activeCol, uAttackActive) * (1.05 + qftWave * 0.95 + pulseBand * 0.55);
    float baseAlpha = mix(0.04, 0.44 + uQubitIntensity * 0.42, uAttackActive);
    float alpha = clamp(baseAlpha * edgeFade * verticalFade * (0.62 + qftWave * 0.62), 0.0, 0.90);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createShorQuantumBeamMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: SHOR_BEAM_VERTEX_SHADER,
    fragmentShader: SHOR_BEAM_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uAttackActive: { value: 0 },
      uQubitIntensity: { value: 0.65 },
      uIsPqcArmed: { value: 1 }
    }
  });
  mat.userData.tvtCustomShader = 'ShorQuantumBeamGLSL';
  return mat;
}

// ---------------------------------------------------------------------------
// 4. VolumetricFieldGLSL (Key-Encapsulation Streamline Ribbon)
// Luminous X25519 || ML-KEM key-share pulses flowing into the HSM core.
// ---------------------------------------------------------------------------

export const KEY_ENCAPS_FLOW_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const KEY_ENCAPS_FLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uOpacity;
  uniform vec3 uPrimaryColor;
  uniform vec3 uAccentColor;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float flow = fract(vUv.x * 3.0 - uTime * uFlowSpeed);
    float head = smoothstep(0.0, 0.72, flow) * smoothstep(1.0, 0.82, flow);
    float edgeTaper = sin(vUv.y * 3.14159);
    vec3 col = mix(uPrimaryColor, uAccentColor, head) * (0.78 + head * 1.45);
    float alpha = clamp(edgeTaper * (0.24 + head * 0.72) * uOpacity, 0.0, 0.92);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createKeyEncapsFlowMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: KEY_ENCAPS_FLOW_VERTEX_SHADER,
    fragmentShader: KEY_ENCAPS_FLOW_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uFlowSpeed: { value: 0.75 },
      uOpacity: { value: 0.84 },
      uPrimaryColor: { value: new THREE.Color('#0f766e') },
      uAccentColor: { value: new THREE.Color('#e0b354') }
    }
  });
  mat.userData.tvtCustomShader = 'VolumetricFieldGLSL:streamline-ribbon';
  return mat;
}

// ---------------------------------------------------------------------------
// 5. GenevaVaultDomeGLSL
// Architectural Geneva limestone gallery & subterranean Alpine dusk cyclorama.
// ---------------------------------------------------------------------------

export const GENEVA_DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  varying vec3 vWorldPos;

  void main() {
    vWorldDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const GENEVA_DOME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDuskFactor;
  uniform float uShorIntensity;
  uniform float uIsPqcArmed;

  varying vec3 vWorldDir;
  varying vec3 vWorldPos;

  void main() {
    float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
    float elev = clamp(vWorldDir.y, 0.0, 1.0);

    // DAYLIGHT: Warm Geneva Limestone-Ivory gallery skylight with delicate Prussian-sky zenith
    vec3 dayFloor = vec3(0.84, 0.80, 0.72);
    vec3 dayHorizon = vec3(0.94, 0.91, 0.85);
    vec3 dayZenith = vec3(0.82, 0.87, 0.93);
    vec3 dayCol = vWorldDir.y >= 0.0
      ? mix(dayHorizon, dayZenith, pow(elev, 0.65))
      : mix(dayHorizon, dayFloor, pow(clamp(-vWorldDir.y, 0.0, 1.0), 0.55));

    // Subtle sunlit clerestory warm wash from +X/+Z studio window
    float windowGlow = pow(max(dot(vWorldDir, normalize(vec3(0.55, 0.35, 0.75))), 0.0), 4.0);
    dayCol += vec3(0.08, 0.06, 0.03) * windowGlow;

    // VAULT_DUSK: Swiss Alpine subterranean Prussian-indigo vault dome
    vec3 duskFloor = vec3(0.03, 0.06, 0.11);
    vec3 duskHorizon = vec3(0.07, 0.13, 0.22);
    vec3 duskZenith = vec3(0.03, 0.07, 0.15);
    vec3 duskCol = vWorldDir.y >= 0.0
      ? mix(duskHorizon, duskZenith, pow(elev, 0.6))
      : mix(duskHorizon, duskFloor, pow(clamp(-vWorldDir.y, 0.0, 1.0), 0.5));

    // Faint architectural horological azimuth meridians on the upper vault dome
    float az = atan(vWorldDir.z, vWorldDir.x);
    float mer = smoothstep(0.985, 0.998, abs(cos(az * 6.0))) * smoothstep(0.04, 0.35, elev);
    float lat = smoothstep(0.985, 0.998, abs(sin(elev * 18.849))) * smoothstep(0.05, 0.30, elev);
    float draftingLines = (mer + lat) * 0.07;

    vec3 col = mix(dayCol, duskCol, uDuskFactor);
    vec3 lineTint = mix(vec3(0.56, 0.50, 0.40), vec3(0.32, 0.58, 0.86), uDuskFactor);
    col = mix(col, lineTint, draftingLines);

    // Subtle threat glow near zenith during Shor attack
    vec3 threatGlow = mix(vec3(0.75, 0.16, 0.22), vec3(0.34, 0.22, 0.65), uIsPqcArmed);
    col += threatGlow * pow(elev, 2.2) * uShorIntensity * (0.08 + 0.14 * uDuskFactor);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createGenevaVaultDomeMaterial(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: GENEVA_DOME_VERTEX_SHADER,
    fragmentShader: GENEVA_DOME_FRAGMENT_SHADER,
    uniforms: {
      uDuskFactor: { value: 0.0 },
      uShorIntensity: { value: 0.0 },
      uIsPqcArmed: { value: 1.0 }
    }
  });
  mat.userData.tvtCustomShader = 'GenevaVaultDomeGLSL';
  return mat;
}
