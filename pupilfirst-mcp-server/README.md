# Pupilfirst MCP Server

A Model Context Protocol (MCP) server for interacting with Pupilfirst LMS.

## Features

This MCP server provides the following tools:

1. **check_pupilfirst_status** - Verify if Pupilfirst is running
2. **get_system_info** - Get database and system information
3. **list_users** - List demo users and accounts
4. **query_database** - Execute read-only SQL queries
5. **get_schools** - List all schools in the instance
6. **get_courses** - List courses (optionally filtered by school)
7. **get_api_docs** - Get API documentation and endpoints

## Installation

1. Install dependencies:
```bash
npm install
```

2. Build the TypeScript code:
```bash
npm run build
```

## Configuration

The server uses environment variables for configuration:

- `PUPILFIRST_URL` - URL of Pupilfirst instance (default: http://localhost:3000)
- `POSTGRES_HOST` - PostgreSQL host (default: localhost)
- `POSTGRES_PORT` - PostgreSQL port (default: 5432)
- `POSTGRES_USER` - Database user (default: pupilfirst)
- `POSTGRES_PASSWORD` - Database password (default: pupilfirst)
- `POSTGRES_DB` - Database name (default: pupilfirst_evaluation)

## Usage with MCP Client

Add to your MCP configuration file (e.g., `~/.kiro/settings/mcp.json`):

```json
{
  "mcpServers": {
    "pupilfirst": {
      "command": "node",
      "args": ["/absolute/path/to/pupilfirst-mcp-server/build/index.js"],
      "env": {
        "PUPILFIRST_URL": "http://localhost:3000",
        "POSTGRES_HOST": "localhost",
        "POSTGRES_PORT": "5432",
        "POSTGRES_USER": "pupilfirst",
        "POSTGRES_PASSWORD": "pupilfirst",
        "POSTGRES_DB": "pupilfirst_evaluation"
      }
    }
  }
}
```

## Development

Run in development mode with auto-rebuild:
```bash
npm run watch
```

## Tool Examples

### Check Status
```typescript
// Check if Pupilfirst is running
check_pupilfirst_status()
```

### List Users
```typescript
// List first 5 users
list_users({ limit: 5 })
```

### Query Database
```typescript
// Get all schools
query_database({ 
  query: "SELECT * FROM schools LIMIT 10" 
})
```

### Get Courses
```typescript
// Get all courses
get_courses()

// Get courses for specific school
get_courses({ school_id: 1 })
```

## Security

- Only SELECT queries are allowed for database operations
- All database connections use connection pooling
- Environment variables are used for sensitive configuration

## Requirements

- Node.js 18+
- TypeScript 5+
- Running Pupilfirst instance (via Docker)
- PostgreSQL database access

## License

MIT
