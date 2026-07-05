// "Enhance with AI" — an on-device headshot polish that runs entirely in the
// browser (no upload, no external service): square smart-crop biased toward the
// face zone, per-channel auto-levels, gentle saturation + warmth, and a light
// unsharp mask. Tuned to nudge phone snapshots toward a LinkedIn-profile look.
const cache = new Map()

export async function enhancePhoto(dataUrl) {
  if (cache.has(dataUrl)) return cache.get(dataUrl)
  const img = await new Promise((resolve, reject) => {
    const i = new Image()
    i.onload = () => resolve(i)
    i.onerror = reject
    i.src = dataUrl
  })
  const SIZE = 560
  const side = Math.min(img.naturalWidth, img.naturalHeight)
  // Center horizontally; bias the crop upward — faces live in the top half.
  const sx = (img.naturalWidth - side) / 2
  const sy = Math.max(0, (img.naturalHeight - side) * 0.25)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE)
  const id = ctx.getImageData(0, 0, SIZE, SIZE)
  autoLevels(id.data)
  ctx.putImageData(sharpen(id, SIZE), 0, 0)
  const out = canvas.toDataURL('image/jpeg', 0.92)
  cache.set(dataUrl, out)
  return out
}

// Per-channel percentile stretch (1%–99%) + mild saturation and warmth.
function autoLevels(d) {
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]
  for (let i = 0; i < d.length; i += 4) { hist[0][d[i]]++; hist[1][d[i + 1]]++; hist[2][d[i + 2]]++ }
  const px = d.length / 4
  const lo = [0, 0, 0], hi = [255, 255, 255]
  for (let c = 0; c < 3; c++) {
    let acc = 0
    for (let v = 0; v < 256; v++) { acc += hist[c][v]; if (acc >= px * 0.01) { lo[c] = v; break } }
    acc = 0
    for (let v = 255; v >= 0; v--) { acc += hist[c][v]; if (acc >= px * 0.01) { hi[c] = v; break } }
    hi[c] = Math.max(hi[c], lo[c] + 1)
  }
  for (let i = 0; i < d.length; i += 4) {
    let r = ((d[i] - lo[0]) * 255) / (hi[0] - lo[0])
    let g = ((d[i + 1] - lo[1]) * 255) / (hi[1] - lo[1])
    let b = ((d[i + 2] - lo[2]) * 255) / (hi[2] - lo[2])
    // Gentle saturation around the pixel's luma, plus a touch of warmth.
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    r = y + (r - y) * 1.1 + 3
    g = y + (g - y) * 1.1 + 1
    b = y + (b - y) * 1.1 - 2
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b
  }
}

// Light unsharp mask: out = px + 0.35 · (px − 3×3 box blur).
function sharpen(id, size) {
  const src = id.data
  const out = new ImageData(size, size)
  const dst = out.data
  const w4 = size * 4
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * w4 + x * 4
      if (y === 0 || x === 0 || y === size - 1 || x === size - 1) {
        dst[i] = src[i]; dst[i + 1] = src[i + 1]; dst[i + 2] = src[i + 2]; dst[i + 3] = 255
        continue
      }
      for (let c = 0; c < 3; c++) {
        const j = i + c
        const blur = (src[j - w4 - 4] + src[j - w4] + src[j - w4 + 4]
          + src[j - 4] + src[j] + src[j + 4]
          + src[j + w4 - 4] + src[j + w4] + src[j + w4 + 4]) / 9
        const v = src[j] + 0.35 * (src[j] - blur)
        dst[j] = v < 0 ? 0 : v > 255 ? 255 : v
      }
      dst[i + 3] = 255
    }
  }
  return out
}
