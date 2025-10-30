/**
 * Utilities for extracting and processing XML from Tableau workbook files
 */

import AdmZip from "adm-zip";
import { WorkbookStructure, ConnectionInfo, DashboardInfo } from "../types.js";

/**
 * Extracts XML content from a Tableau workbook file
 * 
 * Handles both .twb (plain XML) and .twbx (zipped package) formats.
 * For .twbx files, extracts the .twb file from the ZIP archive.
 * 
 * @param buffer - The raw file buffer from the download
 * @param contentType - The Content-Type header from the API response
 * @returns The XML content as a string
 * @throws Error if extraction fails or file format is invalid
 */
export function extractXmlFromWorkbook(buffer: Buffer, contentType: string): { xml: string; fileType: "twb" | "twbx" } {
  try {
    // Check if it's a .twb file (plain XML)
    if (contentType.includes("application/xml") || contentType.includes("text/xml")) {
      const xml = buffer.toString("utf-8");
      
      // Validate that it's actually XML
      if (!xml.trim().startsWith("<?xml") && !xml.trim().startsWith("<workbook")) {
        throw new Error("File does not appear to be valid Tableau workbook XML");
      }
      
      return { xml, fileType: "twb" };
    }
    
    // Otherwise, assume it's a .twbx file (ZIP archive)
    if (contentType.includes("application/octet-stream") || contentType.includes("application/zip")) {
      const zip = new AdmZip(buffer);
      const zipEntries = zip.getEntries();
      
      // Find the .twb file in the archive
      const twbEntry = zipEntries.find(entry => 
        entry.entryName.endsWith(".twb") && !entry.entryName.includes("__MACOSX")
      );
      
      if (!twbEntry) {
        throw new Error("No .twb file found in the .twbx package. The package may be corrupted.");
      }
      
      const xml = zip.readAsText(twbEntry);
      
      // Validate that it's actually XML
      if (!xml.trim().startsWith("<?xml") && !xml.trim().startsWith("<workbook")) {
        throw new Error("Extracted file does not appear to be valid Tableau workbook XML");
      }
      
      return { xml, fileType: "twbx" };
    }
    
    throw new Error(`Unsupported content type: ${contentType}. Expected XML or ZIP format.`);
    
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to extract XML from workbook: ${error.message}`);
    }
    throw new Error("Failed to extract XML from workbook: Unknown error occurred");
  }
}

/**
 * Parses workbook XML to extract high-level structure information
 * 
 * This provides Claude with a structured overview of the workbook without
 * overwhelming it with the full XML content.
 * 
 * @param xml - The workbook XML content
 * @returns Structured information about the workbook
 */
export function parseWorkbookStructure(
  xml: string,
  parseConnections: boolean,
  parseDashboards: boolean
): WorkbookStructure {
  const structure: WorkbookStructure = {
    workbookName: "",
    connections: [],
    dashboards: [],
    worksheets: [],
    dataSourceCount: 0,
    hasParameters: false
  };
  
  try {
    // Extract workbook name
    const nameMatch = xml.match(/<workbook[^>]*\sname=['"]([^'"]+)['"]/);
    if (nameMatch) {
      structure.workbookName = nameMatch[1];
    }
    
    // Parse connections if requested
    if (parseConnections) {
      structure.connections = extractConnections(xml);
    }
    
    // Parse dashboards if requested
    if (parseDashboards) {
      structure.dashboards = extractDashboards(xml);
    }
    
    // Extract worksheet names
    const worksheetMatches = xml.matchAll(/<worksheet[^>]*\sname=['"]([^'"]+)['"]/g);
    structure.worksheets = Array.from(worksheetMatches, match => match[1]);
    
    // Count data sources
    const datasourceMatches = xml.matchAll(/<datasource[^>]*>/g);
    structure.dataSourceCount = Array.from(datasourceMatches).length;
    
    // Check for parameters
    structure.hasParameters = xml.includes("<parameter");
    
  } catch (error) {
    console.error("Error parsing workbook structure:", error);
    // Return partial structure if parsing fails
  }
  
  return structure;
}

/**
 * Extracts connection information from workbook XML
 * 
 * @param xml - The workbook XML content
 * @returns Array of connection information objects
 */
function extractConnections(xml: string): ConnectionInfo[] {
  const connections: ConnectionInfo[] = [];
  
  try {
    // Match all connection elements
    const connectionRegex = /<connection([^>]*)>/g;
    const matches = xml.matchAll(connectionRegex);
    
    for (const match of matches) {
      const attrs = match[1];
      const connection: ConnectionInfo = {};
      
      // Extract common connection attributes
      const serverMatch = attrs.match(/server=['"]([^'"]+)['"]/);
      if (serverMatch) connection.serverAddress = serverMatch[1];
      
      const portMatch = attrs.match(/port=['"]([^'"]+)['"]/);
      if (portMatch) connection.serverPort = portMatch[1];
      
      const classMatch = attrs.match(/class=['"]([^'"]+)['"]/);
      if (classMatch) connection.dbClass = classMatch[1];
      
      const dbnameMatch = attrs.match(/dbname=['"]([^'"]+)['"]/);
      if (dbnameMatch) connection.dbName = dbnameMatch[1];
      
      const usernameMatch = attrs.match(/username=['"]([^'"]+)['"]/);
      if (usernameMatch) connection.username = usernameMatch[1];
      
      const authMatch = attrs.match(/authentication=['"]([^'"]+)['"]/);
      if (authMatch) connection.authenticationType = authMatch[1];
      
      // Only add if we extracted at least some information
      if (Object.keys(connection).length > 0) {
        connections.push(connection);
      }
    }
  } catch (error) {
    console.error("Error extracting connections:", error);
  }
  
  return connections;
}

/**
 * Extracts dashboard structure from workbook XML
 * 
 * @param xml - The workbook XML content
 * @returns Array of dashboard information objects
 */
function extractDashboards(xml: string): DashboardInfo[] {
  const dashboards: DashboardInfo[] = [];
  
  try {
    // Match all dashboard elements
    const dashboardRegex = /<dashboard[^>]*\sname=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/dashboard>/g;
    const matches = xml.matchAll(dashboardRegex);
    
    for (const match of matches) {
      const dashboardName = match[1];
      const dashboardContent = match[2];
      
      const dashboard: DashboardInfo = {
        name: dashboardName,
        zones: []
      };
      
      // Extract zone information
      const zoneRegex = /<zone([^>]*)>/g;
      const zoneMatches = dashboardContent.matchAll(zoneRegex);
      
      for (const zoneMatch of zoneMatches) {
        const zoneAttrs = zoneMatch[1];
        const nameMatch = zoneAttrs.match(/name=['"]([^'"]+)['"]/);
        const typeMatch = zoneAttrs.match(/type=['"]([^'"]+)['"]/);
        
        dashboard.zones?.push({
          name: nameMatch ? nameMatch[1] : undefined,
          type: typeMatch ? typeMatch[1] : undefined
        });
      }
      
      dashboards.push(dashboard);
    }
  } catch (error) {
    console.error("Error extracting dashboards:", error);
  }
  
  return dashboards;
}

/**
 * Truncates XML content if it exceeds the character limit
 * 
 * Provides clear messaging about truncation and suggests filtering options.
 * 
 * @param xml - The XML content to potentially truncate
 * @param limit - The character limit to enforce
 * @returns Object with the (possibly truncated) XML and metadata
 */
export function truncateXmlIfNeeded(
  xml: string,
  limit: number
): { content: string; wasTruncated: boolean; originalLength: number; truncationMessage?: string } {
  if (xml.length <= limit) {
    return {
      content: xml,
      wasTruncated: false,
      originalLength: xml.length
    };
  }
  
  // Truncate to the limit
  const truncated = xml.substring(0, limit);
  
  // Try to truncate at a sensible point (end of an element)
  const lastCloseTag = truncated.lastIndexOf(">");
  const finalContent = lastCloseTag > 0 ? truncated.substring(0, lastCloseTag + 1) : truncated;
  
  return {
    content: finalContent,
    wasTruncated: true,
    originalLength: xml.length,
    truncationMessage: `XML content was truncated from ${xml.length.toLocaleString()} to ${finalContent.length.toLocaleString()} characters to fit within the ${limit.toLocaleString()} character limit. The full workbook structure is preserved in the 'structure' field.`
  };
}
