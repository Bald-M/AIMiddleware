import { AnalyzeResult, Capability } from '../types'
import { loadModelsConfig } from './modelConfig'

function detectLanguage(text: string): 'zh' | 'en' | 'unknown' {
  if (/[0-]/.test(text) && !/[\u4e00-\u9fa5]/.test(text)) return 'en'
  if (/[\u4e00-\u9fa5]/.test(text)) return 'zh'
  return 'unknown'
}

function heuristicTaskType(text: string): Capability {
  const t = text.toLowerCase()
  const imageKeywords = ['图片', '照片', '生成图片', '图像', 'image', 'photo', '生成 一张', 'render']
  const codeKeywords = ['代码', '编程', '函数', '实现', 'bug', '修复', '写一个', 'java', 'javascript', 'python', 'typescript', 'shell', 'sql']

  if (imageKeywords.some(k => t.includes(k))) return 'image_generation'
  if (codeKeywords.some(k => t.includes(k))) return 'code_generation'
  return 'chat_completion'
}

async function tryGeminiAnalyze(text: string): Promise<Partial<AnalyzeResult> | null> {
  const cfg = await loadModelsConfig()
  const gemini = cfg.models.find(m => m.key === 'google-gemini-pro')
  if (!gemini || !gemini.token) return null

  // Compose prompt to classify and translate to English
  const instruction = `You are a router. Task:
1) Classify the user's intent as one of: image_generation | code_generation | chat_completion.
2) Translate the user's request to clear English.
Return JSON with fields: taskType, translatedText, confidence (0-1), reason.`

  const body = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${instruction}\n\nUser request:\n${text}` }]
      }
    ]
  }

  try {
    const url = `${gemini.baseUrl}/models/${gemini.model}:generateContent`
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-goog-api-key': gemini.token },
      body: JSON.stringify(body)
    })
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '<no body>')
      console.error('Gemini analyze non-ok response', { status: resp.status, body: txt })
      return null
    }
    const data = await resp.json()
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || data?.candidates?.[0]?.content?.parts?.[0]?.stringValue
    if (!content) return null
    // Try parse JSON from the model output
    const match = content.match(/\{[\s\S]*\}/)
    if (!match) return null
    const parsed = JSON.parse(match[0])
    const taskType = parsed.taskType as Capability
    const translatedText = String(parsed.translatedText || text)
    const confidence = Number(parsed.confidence ?? 0.7)
    const reason = String(parsed.reason ?? 'gemini analysis')
    return { taskType, translatedText, confidence, reason }
  } catch (err) {
    console.error('Gemini analyze request failed', err)
    return null
  }
}

export async function analyzeIntent(text: string): Promise<AnalyzeResult> {
  const detectedLanguage = detectLanguage(text)

  const gemini = await tryGeminiAnalyze(text)
  if (gemini && gemini.taskType) {
    return {
      taskType: gemini.taskType,
      detectedLanguage,
      translatedText: gemini.translatedText || text,
      confidence: gemini.confidence ?? 0.7,
      reason: gemini.reason || 'gemini'
    }
  }

  const taskType = heuristicTaskType(text)
  const translatedText = detectedLanguage === 'zh' ? text /* TODO: plug translator */ : text
  return {
    taskType,
    detectedLanguage,
    translatedText,
    confidence: 0.6,
    reason: 'heuristic'
  }
}