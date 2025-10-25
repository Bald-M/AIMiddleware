<template>
  <div class="flex flex-col min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="sticky top-0 bg-white shadow-md py-3 px-6 flex items-center justify-between border-b border-gray-200 z-10">
      <div class="flex items-center w-full max-w-screen-2xl mx-auto">
        <h1 class="text-2xl font-bold text-gray-800">AI Middleware Chat</h1>
        <div class="ml-auto">
          <button class="text-gray-600 hover:text-gray-800 text-sm">Settings</button>
        </div>
      </div>
    </header>

    <!-- Chat Container -->
    <main class="flex-1 overflow-y-auto w-full">
      <div class="w-full max-w-screen-2xl mx-auto px-4 md:px-6 lg:px-8 py-6">
        <div class="grid grid-cols-12 gap-6">
          <!-- Sidebar - only visible on larger screens -->
          <div class="hidden lg:block lg:col-span-3 xl:col-span-2">
            <div class="bg-white rounded-lg shadow p-4 sticky top-20">
              <h3 class="font-medium text-gray-700 mb-3">Recent Chats</h3>
              <div class="space-y-2">
                <div class="bg-blue-50 p-2 rounded text-sm text-gray-800 cursor-pointer">Current Chat</div>
                <div class="hover:bg-gray-100 p-2 rounded text-sm text-gray-600 cursor-pointer">Previous Chat</div>
                <div class="hover:bg-gray-100 p-2 rounded text-sm text-gray-600 cursor-pointer">Older Chat</div>
              </div>
            </div>
          </div>
          
          <!-- Main Chat Area -->
          <div class="col-span-12 lg:col-span-9 xl:col-span-10">
            <div class="bg-white rounded-lg shadow-sm p-4">
              <div v-for="(msg, index) in messages" :key="index" class="mb-6 flex" :class="msg.role === 'user' ? 'justify-end' : 'justify-start'">
                <div class="flex items-start space-x-3" :class="msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''">
                  <div v-if="msg.role === 'assistant'" class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-semibold shrink-0">AI</div>
                  <div v-if="msg.role === 'user'" class="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-700 font-semibold shrink-0">U</div>
                  <div :class="msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white text-gray-800 border border-gray-200'" 
                      class="p-4 rounded-2xl shadow-sm leading-relaxed whitespace-pre-line max-w-[80%]">
                    {{ msg.content }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Input Bar -->
    <footer class="sticky bottom-0 bg-white border-t border-gray-200 py-4 px-4 md:px-6 z-10">
      <div class="w-full max-w-screen-2xl mx-auto flex items-center space-x-3">
        <div class="hidden lg:block lg:w-1/4 xl:w-1/6"></div>
        <div class="flex-1 lg:w-3/4 xl:w-5/6 flex items-center space-x-3">
          <textarea
            v-model="userInput"
            placeholder="Ask anything..."
            class="flex-1 border border-gray-300 rounded-lg px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
            rows="2"
          ></textarea>
          <button
            class="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition disabled:bg-gray-400"
            :disabled="!userInput.trim()"
            @click="sendMessage"
          >
            Send
          </button>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import axios from 'axios'

const userInput = ref('')
const messages = ref([
  { role: 'assistant', content: 'Hello! I am Gemini, ask me anything!' }
])

const GEMINI_API_KEY = 'AIzaSyBirWd8Dzqdak9wklEgxOHiAY8HD2t2OPw'

async function sendMessage() {
  if (!userInput.value.trim()) return

  const userMessage = userInput.value
  messages.value.push({ role: 'user', content: userMessage })
  userInput.value = ''

  try {
    // ✅ 调用 Google Gemini API
    const response = await axios.post(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        contents: [
          {
            parts: [{ text: userMessage }]
          }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': GEMINI_API_KEY
        }
      }
    )

    // 解析响应内容
    const reply =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'No response from Gemini.'

    messages.value.push({ role: 'assistant', content: reply })
  } catch (error) {
    console.error('Error:', error)
    messages.value.push({
      role: 'assistant',
      content: error.response?.data?.error?.message || 'Error connecting to Gemini API.'
    })
  }
}
</script>

<style scoped>
body {
  font-family: 'Inter', sans-serif;
}
</style>