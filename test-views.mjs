// Test views functionality
import { spawn } from 'child_process';
import { config } from 'dotenv';

config();

const server = spawn('node', ['dist/index.js'], {
  env: process.env,
  stdio: ['pipe', 'pipe', 'inherit'],
});

let buffer = '';

server.stdout.on('data', (data) => {
  buffer += data.toString();
  const lines = buffer.split('\n');
  buffer = lines.pop();
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line);
      console.log('\n[response]', JSON.stringify(parsed, null, 2));
    } catch {
      console.log('[output]', line);
    }
  }
});

server.on('error', (error) => {
  console.error('Server error:', error);
});

function sendRequest(payload) {
  console.log('\n[request]', JSON.stringify(payload, null, 2));
  server.stdin.write(JSON.stringify(payload) + '\n');
}

const tableId = process.env.TEST_TABLE_ID || 'm4ksybo0841o77y';

setTimeout(() => {
  sendRequest({
    jsonrpc: '2.0',
    id: 'list-tools',
    method: 'tools/list',
  });

  setTimeout(() => {
    sendRequest({
      jsonrpc: '2.0',
      id: 'list-views',
      method: 'tools/call',
      params: {
        name: 'nocodb_list_views',
        arguments: { tableId },
      },
    });

    setTimeout(() => {
      console.log('\nDone.');
      server.kill();
    }, 2000);
  }, 1000);
}, 1000);
