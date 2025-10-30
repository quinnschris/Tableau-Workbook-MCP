# Development Guide

Guide for developers who need to modify, extend, or maintain the Tableau Workbook MCP Server.

## Architecture Overview

### High-Level Design

```
┌─────────────────────────────────────────────────────────────┐
│                      Claude Desktop                          │
│                    (MCP Client)                             │
└────────────────────┬────────────────────────────────────────┘
                     │ stdio transport
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Tableau Workbook MCP Server                     │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐      │
│  │   index.ts   │  │  schemas.ts  │  │  types.ts   │      │
│  │ (MCP Server) │  │ (Validation) │  │(Interfaces) │      │
│  └──────┬───────┘  └──────────────┘  └─────────────┘      │
│         │                                                    │
│  ┌──────▼──────────────────────────────────────┐          │
│  │        services/tableauApi.ts                │          │
│  │  - Authentication (PAT)                      │          │
│  │  - REST API client                           │          │
│  │  - Workbook download                         │          │
│  └──────┬──────────────────────────────────────┘          │
│         │                                                    │
│  ┌──────▼──────────────────────────────────────┐          │
│  │      utils/xmlExtractor.ts                   │          │
│  │  - ZIP extraction (.twbx)                    │          │
│  │  - XML parsing                                │          │
│  │  - Structure analysis                         │          │
│  └──────────────────────────────────────────────┘          │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTPS REST API
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Tableau Server / Cloud                          │
│                  (REST API)                                  │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

**index.ts**
- MCP server initialization and configuration
- Tool registration and request handling
- Top-level error handling
- Environment variable validation

**services/tableauApi.ts**
- Tableau REST API authentication
- HTTP request management
- Workbook download logic
- API error translation to user-friendly messages

**utils/xmlExtractor.ts**
- Binary file format detection
- ZIP extraction for .twbx files
- XML parsing and validation
- Structure information extraction

**schemas.ts**
- Zod schema definitions for input validation
- Type inference from schemas

**types.ts**
- TypeScript interfaces for all data structures
- Type safety across the application

**constants.ts**
- Shared configuration values
- Character limits and timeouts

## Code Organization Principles

### 1. Separation of Concerns

Each module has a single, clear responsibility:
- **API interactions**: Isolated in `services/tableauApi.ts`
- **XML processing**: Isolated in `utils/xmlExtractor.ts`
- **Validation**: Isolated in `schemas.ts`
- **Type definitions**: Isolated in `types.ts`

### 2. Error Handling Strategy

**Three-Layer Approach:**

1. **Input Validation** (schemas.ts)
   - Zod schemas catch invalid parameters
   - Provide clear validation error messages
   - Prevent invalid requests from reaching API

2. **API Error Handling** (tableauApi.ts)
   - Translate HTTP status codes to user-friendly messages
   - Provide actionable suggestions for each error type
   - Include context about what operation failed

3. **Top-Level Error Handling** (index.ts)
   - Catch unexpected errors
   - Ensure graceful failure
   - Return error responses in MCP format

### 3. Type Safety

**Strict TypeScript Configuration:**
- No `any` types allowed
- All functions have explicit return types
- Zod schemas provide runtime validation
- Interfaces ensure API contract compliance

## Adding New Features

### Adding a New Tool

**Step 1: Define the input schema**

Add to `src/schemas.ts`:

```typescript
export const NewToolInputSchema = z.object({
  param1: z.string()
    .min(1)
    .describe("Description of param1"),
  param2: z.number()
    .int()
    .min(0)
    .default(10)
    .describe("Description of param2")
}).strict();

