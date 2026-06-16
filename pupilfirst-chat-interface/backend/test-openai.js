import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function test() {
  try {
    console.log("Testing OpenAI image generation...");
    await openai.images.generate({
      model: "gpt-image-2", // using gpt-image-2 for testing
      prompt: "A test image",
      n: 1
    });
    console.log("Success!");
  } catch (error) {
    console.error("Failed:", error.message);
  }
}
test();
