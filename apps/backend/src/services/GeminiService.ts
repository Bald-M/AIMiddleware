import axios from 'axios';
import { ModelConfig } from '../types/models';

export class GeminiService {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(modelConfig: ModelConfig) {
    this.baseUrl = modelConfig.baseUrl;
    this.apiKey = modelConfig.token;
  }

  async generateContent(prompt: string) {
    try {
      const response = await axios({
        method: 'POST',
        url: `${this.baseUrl}/models/gemini-1.5-pro:generateContent`,
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': this.apiKey
        },
        data: {
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.2,
            topP: 0.9
          }
        }
      });

      return response.data;
    } catch (error) {
      console.error('Gemini API Error:', error);
      throw error;
    }
  }
}