export type NewToolInput = z.infer<typeof NewToolInputSchema>;
```

**Step 2: Add API method**

Add to `src/services/tableauApi.ts`:

```typescript
async newOperation(param: string): Promise<ResponseType> {
  if (!this.authToken || !this.siteId) {
    await this.authenticate();
  }
  
  try {
    const response = await this.axiosInstance.get(
      `/sites/${this.siteId}/endpoint/${param}`,
      {
        headers: { "X-Tableau-Auth": this.authToken! }
      }
    );
    
    return response.data;
    
  } catch (error) {
    throw this.handleApiError(error, "Operation failed");
  }
}
```

**Step 3: Register the tool**

Add to `src/index.ts` in the `ListToolsRequestSchema` handler:

```typescript
{
  name: "new_tool_name",
  description: "Comprehensive description...",
  inputSchema: {
    type: "object",
    properties: {
      param1: {
        type: "string",
        description: "..."
      }
    },
    required: ["param1"]
  }
}
```

**Step 4: Implement the tool handler**

Add to `src/index.ts` in the `CallToolRequestSchema` handler:

```typescript
if (name === "new_tool_name") {
  const params = NewToolInputSchema.parse(args);
  const client = createTableauClient();
  
  try {
    const result = await client.newOperation(params.param1);
    // Process and return result
  } finally {
    await client.signOut().catch(() => {});
  }
}
```

### Adding New Parsing Features

**To add new XML parsing capabilities:**

1. **Define the interface** in `src/types.ts`:

```typescript
export interface NewStructureInfo {
  field1: string;
  field2: number;
}
```

2. **Add parsing function** to `src/utils/xmlExtractor.ts`:

```typescript
function extractNewInfo(xml: string): NewStructureInfo[] {
  const results: NewStructureInfo[] = [];
  
  try {
    // Use regex to extract information
    const regex = /<element([^>]*)>/g;
    const matches = xml.matchAll(regex);
    
    for (const match of matches) {
      // Parse attributes and build structure
    }
  } catch (error) {
    console.error("Error extracting new info:", error);
  }
  
  return results;
}
```

3. **Integrate into structure parsing**:

```typescript
export function parseWorkbookStructure(...): WorkbookStructure {
  // Add new field to structure
  const structure = {
    ...existing fields,
    newInfo: extractNewInfo(xml)
  };
}
```

## Testing Strategy

### Unit Testing

While this implementation doesn't include automated tests, here's how to test manually:

**Test 1: Input Validation**
```typescript
// Test in Node REPL
import { DownloadWorkbookInputSchema } from './dist/schemas.js';

// Should pass
DownloadWorkbookInputSchema.parse({ workbook_id: "abc123" });

// Should fail
DownloadWorkbookInputSchema.parse({ workbook_id: "" });
```

**Test 2: XML Extraction**
```typescript
// Test with sample files
const testBuffer = Buffer.from(xmlContent);
const result = extractXmlFromWorkbook(testBuffer, "application/xml");
console.log(result.fileType); // Should be "twb"
```

**Test 3: API Authentication**
```bash
# Set env vars and test
export TWB_SERVER="https://your-server.com"
export TWB_SITE_NAME="your-site"
export TWB_PAT_NAME="test-pat"
export TWB_PAT_TOKEN="test-secret"

node dist/index.js
# Server should start without errors
```

### Integration Testing

**Test with Claude Desktop:**

1. Configure the server in Claude Desktop
2. Restart Claude Desktop
3. Verify the tool appears in Claude's available tools
4. Test with a real workbook ID
5. Verify error handling with invalid workbook ID

## Performance Optimization

### Current Optimizations

1. **Lazy Authentication**: Only authenticates when needed
2. **Configurable Extract Inclusion**: Skip extracts for faster downloads
3. **Optional Parsing**: Disable parsing for raw XML access
4. **Efficient Binary Handling**: Stream processing for large files
5. **Smart Truncation**: Truncates at element boundaries

### Future Optimization Opportunities

1. **Response Caching**: Cache downloaded workbooks temporarily
2. **Streaming XML Parsing**: SAX parser for very large XMLs
3. **Selective Field Extraction**: Return only requested XML sections
4. **Parallel Downloads**: Download multiple workbooks concurrently
5. **Compression**: Compress large XML responses

## Debugging

### Enable Verbose Logging

Add console.error statements for debugging:

```typescript
console.error("Debug: Variable value:", someValue);
```

Logs appear in Claude Desktop's debug console.

### Common Debug Scenarios

**Authentication Issues:**
```typescript
// In tableauApi.ts, add logging
console.error("Auth request:", { patName: this.config.patName });
console.error("Auth response:", response.data);
```

**XML Extraction Issues:**
```typescript
// In xmlExtractor.ts, add logging
console.error("Content-Type:", contentType);
console.error("Buffer size:", buffer.length);
console.error("ZIP entries:", zipEntries.map(e => e.entryName));
```

**Parsing Issues:**
```typescript
// In xmlExtractor.ts, add logging
console.error("Regex matches:", Array.from(matches));
console.error("Extracted structure:", structure);
```

### Debugging in VSCode

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug MCP Server",
      "program": "${workspaceFolder}/dist/index.js",
      "env": {
        "TWB_SERVER": "https://your-server.com",
        "TWB_SITE_NAME": "your-site",
        "TWB_PAT_NAME": "your-pat",
        "TWB_PAT_TOKEN": "your-secret"
      },
      "console": "integratedTerminal",
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

## Extending Functionality

### Adding Response Formats

To add new output formats (e.g., CSV, HTML):

1. **Add enum to schemas**:
```typescript
const ResponseFormat = z.enum(["json", "markdown", "csv"]);
```

2. **Implement formatter**:
```typescript
function formatAsCSV(data: WorkbookStructure): string {
  // Convert to CSV format
}
```

3. **Add format parameter to tool**

### Supporting Additional File Types

To support other Tableau file types (e.g., .tds, .tdsx):

1. **Update types.ts**:
```typescript
fileType: "twb" | "twbx" | "tds" | "tdsx"
```

2. **Add extraction logic** in `xmlExtractor.ts`
3. **Update tool description** in `index.ts`

### Adding Batch Operations

To download multiple workbooks:

1. **Define batch input schema**:
```typescript
const BatchDownloadSchema = z.object({
  workbook_ids: z.array(z.string()).min(1).max(10)
});
```

2. **Implement parallel downloads** with rate limiting
3. **Aggregate results** into single response

## Maintenance

### Updating Dependencies

Check for updates monthly:

```bash
npm outdated
npm update
npm run build
# Test thoroughly before deploying
```

### Updating Tableau API Version

When Tableau releases a new API version:

1. Update `TABLEAU_API_VERSION` in `src/constants.ts`
2. Review [Tableau REST API changelog](https://help.tableau.com/current/api/rest_api/en-us/)
3. Test authentication and download still work
4. Update README if new features are available

### Monitoring for Breaking Changes

Watch for:
- Tableau REST API deprecations
- MCP SDK updates
- Node.js version changes
- TypeScript version updates

## Code Quality Standards

### TypeScript Best Practices

- ✅ Use explicit types for all function parameters and returns
- ✅ Enable strict mode in tsconfig.json
- ✅ Avoid `any` types - use `unknown` with type guards
- ✅ Use const assertions for literal types
- ✅ Leverage TypeScript's utility types (Partial, Pick, Omit)

### Error Handling Best Practices

- ✅ Provide actionable error messages
- ✅ Include suggestions for resolution
- ✅ Use fail-fast approach
- ✅ Clean up resources (signOut) even on errors
- ✅ Log errors to stderr for debugging

### Documentation Standards

- ✅ JSDoc comments for all public functions
- ✅ Inline comments for complex logic
- ✅ README examples for all tools
- ✅ Type definitions serve as documentation

## Common Modification Patterns

### Pattern 1: Adding a New Optional Parameter

```typescript
// 1. Update Zod schema
export const Schema = z.object({
  existing_param: z.string(),
  new_param: z.boolean()
    .default(false)
    .describe("Description")
}).strict();

