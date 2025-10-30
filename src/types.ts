/**
 * Type definitions for Tableau Workbook MCP server
 */

/**
 * Configuration for Tableau server connection
 */
export interface TableauConfig {
  server: string;
  siteName: string;
  patName: string;
  patToken: string;
}

/**
 * Authentication token response from Tableau
 */
export interface TableauAuthResponse {
  token: string;
  siteId: string;
  userId: string;
}

/**
 * Workbook metadata from Tableau API
 */
export interface WorkbookMetadata {
  id: string;
  name: string;
  contentUrl: string;
  createdAt: string;
  updatedAt: string;
  projectId: string;
  projectName?: string;
  size?: number;
  showTabs?: boolean;
}

/**
 * Connection information parsed from workbook XML
 */
export interface ConnectionInfo {
  serverAddress?: string;
  serverPort?: string;
  dbClass?: string;
  dbName?: string;
  username?: string;
  authenticationType?: string;
}

/**
 * Dashboard structure parsed from workbook XML
 */
export interface DashboardInfo {
  name: string;
  zones?: Array<{
    name?: string;
    type?: string;
  }>;
}

/**
 * Extracted workbook structure for Claude interpretation
 */
export interface WorkbookStructure {
  workbookName: string;
  connections: ConnectionInfo[];
  dashboards: DashboardInfo[];
  worksheets: string[];
  dataSourceCount: number;
  hasParameters: boolean;
}

/**
 * Download workbook tool response
 */
export interface DownloadWorkbookResponse {
  workbookId: string;
  workbookName: string;
  fileType: "twb" | "twbx";
  xmlContent: string;
  structure?: WorkbookStructure;
  message: string;
}

/**
 * Error response structure
 */
export interface ErrorResponse {
  error: string;
  details?: string;
  statusCode?: number;
  suggestion?: string;
}
