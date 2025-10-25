import { GeminiService } from '../services/GeminiService';
import modelsConfig from '../config/models.json';

const geminiModel = modelsConfig.models.find(m => m.key === 'google-gemini-pro');
const geminiService = new GeminiService(geminiModel);

async function handleChat(req, res) {
  try {
    const response = await geminiService.generateContent(req.body.prompt);
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}