// 2. Update type
export type Input = z.infer<typeof Schema>;

// 3. Update tool description in index.ts
// 4. Use the parameter in implementation
```

### Pattern 2: Improving Error Messages

```typescript
// In tableauApi.ts, add new case to handleApiError
case 400:
  errorMessage = `${context}: Invalid request (400 Bad Request)`;
  suggestion = "Check that the workbook ID format is correct...";
  break;
```

### Pattern 3: Adding New Structure Parsing

```typescript
// 1. Define interface in types.ts
export interface NewInfo {
  field: string;
}

// 2. Add to WorkbookStructure
export interface WorkbookStructure {
  // existing fields...
  newInfo: NewInfo[];
}

// 3. Implement extraction in xmlExtractor.ts
function extractNewInfo(xml: string): NewInfo[] {
  // parsing logic
}

// 4. Integrate in parseWorkbookStructure
export function parseWorkbookStructure(...) {
  const structure = {
    // existing fields...
    newInfo: extractNewInfo(xml)
  };
}
```

## File-by-File Guide

### src/index.ts
**Purpose**: Main MCP server entry point

**Key Functions:**
- `server.setRequestHandler(ListToolsRequestSchema, ...)` - Returns available tools
- `server.setRequestHandler(CallToolRequestSchema, ...)` - Executes tools
- `main()` - Initializes server and connects to stdio transport

**When to Modify:**
- Adding new tools
- Changing tool descriptions
- Updating server metadata
- Modifying request handling logic

### src/services/tableauApi.ts
**Purpose**: Tableau REST API client

**Key Classes:**
- `TableauApiClient` - Main API client class

**Key Methods:**
- `authenticate()` - PAT-based authentication
- `downloadWorkbook()` - Downloads workbook files
- `signOut()` - Invalidates auth token
- `handleApiError()` - Error message translation

**When to Modify:**
- Adding new API endpoints
- Changing authentication logic
- Improving error messages
- Adding retry logic

### src/utils/xmlExtractor.ts
**Purpose**: XML extraction and parsing

**Key Functions:**
- `extractXmlFromWorkbook()` - Extracts XML from .twb or .twbx
- `parseWorkbookStructure()` - Parses XML into structured data
- `truncateXmlIfNeeded()` - Handles large XML files
- `extractConnections()` - Parses connection info
- `extractDashboards()` - Parses dashboard structure

**When to Modify:**
- Adding new parsing capabilities
- Improving XML structure extraction
- Handling new file formats
- Optimizing large file processing

### src/schemas.ts
**Purpose**: Input validation schemas

**Key Schemas:**
- `DownloadWorkbookInputSchema` - Validates download parameters

**When to Modify:**
- Adding new tool parameters
- Changing validation rules
- Adding new tools

### src/types.ts
**Purpose**: Type definitions

**Key Interfaces:**
- `TableauConfig` - Server configuration
- `WorkbookStructure` - Parsed workbook data
- `DownloadWorkbookResponse` - Tool response format

**When to Modify:**
- Adding new data structures
- Extending existing interfaces
- Supporting new API responses

### src/constants.ts
**Purpose**: Shared configuration values

**Key Constants:**
- `CHARACTER_LIMIT` - Max response size
- `TABLEAU_API_VERSION` - REST API version
- `REQUEST_TIMEOUT` - HTTP timeout

**When to Modify:**
- Adjusting limits and timeouts
- Updating API version
- Adding new constants

## Troubleshooting Development Issues

### Build Errors

**Error**: "Cannot find module"
```bash
# Solution: Clean install
rm -rf node_modules package-lock.json
npm install
npm run build
```

**Error**: TypeScript compilation errors
```bash
# Solution: Check tsconfig.json and ensure strict mode compatibility
npm run build 2>&1 | grep error
```

### Runtime Errors

**Error**: "Missing required environment variables"
```bash
# Solution: Check environment variable names match exactly
# TWB_SERVER (not SERVER)
# TWB_SITE_NAME (not SITE_NAME)
```

**Error**: "Failed to extract XML from workbook"
```typescript
// Debug: Check content type
console.error("Content-Type:", contentType);
console.error("First 100 bytes:", buffer.slice(0, 100).toString());
```

### MCP Integration Issues

**Issue**: Tool not appearing in Claude

**Solution**:
1. Verify `npm run build` completed successfully
2. Check absolute path in Claude Desktop config
3. Verify environment variables are set
4. Restart Claude Desktop
5. Check Claude Desktop logs

**Issue**: Tool calls hanging

**Solution**:
1. Check REQUEST_TIMEOUT in constants.ts
2. Verify Tableau Server is accessible
3. Test with `include_extract: false` for faster response
4. Check Claude Desktop logs for timeout errors

## Best Practices for Modifications

### DO:
- ✅ Add comprehensive JSDoc comments
- ✅ Include usage examples in tool descriptions
- ✅ Provide actionable error messages
- ✅ Test with both .twb and .twbx files
- ✅ Update README when adding features
- ✅ Use strict TypeScript mode
- ✅ Handle errors gracefully
- ✅ Clean up resources (signOut) even on errors

### DON'T:
- ❌ Use `any` types
- ❌ Hard-code configuration values
- ❌ Ignore error handling
- ❌ Return raw API errors to users
- ❌ Skip input validation
- ❌ Leave authentication tokens active
- ❌ Make blocking synchronous calls

## Version Control

### Git Workflow

Recommended branching strategy:

```bash
# Create feature branch
git checkout -b feature/new-tool

