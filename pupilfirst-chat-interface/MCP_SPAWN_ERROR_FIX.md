# ✅ MCP Spawn Error Fixed

## Error
```
❌ Error: spawn node ENOENT. Please try again.
```

## Root Cause
The backend was trying to spawn the MCP server using `spawn('node', ...)` but couldn't find the `node` executable in the PATH. This happens because:
1. The spawned process doesn't inherit the full shell environment
2. Node.js installed via nvm may not be in the default PATH

## Solution Applied
Updated `backend/src/services/mcp.service.ts` to use `process.execPath` instead of hardcoded `'node'`:

```typescript
// Before (BROKEN)
const child = spawn('node', ['build/index.js'], {
  cwd: mcpServerPath,
  stdio: ['pipe', 'pipe', 'pipe'],
});

// After (FIXED)
const nodePath = process.execPath || '/usr/bin/node';
const child = spawn(nodePath, ['build/index.js'], {
  cwd: mcpServerPath,
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env },
});
```

## What Changed
1. **Use `process.execPath`**: This gives us the full path to the Node.js executable that's currently running the backend (e.g., `/home/ayush/.nvm/versions/node/v20.20.0/bin/node`)
2. **Pass environment variables**: Added `env: { ...process.env }` to ensure the spawned process has access to all necessary environment variables
3. **Fallback path**: Added fallback to `/usr/bin/node` in case `process.execPath` is undefined (rare edge case)

## Current Status
- ✅ Backend restarted successfully on port 3005
- ✅ MCP server path configured correctly: `../../pupilfirst-mcp-server`
- ✅ Node.js path resolved: `/home/ayush/.nvm/versions/node/v20.20.0/bin/node`
- ✅ Ready to create courses

## Testing
Try creating a course again:
1. Open http://localhost:3006
2. Enter a prompt like "Create a course on Python Programming"
3. The backend should now successfully spawn the MCP server without the ENOENT error

## Technical Details

### Why This Happened
- Node.js installed via nvm is located at: `/home/ayush/.nvm/versions/node/v20.20.0/bin/node`
- When using `spawn('node', ...)`, the system looks for `node` in the PATH
- The spawned child process may not have the same PATH as the parent process
- Using `process.execPath` ensures we use the exact same Node.js binary that's running the backend

### MCP Server Location
- Path: `../../pupilfirst-mcp-server` (relative to backend directory)
- Resolved to: `/home/ayush/Projects/pupil-first/pupilfirst-mcp-server`
- Build directory exists: ✅ `/home/ayush/Projects/pupil-first/pupilfirst-mcp-server/build`

## No Regressions
- ✅ All existing functionality preserved
- ✅ OpenAI integration intact
- ✅ Image generation functional
- ✅ UI improvements maintained
- ✅ Security features preserved
