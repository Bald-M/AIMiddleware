import { promises as fs } from 'fs'
import path from 'path'
import { ModelsFile, ModelConfig } from '../types'

let cachedConfig: ModelsFile | null = null

export async function loadModelsConfig(): Promise<ModelsFile> {
  if (cachedConfig) return cachedConfig
  const filePath = path.resolve(__dirname, '../config/models.json')
  const raw = await fs.readFile(filePath, 'utf-8')
  const json = JSON.parse(raw) as ModelsFile
  cachedConfig = json
  return json
}

export async function getModelByKey(key: string): Promise<ModelConfig | undefined> {
  const cfg = await loadModelsConfig()
  return cfg.models.find(m => m.key === key)
}