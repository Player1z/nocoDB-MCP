#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import axios, { AxiosInstance } from 'axios';

// NocoDB Configuration
const NOCODB_URL = process.env.NOCODB_URL || 'https://app.nocodb.com';
const NOCODB_TOKEN = process.env.NOCODB_TOKEN || '';
const NOCODB_BASE_ID = process.env.NOCODB_BASE_ID || ''; // Optional: for listing tables

// Create axios instance
const nocoClient: AxiosInstance = axios.create({
  baseURL: NOCODB_URL,
  headers: {
    'xc-token': NOCODB_TOKEN,
  },
});

const VIEW_TYPE_CONFIG: Record<
  string,
  {
    path: string;
    typeNumber: number;
  }
> = {
  grid: { path: 'grids', typeNumber: 3 },
  gallery: { path: 'galleries', typeNumber: 2 },
  kanban: { path: 'kanbans', typeNumber: 4 },
  form: { path: 'forms', typeNumber: 1 },
  map: { path: 'maps', typeNumber: 5 },
  calendar: { path: 'calendars', typeNumber: 6 },
};

function parseJsonIfString<T = any>(value: T): T {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (_error) {
      return value;
    }
  }
  return value;
}

// Available tools
const TOOLS: Tool[] = [
  // ========== META APIs - Bases ==========
  {
    name: 'nocodb_list_bases',
    description: 'List all bases (projects) in NocoDB',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'nocodb_create_base',
    description: 'Create a new base (project) in NocoDB',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Base title/name',
        },
        description: {
          type: 'string',
          description: 'Base description (optional)',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'nocodb_delete_base',
    description: 'Delete a base (project) from NocoDB',
    inputSchema: {
      type: 'object',
      properties: {
        baseId: {
          type: 'string',
          description: 'Base ID to delete',
        },
      },
      required: ['baseId'],
    },
  },
  // ========== META APIs - Tables ==========
  {
    name: 'nocodb_list_tables',
    description: 'List all tables in a NocoDB base',
    inputSchema: {
      type: 'object',
      properties: {
        baseId: {
          type: 'string',
          description: 'Base ID (optional if NOCODB_BASE_ID env is set)',
        },
      },
      required: [],
    },
  },
  {
    name: 'nocodb_create_table',
    description: 'Create a new table in a NocoDB base',
    inputSchema: {
      type: 'object',
      properties: {
        baseId: {
          type: 'string',
          description: 'Base ID (optional if NOCODB_BASE_ID env is set)',
        },
        title: {
          type: 'string',
          description: 'Table title/name',
        },
        table_name: {
          type: 'string',
          description: 'Table name in database (optional, auto-generated from title)',
        },
        columns: {
          type: 'array',
          description: 'Array of column definitions (optional)',
          items: {
            type: 'object',
          },
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'nocodb_delete_table',
    description: 'Delete a table from NocoDB',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID to delete',
        },
      },
      required: ['tableId'],
    },
  },
  // ========== META APIs - Columns ==========
  {
    name: 'nocodb_list_columns',
    description: 'List all columns (fields) in a table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
      },
      required: ['tableId'],
    },
  },
  {
    name: 'nocodb_create_column',
    description: 'Create a new column (field) in a table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        column_name: {
          type: 'string',
          description: 'Column name in database',
        },
        title: {
          type: 'string',
          description: 'Column display title (optional, defaults to column_name)',
        },
        uidt: {
          type: 'string',
          description: 'UI Data Type: SingleLineText, LongText, Number, Decimal, Currency, Percent, Duration, Rating, Email, URL, PhoneNumber, Date, DateTime, Time, Year, Checkbox, MultiSelect, SingleSelect, Attachment, JSON, etc.',
        },
        dt: {
          type: 'string',
          description: 'Database data type (optional, auto-detected from uidt)',
        },
      },
      required: ['tableId', 'column_name', 'uidt'],
    },
  },
  {
    name: 'nocodb_update_column',
    description: 'Update a column (field) in a table',
    inputSchema: {
      type: 'object',
      properties: {
        columnId: {
          type: 'string',
          description: 'Column ID to update',
        },
        column_name: {
          type: 'string',
          description: 'New column name (optional)',
        },
        title: {
          type: 'string',
          description: 'New column title (optional)',
        },
      },
      required: ['columnId'],
    },
  },
  {
    name: 'nocodb_delete_column',
    description: 'Delete a column (field) from a table',
    inputSchema: {
      type: 'object',
      properties: {
        columnId: {
          type: 'string',
          description: 'Column ID to delete',
        },
      },
      required: ['columnId'],
    },
  },
  // ========== META APIs - Views ==========
  {
    name: 'nocodb_list_views',
    description: 'List all views configured for a table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID whose views should be listed',
        },
      },
      required: ['tableId'],
    },
  },
  {
    name: 'nocodb_create_view',
    description:
      'Create a new view (grid, gallery, kanban, form, map or calendar) for a table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID where the view will be created',
        },
        title: {
          type: 'string',
          description: 'View title',
        },
        viewType: {
          type: 'string',
          description: 'View type identifier',
          enum: ['grid', 'gallery', 'kanban', 'form', 'map', 'calendar'],
        },
        copyFromViewId: {
          type: 'string',
          description:
            'Optional existing view ID to duplicate configuration from',
        },
        groupColumnId: {
          type: 'string',
          description: 'Grouping column ID (required for kanban views)',
        },
        geoDataColumnId: {
          type: 'string',
          description: 'Geo data column ID (required for map views)',
        },
        calendarRange: {
          type: 'object',
          description: 'Calendar range configuration object',
        },
      },
      required: ['tableId', 'title', 'viewType'],
    },
  },
  {
    name: 'nocodb_update_view',
    description:
      'Update view metadata such as title, description or meta configuration',
    inputSchema: {
      type: 'object',
      properties: {
        viewId: {
          type: 'string',
          description: 'View ID to update',
        },
        title: {
          type: 'string',
          description: 'New view title',
        },
        description: {
          type: 'string',
          description: 'View description',
        },
        lockType: {
          type: 'string',
          enum: ['collaborative', 'locked', 'personal'],
          description: 'Lock type for the view',
        },
        password: {
          type: 'string',
          description: 'Shared view password',
        },
        uuid: {
          type: 'string',
          description: 'Shared view UUID override',
        },
        meta: {
          type: 'object',
          description: 'Arbitrary meta configuration for the view',
        },
      },
      required: ['viewId'],
    },
  },
  {
    name: 'nocodb_delete_view',
    description: 'Delete a view from a table',
    inputSchema: {
      type: 'object',
      properties: {
        viewId: {
          type: 'string',
          description: 'View ID to delete',
        },
      },
      required: ['viewId'],
    },
  },
  // ========== DATA APIs - Records ==========
  {
    name: 'nocodb_list_records',
    description: 'List records from a NocoDB table with optional filtering, sorting, and pagination',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        fields: {
          type: 'string',
          description: 'Comma-separated list of fields to include (optional)',
        },
        where: {
          type: 'string',
          description: 'Filter condition (optional). Example: (field1,eq,value1)~and(field2,eq,value2)',
        },
        sort: {
          type: 'string',
          description: 'Sort fields (optional). Example: field1,-field2 (- for descending)',
        },
        limit: {
          type: 'number',
          description: 'Number of records to return (optional)',
        },
        offset: {
          type: 'number',
          description: 'Number of records to skip (optional)',
        },
      },
      required: ['tableId'],
    },
  },
  {
    name: 'nocodb_get_record',
    description: 'Get a specific record by ID from a NocoDB table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        recordId: {
          type: 'string',
          description: 'Record ID',
        },
        fields: {
          type: 'string',
          description: 'Comma-separated list of fields to include (optional)',
        },
      },
      required: ['tableId', 'recordId'],
    },
  },
  {
    name: 'nocodb_create_records',
    description: 'Create one or more records in a NocoDB table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        data: {
          type: 'array',
          description: 'Array of record objects to create',
          items: {
            type: 'object',
          },
        },
      },
      required: ['tableId', 'data'],
    },
  },
  {
    name: 'nocodb_update_records',
    description: 'Update one or more records in a NocoDB table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        data: {
          type: 'array',
          description: 'Array of record objects with Id field to update',
          items: {
            type: 'object',
          },
        },
      },
      required: ['tableId', 'data'],
    },
  },
  {
    name: 'nocodb_delete_records',
    description: 'Delete one or more records from a NocoDB table',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        recordIds: {
          type: 'array',
          description: 'Array of record IDs to delete',
          items: {
            type: 'string',
          },
        },
      },
      required: ['tableId', 'recordIds'],
    },
  },
  {
    name: 'nocodb_count_records',
    description: 'Count records in a NocoDB table with optional filtering',
    inputSchema: {
      type: 'object',
      properties: {
        tableId: {
          type: 'string',
          description: 'Table ID',
        },
        where: {
          type: 'string',
          description: 'Filter condition (optional). Example: (field1,eq,value1)~and(field2,eq,value2)',
        },
      },
      required: ['tableId'],
    },
  },
];

