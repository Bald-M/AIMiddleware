import { Capability, ModelConfig } from '../types'
import { loadModelsConfig } from './modelConfig'

export interface RouteDecision {
  taskType: Capability
  candidates: ModelConfig[]
  selected: ModelConfig | null
}

export async function decideRoute(taskType: Capability): Promise<RouteDecision> {
  const cfg = await loadModelsConfig()
  const prefKeys = cfg.routing.preferences[taskType] || []
  const candidates = prefKeys
    .map(key => cfg.models.find(m => m.key === key))
    .filter(Boolean) as ModelConfig[]

  let selected: ModelConfig | null = null
  for (const m of candidates) {
    if (m.capabilities.includes(taskType)) {
      selected = m
      break
    }
  }
  // Fallback: first model that has capability
  if (!selected && cfg.routing.fallback) {
    const any = cfg.models.find(m => m.capabilities.includes(taskType)) || null
    selected = any
  }

  return { taskType, candidates, selected }
}