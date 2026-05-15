const { OpenAI } = require('openai');
require('dotenv').config();

async function test() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  
  try {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: 'Say hi' }]
    });
    console.log("Success! Response:", res.choices[0].message.content);
  } catch (err) {
    console.log("Error:", err.message);
  }
}

test();