// Tool handlers
// ========== META APIs - Bases ==========
async function handleListBases(args: any) {
  const response = await nocoClient.get('/api/v2/meta/bases');
  return response.data;
}

async function handleCreateBase(args: any) {
  const { title, description } = args;
  const data: any = { title };
  if (description) data.description = description;

  const response = await nocoClient.post('/api/v2/meta/bases', data);
  return response.data;
}

async function handleDeleteBase(args: any) {
  const { baseId } = args;
  const response = await nocoClient.delete(`/api/v2/meta/bases/${baseId}`);
  return response.data;
}

// ========== META APIs - Tables ==========
async function handleListTables(args: any) {
  const baseId = args.baseId || NOCODB_BASE_ID;

  if (!baseId) {
    throw new Error('Base ID is required. Provide it as parameter or set NOCODB_BASE_ID environment variable.');
  }

  const response = await nocoClient.get(`/api/v2/meta/bases/${baseId}/tables`);
  return response.data;
}

async function handleCreateTable(args: any) {
  const baseId = args.baseId || NOCODB_BASE_ID;

  if (!baseId) {
    throw new Error('Base ID is required. Provide it as parameter or set NOCODB_BASE_ID environment variable.');
  }

  const { title, table_name, columns } = args;
  const data: any = { title };
  if (table_name) data.table_name = table_name;
  if (columns) data.columns = columns;

  const response = await nocoClient.post(`/api/v2/meta/bases/${baseId}/tables`, data);
  return response.data;
}

