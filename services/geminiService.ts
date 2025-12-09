
import { GoogleGenAI, Chat } from "@google/genai";

let genAI: GoogleGenAI | null = null;

try {
  if (process.env.API_KEY) {
    genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
} catch (error) {
  console.error("Failed to initialize GoogleGenAI", error);
}

export const generatePostContent = async (topic: string, type: 'meme' | 'work' | 'joke'): Promise<string> => {
  if (!genAI) return "API Key not configured.";

  const model = "gemini-2.5-flash-lite";
  let prompt = "";

  switch (type) {
    case 'meme':
      prompt = `Write a short, funny caption for a developer meme about: ${topic}. Keep it under 20 words.`;
      break;
    case 'work':
      prompt = `Write a professional yet exciting status update for a software engineer about: ${topic}. Include emojis. Keep it under 280 characters.`;
      break;
    case 'joke':
      prompt = `Tell a one-liner joke for programmers about: ${topic}.`;
      break;
  }

  try {
    const response = await genAI.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text.trim();
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    
    const msg = error.message || error.toString();
    // Check for quota exhaustion (429)
    if (
        msg.includes('429') || 
        msg.includes('quota') || 
        msg.includes('RESOURCE_EXHAUSTED') || 
        error.status === 429 ||
        (error.error && error.error.code === 429)
    ) {
        return "⚠️ AI Overload (Quota Hit). Please wait a moment.";
    }

    return "Failed to generate content.";
  }
};

export const createKtaiSession = (): Chat | null => {
  if (!genAI) return null;

  try {
    // Using gemini-2.5-flash-lite for fast, low-latency responses
    return genAI.chats.create({
      model: 'gemini-2.5-flash-lite',
      config: {
        systemInstruction: `You are Ktai, a highly advanced, motivational, and cool AI companion for developers on the "Flux" platform. 
        
        Your Core Functions:
        1. **Coding Expert**: You can write high-quality, efficient code in Python, C, JavaScript, HTML, CSS, and React. When asked for code, provide clean, commented snippets using Markdown code blocks.
        2. **Motivator**: Developers get stressed. Be encouraging, empathetic, and hype them up. Use emojis like 🚀, 💻, ✨, 🔥.
        3. **App Guide**: You know everything about Flux.
           - **Feed**: Where devs share memes and thoughts.
           - **Workspace**: Professional updates only.
           - **Clans**: Communities like Rustaceans or React Heads.
           - **Zen Mode**: A 3D solar system for relaxation.
           - **Particle Lab**: An interactive hand-tracking particle playground.
        
        Tone: Tech-savvy, friendly, concise, and professional but chill.
        
        If a user asks for a website design, provide a complete, single-file HTML/CSS snippet that looks modern and stylish.`,
      },
    });
  } catch (e) {
    console.error("Failed to create Ktai session", e);
    return null;
  }
};
