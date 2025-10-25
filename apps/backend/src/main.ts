import Koa from 'koa'
import Router from 'koa-router'
import bodyParser from 'koa-bodyparser'
import { analyzeIntent } from './services/analyzer'
import { decideRoute } from './services/router'

const app = new Koa()
const router = new Router()



// CORS middleware
app.use(async (ctx, next) => {
  ctx.set('Access-Control-Allow-Origin', '*')
  ctx.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  ctx.set('Access-Control-Allow-Headers', 'Content-Type')
  if (ctx.method === 'OPTIONS') {
    ctx.status = 204
    return
  }
  await next()
})

app.use(bodyParser())
app.use(router.routes())
app.use(router.allowedMethods())

router.get('/', (ctx) => {
  ctx.body = 'Hello from Koa backend!'
})

router.post('/api/route', async (ctx) => {
  const { prompt } = ctx.request.body as { prompt?: string }
  if (!prompt || typeof prompt !== 'string') {
    ctx.status = 400
    ctx.body = { error: 'Missing required field: prompt' }
    return
  }

  const analysis = await analyzeIntent(prompt)
  const route = await decideRoute(analysis.taskType)

  ctx.body = {
    ok: true,
    analysis,
    route: {
      taskType: route.taskType,
      candidates: route.candidates.map(m => ({ key: m.key, provider: m.provider, model: m.model })),
      selected: route.selected ? {
        key: route.selected.key,
        provider: route.selected.provider,
        model: route.selected.model,
        baseUrl: route.selected.baseUrl,
        defaults: route.selected.defaults ?? {},
      } : null
    }
  }
})

router.post('/api/chat', async (ctx) => {
  const { prompt } = ctx.request.body as { prompt?: string }
  if (!prompt || typeof prompt !== 'string') {
    ctx.status = 400
    ctx.body = { error: 'Missing required field: prompt' }
    return
  }

  try {
    // Analyze intent and decide route
    const analysis = await analyzeIntent(prompt)
    const route = await decideRoute(analysis.taskType)

    if (!route.selected) {
      ctx.status = 500
      ctx.body = { error: 'No suitable model found for this request' }
      return
    }

    const model = route.selected
    
    // Call the appropriate AI model
    if (model.provider === 'google' && model.capabilities.includes('chat_completion')) {
      // Call Google Gemini
      const body = {
        contents: [
          {
            role: 'user',
            parts: [{ text: analysis.translatedText }]
          }
        ],
        generationConfig: {
          temperature: model.defaults?.temperature || 0.2,
          topP: model.defaults?.topP || 0.9
        }
      }

      // Use API key in header (X-goog-api-key) and provide detailed error logging
      const response = await fetch(`${model.baseUrl}/models/${model.model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-goog-api-key': model.token },
        body: JSON.stringify(body)
      })

      if (!response.ok) {
        const text = await response.text().catch(() => '<no body>')
        console.error('Gemini API non-ok response', { status: response.status, body: text })
        throw new Error(`API call failed: ${response.status} ${text}`)
      }

      const data = await response.json()
      const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.'
      
      ctx.body = { text: content }
    } else {
      // For other providers or unsupported models, return a placeholder response
      ctx.body = { text: `I received your message: "${prompt}". This is a simulated response from ${model.provider} ${model.model}.` }
    }
  } catch (error) {
    console.error('Chat API Error:', error)
    ctx.status = 500
    ctx.body = { error: 'Failed to process chat request' }
  }
})

app.listen(3000, () => {
  console.log('🚀 Backend listening at http://localhost:3000')
})