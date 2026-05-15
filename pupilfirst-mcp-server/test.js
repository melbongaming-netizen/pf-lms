const express = require('express');
const app = express();
const server = app.listen(3002, () => console.log('Listening'));
setTimeout(() => console.log('Timeout'), 1000);
