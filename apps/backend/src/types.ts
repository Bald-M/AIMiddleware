export type Capability = 'image_generation' | 'code_generation' | 'chat_completion'

export interface ModelConfig {
  key: string
  provider: 'google' | 'openai' | 'anthropic' | string
  model: string
  baseUrl: string
  token: string
  capabilities: Capability[]
  defaults?: Record<string, any>
  limits?: {
    maxInputTokens?: number
    maxOutputTokens?: number
  }
}

export interface ModelsFile {
  version: number
  models: ModelConfig[]
  routing: {
    preferences: Record<Capability | string, string[]>
    fallback: boolean
    timeoutsMs: Record<string, number>
  }
}

export interface AnalyzeResult {
  taskType: Capability
  detectedLanguage: 'zh' | 'en' | 'unknown'
  translatedText: string
  confidence: number
  reason: string
}