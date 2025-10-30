#!/usr/bin/env node

/**
 * Tableau Workbook MCP Server
 * 
 * An MCP server that downloads Tableau workbooks via the REST API and
 * extracts their XML content for interpretation by Claude.
 * 
 * This server provides tools to:
 * - Download workbooks by ID and extract XML structure
 * - Parse connection and dashboard information
 * - Present workbook structure in a format optimized for LLM understanding
 * 
 * Configuration:
 * Set the following environment variables in your MCP client configuration:
 * - TWB_SERVER: Tableau Server URL (e.g., https://tableau.example.com)
 * - TWB_SITE_NAME: Tableau site name (empty string for default site)
 * - TWB_PAT_NAME: Personal Access Token name
 * - TWB_PAT_TOKEN: Personal Access Token secret
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { DownloadWorkbookInputSchema, DownloadWorkbookInput } from "./schemas.js";
import { createTableauClient } from "./services/tableauApi.js";
import { 
  extractXmlFromWorkbook, 
  parseWorkbookStructure, 
  truncateXmlIfNeeded 
} from "./utils/xmlExtractor.js";
import { CHARACTER_LIMIT } from "./constants.js";
import { DownloadWorkbookResponse } from "./types.js";

/**
 * Initialize the MCP server
 */
const server = new Server(
  {
    name: "tableau-workbook-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Handle list_tools request
 * 
 * Returns metadata about all available tools in this MCP server.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "download_tableau_workbook",
        description: `Download a Tableau workbook from Tableau Server/Cloud and extract its XML structure for interpretation.

This tool downloads a workbook using the Tableau REST API, extracts the XML content from either .twb or .twbx format, and optionally parses structural information like connections and dashboards. The XML content is provided to Claude for detailed analysis of the workbook's structure, calculations, data sources, and visualizations.

**Prerequisites:**
Before using this tool, you should use the existing Tableau MCP server tools to:
1. Search for workbooks using tableau:list-workbooks or tableau:search-content
2. Identify the correct workbook_id (LUID) for the workbook you want to download

**Use Cases:**
- Analyze workbook structure and data connections
- Review calculated fields and parameters
- Understand dashboard layout and design
- Audit data source configurations
- Document workbook metadata

**DO NOT use when:**
- You only need to view the workbook (use Tableau web interface instead)
- You need to execute queries against the workbook data (use tableau:query-datasource instead)
- You want to see workbook images (use tableau:get-view-image instead)

**Parameters:**
- workbook_id (string, required): The LUID of the workbook to download
  Example: "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
  
- include_extract (boolean, optional, default: false): Whether to include data extracts
  Set to false for better performance with large workbooks. The XML structure is the same regardless.
  
- parse_connections (boolean, optional, default: true): Extract connection information
  Provides structured data about database connections, servers, and authentication methods.
  
- parse_dashboards (boolean, optional, default: true): Extract dashboard structure
  Provides information about dashboard names, zones, and layout.

**Returns:**
A structured response containing:
- workbookId: The ID of the downloaded workbook
- workbookName: The name of the workbook file
- fileType: Either "twb" (XML) or "twbx" (packaged)
- xmlContent: The complete XML content of the workbook
- structure: (if parsing enabled) Structured overview including:
  - connections: Database connection details
  - dashboards: Dashboard structure information
  - worksheets: List of worksheet names
  - dataSourceCount: Number of data sources
  - hasParameters: Whether the workbook uses parameters
- message: Status message about the download

**Error Handling:**
- Returns authentication errors if PAT credentials are invalid or expired
  → Verify TWB_PAT_NAME and TWB_PAT_TOKEN environment variables
  
- Returns 403 Forbidden if user lacks ExportXml permission
  → Contact your Tableau administrator for proper permissions
  
- Returns 404 Not Found if workbook ID doesn't exist
  → Use tableau:list-workbooks to find the correct workbook ID
  
- Returns extraction errors if workbook file is corrupted
  → Try downloading again or contact the workbook owner

**Performance Notes:**
- Large workbooks may take 30-60 seconds to download
- XML content is truncated at 25,000 characters if needed
- Structure information is always provided even if XML is truncated`,
        inputSchema: {
          type: "object",
          properties: {
            workbook_id: {
              type: "string",
              description: "The unique identifier (LUID) of the Tableau workbook to download. Example: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d'"
            },
            include_extract: {
              type: "boolean",
              description: "Whether to include data extracts in the download. Set to false to improve performance for large workbooks. Default: false",
              default: false
            },
            parse_connections: {
              type: "boolean",
              description: "Whether to parse and return connection information from the workbook XML. Default: true",
              default: true
            },
            parse_dashboards: {
              type: "boolean",
              description: "Whether to parse and return dashboard structure from the workbook XML. Default: true",
              default: true
            }
          },
          required: ["workbook_id"]
        }
      }
    ],
  };
});

