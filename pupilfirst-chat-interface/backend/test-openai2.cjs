const { OpenAI } = require('openai');
require('dotenv').config();

async function test() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  
  try {
    const imgRes = await openai.images.generate({
      model: 'chatgpt-image-latest',
      prompt: 'A tiny red apple',
      size: '1024x1024',
      quality: 'standard',
      n: 1,
      response_format: 'b64_json'
    });
    console.log("Success! Length:", imgRes.data[0].b64_json.length);
  } catch (err) {
    console.log("Error:", err.message);
  }
}

test();
