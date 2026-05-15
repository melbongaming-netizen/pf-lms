process.on('exit', (code) => console.log('Exiting with code', code));
import('./build/sse_server.js').catch(console.error);
