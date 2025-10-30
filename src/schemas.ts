/**
 * Zod schemas for input validation
 */

import { z } from "zod";

/**
 * Schema for download_tableau_workbook tool input
 * 
 * This schema validates all parameters passed to the workbook download tool,
 * ensuring proper types, constraints, and providing clear error messages.
 */
export const DownloadWorkbookInputSchema = z.object({
  workbook_id: z.string()
    .min(1, "Workbook ID is required")
    .max(100, "Workbook ID must not exceed 100 characters")
    .describe("The unique identifier (LUID) of the Tableau workbook to download. Example: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d'"),
  
  include_extract: z.boolean()
    .default(false)
    .describe("Whether to include data extracts in the download. Set to false to improve performance for large workbooks. Default: false"),
  
  parse_connections: z.boolean()
    .default(true)
    .describe("Whether to parse and return connection information from the workbook XML. Default: true"),
  
  parse_dashboards: z.boolean()
    .default(true)
    .describe("Whether to parse and return dashboard structure from the workbook XML. Default: true")
}).strict();

/**
 * Type inference from the schema for use in tool handlers
 */
export type DownloadWorkbookInput = z.infer<typeof DownloadWorkbookInputSchema>;
