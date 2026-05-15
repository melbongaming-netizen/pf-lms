import fs from 'fs';
import { generateCourse } from './build/course_generator.js';

async function run() {
  const payload = JSON.parse(fs.readFileSync('payload.json'));
  const result = await generateCourse(payload);
  console.log(JSON.stringify(result, null, 2));
}

run().catch(console.error);
