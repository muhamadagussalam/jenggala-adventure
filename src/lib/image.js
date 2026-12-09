function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('File gambar tidak valid.'))
    image.src = src
  })
}

/**
 * Kompres foto menjadi data URL JPEG kecil (di bawah batas sel Google Sheets).
 * Target maksimum ~32.000 karakter base64.
 */
export async function compressImage(file, options = {}) {
  if (!file) throw new Error('Pilih file gambar terlebih dahulu.')
  if (!String(file.type).startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).')
  }

  const maxSize = options.maxSize || 420
  const source = await readFile(file)
  const image = await loadImage(source)
  const ratio = Math.min(1, maxSize / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * ratio))
  const height = Math.max(1, Math.round(image.height * ratio))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  let quality = options.quality || 0.72
  let dataUrl = canvas.toDataURL('image/jpeg', quality)
  while (dataUrl.length > 34000 && quality > 0.36) {
    quality -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', quality)
  }
  return dataUrl
}
