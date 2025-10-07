# NocoDB MCP Server

Servidor MCP (Model Context Protocol) para integração com NocoDB API.

## Ferramentas Disponíveis

### 1. `nocodb_list_records`
Lista registros de uma tabela com filtros, ordenação e paginação.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `fields` (opcional): Campos a incluir (ex: "campo1,campo2")
- `where` (opcional): Condição de filtro (ex: "(nome,eq,João)~and(idade,gt,18)")
- `sort` (opcional): Ordenação (ex: "nome,-idade")
- `limit` (opcional): Limite de registros
- `offset` (opcional): Pular N registros

### 2. `nocodb_get_record`
Busca um registro específico por ID.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `recordId` (obrigatório): ID do registro
- `fields` (opcional): Campos a incluir

### 3. `nocodb_create_records`
Cria um ou mais registros.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `data` (obrigatório): Array de objetos com dados dos registros

### 4. `nocodb_update_records`
Atualiza um ou mais registros.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `data` (obrigatório): Array de objetos com Id e campos a atualizar

### 5. `nocodb_delete_records`
Deleta um ou mais registros.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `recordIds` (obrigatório): Array de IDs dos registros

### 6. `nocodb_count_records`
Conta registros com filtros opcionais.

**Parâmetros:**
- `tableId` (obrigatório): ID da tabela
- `where` (opcional): Condição de filtro

## Configuração

### Variáveis de Ambiente

```bash
NOCODB_URL=https://seu-nocodb.com    # URL da sua instância NocoDB
NOCODB_TOKEN=seu-token-aqui          # Token de API do NocoDB
```

## Como Usar

### 1. Instalação Local

```bash
cd mcp-nocodb
npm install
npm run build
```

### 2. Rodar Localmente

```bash
export NOCODB_URL=https://seu-nocodb.com
export NOCODB_TOKEN=seu-token
npm start
```

### 3. Build Docker Image

```bash
docker build -t mcp-nocodb .
```

### 4. Rodar com Docker

```bash
docker run -i \
  -e NOCODB_URL=https://seu-nocodb.com \
  -e NOCODB_TOKEN=seu-token \
  mcp-nocodb
```

### 5. Adicionar ao Docker MCP Gateway

Edite `~/.docker/mcp/registry.yaml`:

```yaml
registry:
  nocodb:
    ref: ""
```

Edite `~/.docker/mcp/catalogs/custom-catalog.yaml`:

```yaml
version: 2
name: custom
registry:
  nocodb:
    description: NocoDB API integration
    title: NocoDB
    type: server
    image: mcp-nocodb:latest
    tools:
      - name: nocodb_list_records
      - name: nocodb_get_record
      - name: nocodb_create_records
      - name: nocodb_update_records
      - name: nocodb_delete_records
      - name: nocodb_count_records
    env:
      - name: NOCODB_URL
        value: '{{nocodb.url}}'
      - name: NOCODB_TOKEN
        value: '{{nocodb.token}}'
    config:
      - name: nocodb
        type: object
        properties:
          url:
            type: string
          token:
            type: string
        required:
          - url
          - token
```

### 6. Configurar no Claude Code

Edite `~/.docker/mcp/config.yaml`:

```yaml
nocodb:
  url: https://seu-nocodb.com
  token: seu-token-aqui
```

### 7. Rodar Docker MCP Gateway

```bash
docker mcp gateway run --catalog custom-catalog.yaml
```

## Exemplos de Uso via Chat

**Listar clientes:**
```
Me mostra os últimos 10 clientes da tabela tbl_xxx
```

**Criar cliente:**
```
Cria um novo cliente com nome "João Silva" e email "joao@email.com" na tabela tbl_xxx
```

**Buscar cliente:**
```
Me mostra o cliente com ID 5 da tabela tbl_xxx
```

**Contar registros:**
```
Quantos clientes tem na tabela tbl_xxx?
```

## Licença

MIT
