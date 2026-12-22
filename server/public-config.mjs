// No filesystem or dotenv support in the public function.
export const config = {
 get geminiApiKey(){return process.env.GEMINI_API_KEY?.trim() || ''},
 get geminiModel(){return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash'},
 isGeminiConfigured(){return this.geminiApiKey.length>15 && !this.geminiApiKey.startsWith('your_')}
}
