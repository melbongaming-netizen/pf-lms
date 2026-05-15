const express = require('express');
const app = express();
const server = app.listen(3002, () => {
  console.log('Listening callback called!');
});
server.on('error', (e) => console.log('Server Error:', e.message));
server.on('close', () => console.log('Server Closed!'));
