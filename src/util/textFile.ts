import { invoke, isTauri } from '@tauri-apps/api/core'
import { open, save } from '@tauri-apps/plugin-dialog'

export interface FileFilter {
  name: string
  extensions: string[]
}

/** 弹出保存对话框并写入 UTF-8 文本文件；网页预览环境降级为浏览器下载。 */
export async function saveTextToFile(
  content: string,
  options: { title: string; defaultPath: string; filters: FileFilter[] },
): Promise<boolean> {
  if (isTauri()) {
    const destination = await save(options)
    if (!destination) return false
    await invoke('save_text_file', { path: destination, content })
    return true
  }
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = options.defaultPath
  link.click()
  URL.revokeObjectURL(url)
  return true
}

/** 弹出打开文件对话框并读取 UTF-8 文本文件；用户取消时返回 undefined。 */
export async function readTextFromFile(options: {
  title: string
  filters: FileFilter[]
}): Promise<string | undefined> {
  if (isTauri()) {
    const selected = await open({
      title: options.title,
      multiple: false,
      filters: options.filters,
    })
    if (typeof selected !== 'string') return undefined
    return invoke<string>('read_text_file', { path: selected })
  }
  return new Promise<string | undefined>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = options.filters
      .flatMap((filter) => filter.extensions.map((ext) => `.${ext}`))
      .join(',')
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return resolve(undefined)
      file.text().then(resolve, reject)
    }
    input.click()
  })
}
