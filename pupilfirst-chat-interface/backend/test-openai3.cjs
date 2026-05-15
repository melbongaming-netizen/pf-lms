const { OpenAI } = require('openai');
require('dotenv').config();

async function test() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  
  try {
    const imgRes = await openai.images.generate({
      model: 'chatgpt-image-latest',
      prompt: 'A tiny red apple',
      n: 1
    });
    console.log("Success! Data:", Object.keys(imgRes.data[0]));
    console.log("url length:", imgRes.data[0].url ? imgRes.data[0].url.length : "no url");
    console.log("b64 length:", imgRes.data[0].b64_json ? imgRes.data[0].b64_json.length : "no b64");
  } catch (err) {
    console.log("Error:", err.message);
  }
}

test();
