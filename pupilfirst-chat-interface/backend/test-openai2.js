import OpenAI from 'openai';
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
async function test() {
  try {
    await openai.chat.completions.create({ model: "gpt-4o", messages: [{role: "user", content: "hi"}] });
    console.log("Success!");
  } catch (error) {
    console.error("Failed:", error.message);
  }
}
test();
