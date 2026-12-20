import { ExtrudeGeometry, Mesh, Path, Shape } from 'three/webgpu'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// A hinge plate with a bored pin seat. Dimensions are print units (mm).
const outline = new Shape()
outline.moveTo(-28,-18)
for (const [x,y] of [[22,-18],[47,-8],[47,8],[22,18],[-28,18],[-35,11],[-35,-11]]) outline.lineTo(x,y)
outline.closePath()
const bore = new Path()
bore.absarc(0,0,9,0,Math.PI*2,false)
outline.holes.push(bore)
const shell = new ExtrudeGeometry(outline, {
  depth:10, bevelSize:1, bevelThickness:1, bevelSegments:3, curveSegments:24
})
const dest = resolve(process.argv[2] || 'results/print')
mkdirSync(dest, { recursive:true })
const exporter = new STLExporter()
const payload = exporter.parse(new Mesh(shell), { binary:true })
writeFileSync(resolve(dest, 'hinge.stl'), new Uint8Array(payload.buffer), { flag:'wx' })
console.log('Wrote', shell.attributes.position.count / 3, 'triangles to', dest)
shell.dispose()
