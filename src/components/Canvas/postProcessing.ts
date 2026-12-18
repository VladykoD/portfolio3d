import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { POSTPROCESSING_CONFIG } from './config';
import { RadialRGBShiftShader } from './RadialRGBShiftShader';
import { isPreloaderDisabled } from '@/components/Preloader/data';
import { RevealShader } from '@/components/Preloader/RevealShader';

// @ts-ignore
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
// @ts-ignore
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
// @ts-ignore
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass';
// @ts-ignore
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader';
// @ts-ignore
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass';
// @ts-ignore
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';

export interface PostProcessingPipeline {
  effectComposer: EffectComposer;
  renderPass: RenderPass;
  revealPass: ShaderPass;
}

export function createPostProcessing(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  reducedMotion: boolean,
): PostProcessingPipeline {
  const effectComposer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  effectComposer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass();
  bloomPass.strength = POSTPROCESSING_CONFIG.bloom.strength;
  bloomPass.radius = POSTPROCESSING_CONFIG.bloom.radius;
  bloomPass.threshold = POSTPROCESSING_CONFIG.bloom.threshold;
  effectComposer.addPass(bloomPass);

  const { amount, innerRadius, outerRadius } = POSTPROCESSING_CONFIG.radialRgbShift;
  const rgbShiftPass = new ShaderPass(RadialRGBShiftShader);
  rgbShiftPass.uniforms['uAmount'].value = amount;
  rgbShiftPass.uniforms['uInnerRadius'].value = innerRadius;
  rgbShiftPass.uniforms['uOuterRadius'].value = outerRadius;
  effectComposer.addPass(rgbShiftPass);

  const { noiseIntensity, scanlinesIntensity, scanlinesCount, grayscale } =
    POSTPROCESSING_CONFIG.film;
  const filmPass = new FilmPass(noiseIntensity, scanlinesIntensity, scanlinesCount, grayscale);
  effectComposer.addPass(filmPass);

  const gammaCorrectionPass = new ShaderPass(GammaCorrectionShader);
  effectComposer.addPass(gammaCorrectionPass);

  const revealPass = new ShaderPass(RevealShader);
  effectComposer.addPass(revealPass);

  if (reducedMotion || isPreloaderDisabled) revealPass.enabled = false;

  return { effectComposer, renderPass, revealPass };
}