/**
 * Handle call_tool request
 * 
 * Executes the requested tool with provided parameters.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "download_tableau_workbook") {
    try {
      // Validate input parameters using Zod schema
      const params = DownloadWorkbookInputSchema.parse(args) as DownloadWorkbookInput;
      
      // Create Tableau API client
      const client = createTableauClient();
      
      try {
        // Download the workbook
        const { buffer, contentType, workbookName } = await client.downloadWorkbook(
          params.workbook_id,
          params.include_extract
        );
        
        // Extract XML from the downloaded file
        const { xml, fileType } = extractXmlFromWorkbook(buffer, contentType);
        
        // Parse workbook structure if requested
        const structure = parseWorkbookStructure(
          xml,
          params.parse_connections,
          params.parse_dashboards
        );
        
        // Truncate XML if it exceeds character limit
        const { content, wasTruncated, truncationMessage } = truncateXmlIfNeeded(
          xml,
          CHARACTER_LIMIT
        );
        
        // Build response
        const response: DownloadWorkbookResponse = {
          workbookId: params.workbook_id,
          workbookName,
          fileType,
          xmlContent: content,
          structure,
          message: wasTruncated
            ? `Successfully downloaded and extracted workbook. ${truncationMessage}`
            : `Successfully downloaded and extracted workbook: ${workbookName} (${fileType})`
        };
        
        // Sign out to clean up
        await client.signOut();
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(response, null, 2)
            }
          ]
        };
        
      } catch (error) {
        // Attempt to sign out even on error
        await client.signOut().catch(() => {});
        throw error;
      }
      
    } catch (error) {
      // Handle validation errors from Zod
      if (error instanceof Error && error.name === "ZodError") {
        return {
          content: [
            {
              type: "text",
              text: `Input validation error: ${error.message}\n\nPlease check that all parameters are correctly formatted.`
            }
          ],
          isError: true
        };
      }
      
      // Handle all other errors
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      
      return {
        content: [
          {
            type: "text",
            text: `Error: ${errorMessage}`
          }
        ],
        isError: true
      };
    }
  }

  // Unknown tool
  return {
    content: [
      {
        type: "text",
        text: `Unknown tool: ${name}`
      }
    ],
    isError: true
  };
});

/**
 * Start the server
 * 
 * Connects to stdio transport and begins listening for requests.
 */
async function main() {
  console.error("Starting Tableau Workbook MCP server...");
  
  // Validate environment variables on startup
  try {
    createTableauClient();
    console.error("✓ Environment variables validated");
  } catch (error) {
    console.error("✗ Configuration error:");
    console.error(error instanceof Error ? error.message : "Unknown configuration error");
    process.exit(1);
  }
  
  // Create stdio transport
  const transport = new StdioServerTransport();
  
  // Connect server to transport
  await server.connect(transport);
  
  console.error("Tableau Workbook MCP server running on stdio");
  console.error("Ready to accept requests...");
}

// Run the server
main().catch((error) => {
  console.error("Fatal server error:", error);
  process.exit(1);
});
