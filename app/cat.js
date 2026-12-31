const sources = new Map()
function image(name) {
  if (!sources.has(name)) {
    const photo = new Image()
    photo.src = './assets/' + name + '.png'
    sources.set(name, photo)
  }
  return sources.get(name)
}
const file = (coat, sheet) => (coat === 'white' ? sheet : sheet === 'hero' ? 'ginger' : 'ginger-' + sheet)
// An alpha cutoff in the walk renderer suppresses the faint backing grid
// between paws. Cache it once, never per animation frame.
const strideCache = new WeakMap()
function strides(photo) {
  if (!strideCache.has(photo)) {
    const canvas = document.createElement('canvas')
    const w = (canvas.width = photo.naturalWidth),
      h = (canvas.height = photo.naturalHeight)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(photo, 0, 0)
    const pixels = ctx.getImageData(0, 0, w, h)
    for (let i = 3; i < pixels.data.length; i += 4) {
      pixels.data[i] = (pixels.data[i] - 172) * 3.08
    }
    ctx.putImageData(pixels, 0, 0)
    strideCache.set(photo, canvas)
  }
  return strideCache.get(photo)
}
export function prepare(coat) {
  return Promise.all(
    ['hero', 'blink', 'care', 'walk', 'moods'].map((kind) => image(file(coat, kind)).decode()),
  )
}
export function portrait(canvas, coat) {
  const img = image(file(coat, 'hero'))
  const ctx = canvas.getContext('2d')
  img.decode().then(() => {
    ctx.clearRect(0, 0, 180, 180)
    ctx.drawImage(img, 125, 0, 910, 910, 0, 0, 180, 180)
  })
}

// Each pose uses a separate photorealistic frame. Keep the foot line fixed when
// switching between the different aspect ratios of the contact sheets.
export function drawCat(ctx, coat, pose, frame, direction = 1) {
  const walking = pose === 'walk'
  const sheet = walking
    ? 'walk'
    : ['feed', 'milk', 'play'].includes(pose)
      ? 'care'
      : pose === 'sit'
        ? 'hero'
        : 'moods'
  const photo = image(file(coat, sheet))
  if (!photo.naturalWidth) return
  const col = sheet === 'hero' ? 1 : 2
  const rows = sheet === 'hero' ? 1 : sheet === 'moods' ? 2 : 3
  const index = {
    sit: 0,
    blink: 0,
    wave: 1,
    nap: 2,
    groom: 3,
    walk: frame,
    feed: frame,
    milk: 2 + frame,
    play: 4 + frame,
  }[pose]
  const w = photo.naturalWidth / col,
    h = photo.naturalHeight / rows
  const x = (index % col) * w,
    y = Math.floor(index / col) * h
  const width = walking ? 1620 : sheet === 'care' ? 1020 : 1000
  const height = (width * h) / w
  const bottom = walking ? 1035 : pose === 'nap' ? 1100 : sheet === 'care' ? 1030 : 1000
  if (pose === 'blink') {
    // Only the eyes close. Keep the original whiskers, body and silhouette.
    drawCat(ctx, coat, 'sit', 0)
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(663, 276, 157, 57, 0.14, 0, Math.PI * 2)
    ctx.clip()
    const closed = image(file(coat, 'blink'))
    if (closed.naturalWidth) ctx.drawImage(closed, 200, 0, 1000, 1000)
    ctx.restore()
    return
  }
  ctx.clearRect(0, 0, 1400, 1000)
  ctx.save()
  ctx.translate(700, bottom)
  ctx.scale(direction, 1)
  const source = walking ? strides(photo) : photo
  const cut = pose === 'play' && !frame ? 22 : 0
  ctx.drawImage(source, x, y, w - cut, h, -width / 2, -height, width * (1 - cut / w), height)
  ctx.restore()
}
