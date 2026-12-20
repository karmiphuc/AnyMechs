import * as T from 'three/webgpu'
import { assetURL } from './assets.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { pass, vec4, mix, texture, uv, vec3 } from 'three/tsl'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { loadSteel } from './rig/forge.js'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'

export async function createStudio() {
  const renderer = new T.WebGPURenderer({ antialias: true })
  await renderer.init()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  const reflectors = new RoomEnvironment()
  const baker = new T.PMREMGenerator(renderer)
  const environment = baker.fromScene(reflectors, .008, .1, 100, { size: 512 }).texture
  reflectors.dispose()
  baker.dispose()
  await Promise.all([loadSteel(), document.fonts.load('700 32px "Barlow Condensed"'),
    document.fonts.load('500 19px "IBM Plex Mono"')])
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1.2, .075, 1000)
  scene.environment = environment
  scene.environmentIntensity = .57
  scene.environmentRotation.y = -.38
  scene.background = new T.Color(0xb7c0c4)
  scene.fog = new T.Fog(0xb7c0c4, 49, 130)
  const floor = new T.MeshStandardNodeMaterial({ roughness: .91 })
  const map = await new T.TextureLoader().loadAsync(assetURL('material/rusty_metal_sheet_Diffuse.jpg'))
  map.wrapS = map.wrapT = T.RepeatWrapping
  const grain = texture(map, uv().mul(235)).g.add(texture(map, uv().mul(55)).g).sub(.9)
  floor.colorNode = vec3(.23,.249,.26).mul(grain.mul(.34).add(1))
  const ground = new T.Mesh(new T.PlaneGeometry(1800, 1800), floor)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground, new T.HemisphereLight(0xe9efff, 0xa69787, .49))
  const key = new T.DirectionalLight(0xfff8ea, 2.65)
  key.position.set(-13, 25, -18)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left:-16, right:16, bottom:-16, top:16, near:3, far:61 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(3072, 3072)
  key.shadow.normalBias = .018
  key.shadow.bias = -.00012
  key.shadow.radius = 5
  const rim = new T.DirectionalLight(0xe6f5ff, 1.64)
  rim.position.set(9, 14, 18)
  scene.add(key, rim)
  const pipeline = new T.RenderPipeline(renderer)
  const frame = pass(scene, camera, { samples: 4 })
  const occlusion = ao(frame.getTextureNode('depth'), null, camera)
  occlusion.radius.value = .67
  occlusion.samples.value = 16
  occlusion.thickness.value = .36
  pipeline.outputNode = vec4(frame.getTextureNode('output').rgb.mul(mix(.22, 1, occlusion.getTextureNode().r)), 1)
  const clay = new T.MeshStandardMaterial({ color: 0x90918e, roughness: .43, metalness: .19 })
  const render = (lens = camera) => lens === camera ? pipeline.render() : renderer.render(scene, lens)
  return { camera, scene, renderer, clay, render, ground,
    backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL' }
}