async function handleDeleteTable(args: any) {
  const { tableId } = args;
  const response = await nocoClient.delete(`/api/v2/meta/tables/${tableId}`);
  return response.data;
}

// ========== META APIs - Columns ==========
async function handleListColumns(args: any) {
  const { tableId } = args;
  const response = await nocoClient.get(`/api/v2/meta/tables/${tableId}/columns`);
  return response.data;
}

async function handleCreateColumn(args: any) {
  const { tableId, column_name, title, uidt, dt } = args;
  const data: any = { column_name, uidt };
  if (title) data.title = title;
  if (dt) data.dt = dt;

  const response = await nocoClient.post(`/api/v2/meta/tables/${tableId}/columns`, data);
  return response.data;
}

async function handleUpdateColumn(args: any) {
  const { columnId, column_name, title } = args;
  const data: any = {};
  if (column_name) data.column_name = column_name;
  if (title) data.title = title;

  const response = await nocoClient.patch(`/api/v2/meta/columns/${columnId}`, data);
  return response.data;
}

async function handleDeleteColumn(args: any) {
  const { columnId } = args;
  const response = await nocoClient.delete(`/api/v2/meta/columns/${columnId}`);
  return response.data;
}

// ========== META APIs - Views ==========
async function handleListViews(args: any) {
  const { tableId } = args;
  const response = await nocoClient.get(
    `/api/v2/meta/tables/${tableId}/views`,
  );
  return response.data;
}

async function handleCreateView(args: any) {
  const {
    tableId,
    title,
    viewType,
    copyFromViewId,
    groupColumnId,
    geoDataColumnId,
    calendarRange,
  } = args;

  const normalizedType =
    typeof viewType === 'string' ? viewType.toLowerCase() : '';
  const config = VIEW_TYPE_CONFIG[normalizedType];

  if (!config) {
    throw new Error(`Unsupported view type: ${viewType}`);
  }

  if (normalizedType === 'kanban' && !groupColumnId) {
    throw new Error(
      'Kanban views require groupColumnId (single select column ID) to group cards.',
    );
  }

  const data: any = {
    title,
    type: config.typeNumber,
  };

  if (copyFromViewId) data.copy_from_id = copyFromViewId;
  if (groupColumnId) data.fk_grp_col_id = groupColumnId;
  if (geoDataColumnId) data.fk_geo_data_col_id = geoDataColumnId;

  if (calendarRange !== undefined) {
    data.calendar_range = parseJsonIfString(calendarRange);
  }

  const response = await nocoClient.post(
    `/api/v2/meta/tables/${tableId}/${config.path}`,
    data,
  );
  return response.data;
}

