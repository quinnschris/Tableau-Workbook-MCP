/**
 * Constants used throughout the Tableau Workbook MCP server
 */

// Character limit for responses to prevent overwhelming the LLM context window
export const CHARACTER_LIMIT = 25000;

// Tableau REST API version to use
export const TABLEAU_API_VERSION = "3.26";

// Maximum file size to handle (64MB - Tableau's single request limit)
export const MAX_FILE_SIZE = 64 * 1024 * 1024;

// Request timeout in milliseconds (5 minutes for large workbooks)
export const REQUEST_TIMEOUT = 300000;

// Default format for XML output
export const DEFAULT_XML_FORMAT = "formatted";
