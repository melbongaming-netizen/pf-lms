const { spawn } = require('child_process');
const server = spawn('node', ['build/index.js'], { cwd: '/home/ayush/Projects/pupil-first/pupilfirst-master/pupilfirst-mcp-server' });
server.stdout.on('data', data => console.log('STDOUT:', data.toString()));
server.stderr.on('data', data => console.log('STDERR:', data.toString()));
server.stdin.write(JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: "execute_rails_script",
    arguments: {
      ruby_script: "{success: true, message: 'hello'}"
    }
  }
}) + '\n');
setTimeout(() => server.kill(), 5000);
