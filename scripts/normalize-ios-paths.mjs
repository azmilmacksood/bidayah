import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Capacitor 8 emits Windows separators in Swift string literals on Windows.
const path = fileURLToPath(new URL('../ios/App/CapApp-SPM/Package.swift', import.meta.url))
const source = await readFile(path, 'utf8')
const normalized = source.replace(/path: "([^"]+)"/g, (_, value) => `path: "${value.replaceAll('\\', '/')}"`)
if (source !== normalized) await writeFile(path, normalized)
