// Simple test client for MCP server
import { spawn } from 'child_process';
import { config } from 'dotenv';

config(); // Load .env file

const server = spawn('node', ['dist/index.js'], {
  env: process.env,
  stdio: ['pipe', 'pipe', 'inherit'],
});

let buffer = '';

server.stdout.on('data', (data) => {
  buffer += data.toString();

  // Try to parse complete JSON messages
  const lines = buffer.split('\n');
  buffer = lines.pop(); // Keep incomplete line in buffer

  lines.forEach(line => {
    if (line.trim()) {
      try {
        const response = JSON.parse(line);
        console.log('\n📥 Response:', JSON.stringify(response, null, 2));
      } catch (e) {
        console.log('📝 Output:', line);
      }
    }
  });
});

server.on('error', (error) => {
  console.error('❌ Server error:', error);
});

// Send requests
function sendRequest(request) {
  console.log('\n📤 Request:', JSON.stringify(request, null, 2));
  server.stdin.write(JSON.stringify(request) + '\n');
}

// Wait a bit for server to start
setTimeout(() => {
  // Test 1: List available tools
  sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
  });

  // Test 2: List records from table
  setTimeout(() => {
    sendRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'nocodb_list_records',
        arguments: {
          tableId: 'm4ksybo0841o77y',
          limit: 5,
        },
      },
    });

    // Test 3: Count records
    setTimeout(() => {
      sendRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'nocodb_count_records',
          arguments: {
            tableId: 'm4ksybo0841o77y',
          },
        },
      });

      // Close after tests
      setTimeout(() => {
        console.log('\n✅ Tests completed!');
        server.kill();
        process.exit(0);
      }, 2000);
    }, 1000);
  }, 1000);
}, 1000);