async function handleUpdateView(args: any) {
  const { viewId, title, description, lockType, password, uuid, meta } = args;

  const data: any = {};

  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (lockType !== undefined) data.lock_type = lockType;
  if (password !== undefined) data.password = password;
  if (uuid !== undefined) data.uuid = uuid;
  if (meta !== undefined) data.meta = parseJsonIfString(meta);

  if (Object.keys(data).length === 0) {
    throw new Error('No view fields provided for update.');
  }

  const response = await nocoClient.patch(
    `/api/v2/meta/views/${viewId}`,
    data,
  );
  return response.data;
}

async function handleDeleteView(args: any) {
  const { viewId } = args;
  const response = await nocoClient.delete(`/api/v2/meta/views/${viewId}`);
  return response.data;
}

// ========== DATA APIs - Records ==========
async function handleListRecords(args: any) {
  const { tableId, fields, where, sort, limit, offset } = args;

  const params: any = {};
  if (fields) params.fields = fields;
  if (where) params.where = where;
  if (sort) params.sort = sort;
  if (limit) params.limit = limit;
  if (offset) params.offset = offset;

  const response = await nocoClient.get(`/api/v2/tables/${tableId}/records`, { params });
  return response.data;
}

async function handleGetRecord(args: any) {
  const { tableId, recordId, fields } = args;

  const params: any = {};
  if (fields) params.fields = fields;

  const response = await nocoClient.get(`/api/v2/tables/${tableId}/records/${recordId}`, { params });
  return response.data;
}

async function handleCreateRecords(args: any) {
  const { tableId, data } = args;

  const response = await nocoClient.post(`/api/v2/tables/${tableId}/records`, data);
  return response.data;
}

async function handleUpdateRecords(args: any) {
  const { tableId, data } = args;

  const response = await nocoClient.patch(`/api/v2/tables/${tableId}/records`, data);
  return response.data;
}

async function handleDeleteRecords(args: any) {
  const { tableId, recordIds } = args;

  const data = recordIds.map((id: string) => ({ Id: id }));
  const response = await nocoClient.delete(`/api/v2/tables/${tableId}/records`, { data });
  return response.data;
}

async function handleCountRecords(args: any) {
  const { tableId, where } = args;

  const params: any = {};
  if (where) params.where = where;

  const response = await nocoClient.get(`/api/v2/tables/${tableId}/records/count`, { params });
  return response.data;
}

// Create and configure MCP server
const server = new Server(
  {
    name: 'nocodb-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list_tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Handle call_tool request
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: any;

    switch (name) {
      // META APIs - Bases
      case 'nocodb_list_bases':
        result = await handleListBases(args);
        break;
      case 'nocodb_create_base':
        result = await handleCreateBase(args);
        break;
      case 'nocodb_delete_base':
        result = await handleDeleteBase(args);
        break;
      // META APIs - Tables
      case 'nocodb_list_tables':
        result = await handleListTables(args);
        break;
      case 'nocodb_create_table':
        result = await handleCreateTable(args);
        break;
      case 'nocodb_delete_table':
        result = await handleDeleteTable(args);
        break;
      // META APIs - Columns
      case 'nocodb_list_columns':
        result = await handleListColumns(args);
        break;
      case 'nocodb_create_column':
        result = await handleCreateColumn(args);
        break;
      case 'nocodb_update_column':
        result = await handleUpdateColumn(args);
        break;
      case 'nocodb_delete_column':
        result = await handleDeleteColumn(args);
        break;
      // META APIs - Views
      case 'nocodb_list_views':
        result = await handleListViews(args);
        break;
      case 'nocodb_create_view':
        result = await handleCreateView(args);
        break;
      case 'nocodb_update_view':
        result = await handleUpdateView(args);
        break;
      case 'nocodb_delete_view':
        result = await handleDeleteView(args);
        break;
      // DATA APIs - Records
      case 'nocodb_list_records':
        result = await handleListRecords(args);
        break;
      case 'nocodb_get_record':
        result = await handleGetRecord(args);
        break;
      case 'nocodb_create_records':
        result = await handleCreateRecords(args);
        break;
      case 'nocodb_update_records':
        result = await handleUpdateRecords(args);
        break;
      case 'nocodb_delete_records':
        result = await handleDeleteRecords(args);
        break;
      case 'nocodb_count_records':
        result = await handleCountRecords(args);
        break;
      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}\n${error.response?.data ? JSON.stringify(error.response.data, null, 2) : ''}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('NocoDB MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
