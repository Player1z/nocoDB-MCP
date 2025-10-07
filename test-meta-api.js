// Test Meta APIs - Create table, columns, records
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

  const lines = buffer.split('\n');
  buffer = lines.pop();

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

function sendRequest(request) {
  console.log('\n📤 Request:', JSON.stringify(request, null, 2));
  server.stdin.write(JSON.stringify(request) + '\n');
}

setTimeout(() => {
  // Test 1: List all bases
  sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'nocodb_list_bases',
      arguments: {},
    },
  });

  // Test 2: Create a new table in "Exemplo CRM" base
  setTimeout(() => {
    sendRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'nocodb_create_table',
        arguments: {
          baseId: 'p80vnxla5tg9e4p', // Exemplo CRM base ID
          title: 'Teste MCP',
          columns: [
            {
              column_name: 'id',
              title: 'ID',
              uidt: 'ID',
            },
            {
              column_name: 'nome',
              title: 'Nome',
              uidt: 'SingleLineText',
            },
            {
              column_name: 'email',
              title: 'Email',
              uidt: 'Email',
            },
            {
              column_name: 'telefone',
              title: 'Telefone',
              uidt: 'PhoneNumber',
            },
            {
              column_name: 'criado_em',
              title: 'Criado em',
              uidt: 'DateTime',
            },
          ],
        },
      },
    });

    // Test 3: List tables in the base
    setTimeout(() => {
      sendRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'nocodb_list_tables',
          arguments: {
            baseId: 'p80vnxla5tg9e4p',
          },
        },
      });

      setTimeout(() => {
        console.log('\n✅ Meta API tests completed!');
        server.kill();
        process.exit(0);
      }, 2000);
    }, 1500);
  }, 1500);
}, 1000);
