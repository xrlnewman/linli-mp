/**
 * 生成 tabBar 占位图标 PNG（无外部依赖，纯 Node + zlib）
 * 画 4 个简单可辨识的像素图形（首页/跑腿/搭子/我的），各两色（灰=未选 橙=选中）
 * 后续可由设计替换为正式图标，保持文件名不变即可。
 *
 * 用法：node scripts/gen-tabbar-icons.cjs
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const SIZE = 81 // 81x81 接近 tabBar 推荐尺寸
const OUT_DIR = path.resolve(__dirname, '../src/static/tabbar')

// CRC32（PNG 块校验）
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

/**
 * pixels: Uint8Array RGBA (SIZE*SIZE*4) -> PNG Buffer
 */
function encodePng(pixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0)
  ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // color type RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  // 每行前置 filter byte 0
  const stride = SIZE * 4
  const raw = Buffer.alloc((stride + 1) * SIZE)
  for (let y = 0; y < SIZE; y++) {
    raw[y * (stride + 1)] = 0
    pixels.copy
      ? pixels.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride)
      : Buffer.from(pixels.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1)
  }
  const idat = zlib.deflateSync(raw)
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 在画布上画点的辅助
function makeCanvas() {
  return new Uint8Array(SIZE * SIZE * 4) // 全透明
}
function setPx(buf, x, y, [r, g, b], a = 255) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  buf[i] = r
  buf[i + 1] = g
  buf[i + 2] = b
  buf[i + 3] = a
}
function fillRect(buf, x0, y0, w, h, color) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) setPx(buf, x, y, color)
}
function fillDisc(buf, cx, cy, r, color) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(buf, x, y, color)
}

/* 4 个图形：用粗像素块画出可辨识轮廓 */
function drawHome(buf, c) {
  // 屋顶三角
  for (let y = 18; y <= 38; y++) {
    const half = y - 18
    fillRect(buf, 40 - half, y, half * 2 + 1, 1, c)
  }
  // 房身
  fillRect(buf, 26, 38, 30, 26, c)
  // 门（镂空）：用透明覆盖
  fillRect(buf, 36, 48, 10, 16, [0, 0, 0])
  for (let y = 48; y < 64; y++) for (let x = 36; x < 46; x++) setPx(buf, x, y, [0, 0, 0], 0)
}
function drawErrand(buf, c) {
  // 电瓶车/跑腿：两个轮子 + 车身横杠（简化为奔跑感）
  fillDisc(buf, 28, 56, 9, c)
  fillDisc(buf, 56, 56, 9, c)
  fillRect(buf, 24, 34, 30, 6, c) // 车把横杆
  fillRect(buf, 48, 34, 6, 22, c) // 立杆
  fillRect(buf, 24, 38, 6, 18, c)
}
function drawCompanion(buf, c) {
  // 两个人（搭子）：两个头 + 两个身体
  fillDisc(buf, 30, 28, 9, c)
  fillDisc(buf, 51, 28, 9, c)
  // 身体（梯形近似用矩形）
  fillRect(buf, 19, 40, 22, 22, c)
  fillRect(buf, 40, 40, 22, 22, c)
}
function drawProfile(buf, c) {
  // 单人：头 + 肩
  fillDisc(buf, 40, 30, 12, c)
  fillRect(buf, 22, 50, 36, 18, c)
  // 底部圆角感
  fillDisc(buf, 22, 60, 8, c)
  fillDisc(buf, 58, 60, 8, c)
}

const GLYPHS = {
  home: drawHome,
  errand: drawErrand,
  companion: drawCompanion,
  profile: drawProfile,
}
const GREY = [138, 138, 138] // #8a8a8a
const ORANGE = [255, 122, 69] // #ff7a45

fs.mkdirSync(OUT_DIR, { recursive: true })
for (const [name, draw] of Object.entries(GLYPHS)) {
  const normal = makeCanvas()
  draw(normal, GREY)
  fs.writeFileSync(path.join(OUT_DIR, `${name}.png`), encodePng(normal))

  const active = makeCanvas()
  draw(active, ORANGE)
  fs.writeFileSync(path.join(OUT_DIR, `${name}-on.png`), encodePng(active))
}
console.log('tabbar icons generated at', OUT_DIR)
