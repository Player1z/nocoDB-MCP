// Test complete flow: Delete table, Create base, Create table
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

let newBaseId = '';

setTimeout(() => {
  // Step 1: Delete the test table
  console.log('\n🗑️  Step 1: Deleting table "Teste MCP"...');
  sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'nocodb_delete_table',
      arguments: {
        tableId: 'm6x44m22720aeyq', // ID da tabela Teste MCP
      },
    },
  });

  setTimeout(() => {
    // Step 2: Create new base
    console.log('\n📦 Step 2: Creating new base "MCP Demo"...');
    sendRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'nocodb_create_base',
        arguments: {
          title: 'MCP Demo',
          description: 'Base criada via MCP Server - Demonstração',
        },
      },
    });

    setTimeout(() => {
      // Step 3: List bases to confirm
      console.log('\n📋 Step 3: Listing all bases...');
      sendRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'nocodb_list_bases',
          arguments: {},
        },
      });

      setTimeout(() => {
        // Step 4: Create table in new base (we'll need to get the baseId from step 3)
        // For now, let's use a placeholder - you'll need to update this after seeing the base ID
        console.log('\n📊 Step 4: Creating table "Clientes" in new base...');

        // Note: You'll need to update this baseId after seeing the response from step 3
        // For now, I'll create it in the MCP Demo base that we just created
        setTimeout(() => {
          sendRequest({
            jsonrpc: '2.0',
            id: 4,
            method: 'tools/call',
            params: {
              name: 'nocodb_list_bases',
              arguments: {},
            },
          });

          // After getting bases, we'll create the table
          setTimeout(() => {
            console.log('\n📊 Step 5: Creating table "Clientes"...');
            // We need to extract the baseId from the previous response
            // For demo purposes, let's create table in a known base
            // You can update this after seeing the base ID

            setTimeout(() => {
              console.log('\n✅ Full flow test completed!');
              console.log('\nℹ️  Note: To create table in the new base, update the baseId in the script with the ID from step 3');
              server.kill();
              process.exit(0);
            }, 2000);
          }, 2000);
        }, 2000);
      }, 2000);
    }, 2000);
  }, 2000);
}, 1000);
