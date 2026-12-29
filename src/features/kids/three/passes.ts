/**
 * Two small post-processing shaders for the Kids Zone:
 * - Volumetric light (screen-space "god rays"): bright pixels are smeared along lines toward the
 *   sun's position on screen, so light seems to shine through the air and between trees.
 * - Colour grading: lift / gamma / gain, saturation, a warm split-tone, a gentle vignette and fine
 *   film grain, applied after tone mapping so every scene shares one warm Zimbabwean look.
 */
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export function godRaysPass() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      sun: { value: new THREE.Vector2(0.5, 0.8) },
      strength: { value: 0.45 },
      threshold: { value: 0.72 },
      visible: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 sun; uniform float strength; uniform float threshold; uniform float visible;
      varying vec2 vUv;
      void main() {
        vec4 base = texture2D(tDiffuse, vUv);
        vec2 step = (vUv - sun) / 48.0;
        vec2 uv = vUv;
        float decay = 1.0, sum = 0.0;
        for (int i = 0; i < 48; i++) {
          uv -= step;
          vec3 c = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          // Only light near the sun casts shafts; bright signs or orbs elsewhere don't streak.
          sum += max(l - threshold, 0.0) * decay * exp(-length((uv - sun) * vec2(1.0, 0.6)) * 6.0);
          decay *= 0.965;
        }
        vec3 shaft = vec3(1.0, 0.86, 0.62) * sum / 48.0 * strength * 6.0 * visible;
        gl_FragColor = vec4(base.rgb + shaft, base.a);
      }`,
  });
}

export interface Grade { saturation: number; warmth: number; contrast: number; vignette: number; grain: number }
export const ZIM_GOLDEN: Grade = { saturation: 1.12, warmth: 0.06, contrast: 1.06, vignette: 0.28, grain: 0.025 };

export function gradePass(g: Grade = ZIM_GOLDEN) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      saturation: { value: g.saturation }, warmth: { value: g.warmth }, contrast: { value: g.contrast },
      vignette: { value: g.vignette }, grain: { value: g.grain }, time: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float saturation; uniform float warmth; uniform float contrast;
      uniform float vignette; uniform float grain; uniform float time;
      varying vec2 vUv;
      float rand(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, saturation);                       // saturation
        c = (c - 0.5) * contrast + 0.5;                        // contrast around mid-grey
        c += vec3(warmth, warmth * 0.35, -warmth) * (1.0 - l); // warm shadows and mids, highlights stay clean
        c += vec3(-0.01, 0.0, 0.02) * l;                       // a hint of cool in the highlights (split tone)
        float d = distance(vUv, vec2(0.5));
        c *= 1.0 - vignette * smoothstep(0.35, 0.85, d);       // vignette
        c += (rand(vUv * 731.0) - 0.5) * grain;                // fine film grain
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
  });
}
