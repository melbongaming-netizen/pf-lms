const { OpenAI } = require('openai');
require('dotenv').config();

async function test() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const models = await openai.models.list();
  console.log(models.data.map(m => m.id).filter(id => id.includes('dall') || id.includes('gpt')));
}

test();
