export class InvalidUpload extends Error {}

export function validateUploadForm(form: FormData) {
  for (const field of ['imageFile', 'labelsFile']) {
    const file = form.get(field)
    if (file && typeof file !== 'string' && file.size > (field === 'imageFile' ? 25 : 2) * 1024 * 1024) {
      throw new InvalidUpload('File vượt giới hạn dung lượng.')
    }
  }
  const base64 = form.get('imageBase64')
  if (typeof base64 === 'string' && base64.length > 35 * 1024 * 1024) throw new InvalidUpload('Ảnh vượt giới hạn dung lượng.')
  for (const field of ['confThreshold', 'iouThreshold']) {
    const value = form.get(field)
    if (value !== null && (typeof value !== 'string' || !value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 1)) {
      throw new InvalidUpload('Ngưỡng phải là số hữu hạn từ 0 đến 1.')
    }
  }
  for (const field of ['modelFile', 'imageFile', 'labelsFile']) {
    const entries = form.getAll(field)
    if (entries.length > 1 || entries.some(value => typeof value === 'string')) {
      throw new InvalidUpload(`${field} phải là một file tải lên.`)
    }
  }
  for (const field of ['modelId', 'imageBase64', 'confThreshold', 'iouThreshold', 'imgsz', 'norm', 'taskType']) {
    const entries = form.getAll(field)
    if (entries.length > 1 || entries.some(value => typeof value !== 'string')) {
      throw new InvalidUpload(`${field} phải là chuỗi văn bản.`)
    }
  }
}
