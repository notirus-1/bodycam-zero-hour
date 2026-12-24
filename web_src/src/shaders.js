import * as THREE from 'three';

export const BodycamShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDistortion: { value: 0.20 },
    uChromatic: { value: 0.0038 },
    uGrain: { value: 0.028 },
    uFlash: { value: 0.0 },
    uDamage: { value: 0.0 },
    uNvg: { value: 0.0 },
    uAspect: { value: 1.777 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDistortion;
    uniform float uChromatic;
    uniform float uGrain;
    uniform float uFlash;
    uniform float uDamage;
    uniform float uNvg;
    uniform float uAspect;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    vec2 barrelDistort(vec2 uv, float k) {
      vec2 centered = uv - 0.5;
      centered.x *= uAspect;
      float r2 = dot(centered, centered);
      float factor = 1.0 + k * r2 + (k * 0.45) * r2 * r2;
      vec2 distorted = centered * factor;
      distorted.x /= uAspect;
      return distorted + 0.5;
    }

    void main() {
      // Slightly zoom in so barrel edges don't clip black borders
      vec2 baseUv = (vUv - 0.5) * 0.91 + 0.5;
      vec2 uv = barrelDistort(baseUv, uDistortion);

      // Out-of-bounds dark bodycam bezel edge
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        gl_FragColor = vec4(0.01, 0.01, 0.012, 1.0);
        return;
      }

      vec2 dir = uv - 0.5;
      float dist = length(dir);
      float ca = uChromatic * (0.4 + dist * 2.2) + uDamage * 0.008;

      float r = texture2D(tDiffuse, clamp(uv + dir * ca, 0.001, 0.999)).r;
      float g = texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).g;
      float b = texture2D(tDiffuse, clamp(uv - dir * ca, 0.001, 0.999)).b;
      vec3 col = vec3(r, g, b);

      // Gritty low-saturation police bodycam color grade (unless NVG active)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      if (uNvg > 0.5) {
        float amp = pow(clamp(luma * 1.38 + 0.03, 0.0, 0.92), 0.88);
        col = vec3(amp * 0.24, amp * 0.95, amp * 0.44);
      } else {
        col = mix(vec3(luma), col, 0.80);
        col.b += 0.01 * (1.0 - luma);
      }

      // Subtle low-light ISO sensor grain
      float n = hash(uv * vec2(640.0, 360.0) + fract(uTime * 17.31) * 100.0) - 0.5;
      float noiseAmp = uGrain * (1.15 - luma * 0.5 + uNvg * 0.55);
      col += n * noiseAmp;

      // Subtle digital scanlines
      float scan = sin(uv.y * 540.0 + uTime * 8.0) * 0.005;
      col -= scan;

      // Bodycam lens vignette
      float vig = smoothstep(0.92, 0.28, dist * 1.15);
      col *= mix(0.55, 1.0, vig);

      // Damage crimson tunnel vision
      if (uDamage > 0.001) {
        float bloodVig = smoothstep(0.22, 0.75, dist) * uDamage;
        col = mix(col, vec3(0.55, 0.02, 0.02), clamp(bloodVig * 0.85, 0.0, 0.85));
      }

      // Flashbang white-out
      if (uFlash > 0.001) {
        col = mix(col, vec3(0.98, 0.99, 1.0), clamp(uFlash, 0.0, 1.0));
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
