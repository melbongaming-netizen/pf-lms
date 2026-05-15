const { spawn } = require('child_process');

const server = spawn('node', ['build/index.js']);
server.stdout.on('data', (data) => {
  try {
    const response = JSON.parse(data.toString());
    console.log(JSON.stringify(response, null, 2));
  } catch (e) {
    console.log(data.toString());
  }
  server.kill();
  process.exit(0);
});
const mcpRequest = {
  jsonrpc: "2.0",
  id: 1,
  method: "tools/list",
  params: {}
};
setTimeout(() => {
  server.stdin.write(JSON.stringify(mcpRequest) + '\n');
}, 1000);
