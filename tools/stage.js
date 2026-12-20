import { createStudio } from '../src/studio.js'
import { buildWalker } from '../src/workshop.js'
import { extent, lensFor, planViews, validatePlan } from '../src/cameras.js'

const lab = await createStudio()
const { renderer, camera, scene, clay, render, backend } = lab
async function digest(typedArray) {
  const bytes = await crypto.subtle.digest('SHA-256', typedArray)
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('')
}

window.prepare = async ({ index, fit, phase, locked }) => {
  const walker = buildWalker(index, fit)
  const { rig, model, coat, name } = walker
  scene.add(rig.root)
  const mesh = rig.root.children[0]
  if (phase === 'clay') mesh.material = clay
  const plan = validatePlan(locked ?? planViews(walker), name)
  const { views, width, height, fov } = plan
  for (const [i, v] of views.entries()) {
    if ((i < 8 || v.span) && !(extent(rig, lensFor(v, width / height, fov)) < 1))
      throw new Error('Clipped full view ' + v.name)
  }
  renderer.setSize(width, height)
  const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d')
  sheet.width = 3 * 432
  sheet.height = 66 + Math.ceil(views.length / 3) * 391
  ctx.fillStyle = '#101519'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  ctx.fillStyle = '#f1eee6'
  ctx.font = '700 33px "Barlow Condensed"'
  ctx.fillText([name, fit, phase].join('   /   ').toUpperCase(), 14, 44)
  ctx.font = '500 15px "IBM Plex Mono"'
  ctx.fillStyle = '#cefa57'
  ctx.fillText('ANYMECHS    /    ' + backend.toUpperCase(), 1080, 40)
  const stamp = document.createElement('canvas'), seen = new Set()
  stamp.width = stamp.height = 32
  const draw = stamp.getContext('2d')
  window.shoot = async i => {
    if (i === views.length) return sheet.toDataURL('image/jpeg', .93)
    const view = views[i], lens = lensFor(view, width / height, fov, camera)
    await new Promise(requestAnimationFrame)
    render(lens)
    draw.drawImage(renderer.domElement, 0, 0, 32, 32)
    const signature = stamp.toDataURL()
    if (seen.has(signature)) throw new Error('Repeated image at ' + view.name)
    seen.add(signature)
    const x = i % 3 * 432, y = 66 + Math.floor(i / 3) * 391
    ctx.drawImage(renderer.domElement, x + 3, y, 426, 355)
    ctx.fillStyle = '#f1eee6'
    ctx.fillText(String(i + 1).padStart(2, '0') + '  ' + view.name.toUpperCase(), x + 12, y + 378)
    return renderer.domElement.toDataURL('image/png')
  }
  const { index: triangles, attributes } = mesh.geometry
  const { position, normal, skinIndex } = attributes
  const pose = new Float32Array(mesh.skeleton.bones.flatMap(bone => bone.matrixWorld.elements))
  // Lane zero owns the rigid piece. Layer IDs change when the armor is repainted.
  const bones = skinIndex.array.filter((_,i) => i % skinIndex.itemSize === 0)
  const geometry = await Promise.all([triangles.array, position.array, normal.array, bones, pose].map(digest))
  return { plan, name, fit, phase, guns: walker.fit.guns, backend, geometry, coat, triangles: model.end[2] / 3 }
}

window.portraits = async (index) => {
  const { rig } = buildWalker(index)
  scene.add(rig.root)
  const { views, fov } = planViews({ rig, name: rig.root.name, model: rig.arm(0).model })
  const v = { ...views[5], yaw: -29, pitch: 10 }
  renderer.setSize(360, 244)
  const aspect = 360 / 244
  for (let i=0; i<3; i++) v.distance *= extent(rig,lensFor(v, aspect, fov)) / .91
  render(lensFor(v, aspect, fov, camera))
  const data = renderer.domElement.toDataURL('image/webp', .88)
  rig.dispose()
  return data
}