# Make changes and commit
git add .
git commit -m "Add: new tool for X"

# Build and test
npm run build
# Test in Claude Desktop

# Merge when stable
git checkout main
git merge feature/new-tool
```

### Semantic Versioning

- **MAJOR** (1.x.x): Breaking changes to tool interfaces
- **MINOR** (x.1.x): New features, new tools
- **PATCH** (x.x.1): Bug fixes, documentation updates

## Contributing

When contributing improvements:

1. **Follow existing code style**
2. **Add/update documentation**
3. **Test thoroughly** with real workbooks
4. **Update CHANGELOG.md**
5. **Consider backward compatibility**

## Resources

### External Documentation
- [Tableau REST API Reference](https://help.tableau.com/current/api/rest_api/en-us/)
- [MCP Protocol Specification](https://modelcontextprotocol.io/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Zod Documentation](https://zod.dev/)

### Internal References
- [README.md](README.md) - User documentation
- [EXAMPLES.md](EXAMPLES.md) - Usage examples
- [QUICKSTART.md](QUICKSTART.md) - Setup guide
- [CHANGELOG.md](CHANGELOG.md) - Version history

## Questions or Issues?

When encountering issues during development:

1. Check this guide for common patterns
2. Review TypeScript compilation errors carefully
3. Test API calls with curl to isolate issues
4. Check Tableau REST API documentation
5. Verify MCP SDK usage patterns
