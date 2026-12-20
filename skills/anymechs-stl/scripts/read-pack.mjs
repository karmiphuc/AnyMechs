// Shared by the browser and Node. Supply one .mesh as a Uint8Array.
export async function readPack(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw = new Uint8Array(await new Response(stream).arrayBuffer())
  const end = raw.indexOf(10)
  if (end < 1 || end % 2 === 0) throw new Error('Missing or unaligned mesh header')
  const { surface, parts } = JSON.parse(new TextDecoder().decode(raw.subarray(0,end)))
  if (!Array.isArray(surface) || !surface.length || !Array.isArray(parts) || !parts.length)
    throw new Error('Expected a surface table and rigid parts')
  const data = new DataView(raw.buffer)
  let at = end + 1
  const blocks = []
  for (const [joint,tier,n,nearCount,farCount] of parts) {
    if (typeof joint !== 'string' || !joint || ![0,1,2].includes(tier) ||
      ![n,nearCount,farCount].every(Number.isSafeInteger) || n < 3 || n >= 65536 ||
      nearCount < 3 || nearCount % 3 || farCount < 0 || farCount % 3 ||
      at + 12*n + 2*(nearCount+farCount) > raw.length) throw new Error('Invalid joint block')
    const positions = new Float32Array(3*n), normals = new Float32Array(3*n)
    const paint = new Uint8Array(n), shade = new Uint8Array(n), axes = new Uint8Array(n)
    for (let j=0; j<n; j++,at+=12) {
      for (let k=0; k<3; k++) {
        positions[3*j+k] = data.getInt16(at+2*k, true) / 2048
        normals[3*j+k] = data.getInt8(at+6+k) / 127
      }
      paint[j] = raw[at+9]
      shade[j] = raw[at+10]
      axes[j] = raw[at+11]
      if (paint[j] >= surface.length || axes[j] > 2) throw new Error('Invalid paint or mapping axis')
    }
    function indices(count) {
      const array = new Uint16Array(count)
      for (let j=0; j<count; j++,at+=2) {
        array[j] = data.getUint16(at,true)
        if (array[j] >= n) throw new Error('Invalid vertex reference')
      }
      return array
    }
    blocks.push({ joint, tier, positions, normals, paint, shade, axes,
      near:indices(nearCount), far:indices(farCount) })
  }
  if (at !== raw.length) throw new Error('Unexpected mesh tail')
  return { surface, blocks }
}
