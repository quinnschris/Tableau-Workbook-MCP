/**
 * Tableau REST API client service
 * 
 * Handles authentication and API interactions with Tableau Server/Cloud
 * using Personal Access Tokens (PAT).
 */

import axios, { AxiosError, AxiosInstance } from "axios";
import { TableauConfig, TableauAuthResponse, ErrorResponse } from "../types.js";
import { TABLEAU_API_VERSION, REQUEST_TIMEOUT } from "../constants.js";

/**
 * Tableau API client class
 * 
 * Manages authentication state and provides methods for interacting
 * with the Tableau REST API.
 */
export class TableauApiClient {
  private config: TableauConfig;
  private authToken: string | null = null;
  private siteId: string | null = null;
  private axiosInstance: AxiosInstance;
  
  constructor(config: TableauConfig) {
    this.config = config;
    
    // Create axios instance with base configuration
    this.axiosInstance = axios.create({
      baseURL: `${this.config.server}/api/${TABLEAU_API_VERSION}`,
      timeout: REQUEST_TIMEOUT,
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json, application/xml, application/octet-stream"
      }
    });
  }
  
  /**
   * Authenticates with Tableau Server using PAT credentials
   * 
   * Uses Personal Access Token (PAT) authentication which is the recommended
   * method for programmatic access to Tableau.
   * 
   * @throws Error if authentication fails with detailed error message
   */
  async authenticate(): Promise<void> {
    try {
      const response = await this.axiosInstance.post("/auth/signin", {
        credentials: {
          personalAccessTokenName: this.config.patName,
          personalAccessTokenSecret: this.config.patToken,
          site: {
            contentUrl: this.config.siteName
          }
        }
      });
      
      const credentials = response.data.credentials;
      this.authToken = credentials.token;
      this.siteId = credentials.site.id;
      
      console.error(`Successfully authenticated to Tableau site: ${this.config.siteName}`);
      
    } catch (error) {
      throw this.handleApiError(error, "Authentication failed");
    }
  }
  
  /**
   * Downloads a workbook from Tableau Server
   * 
   * Retrieves the workbook file (either .twb or .twbx) as a binary buffer.
   * Automatically handles authentication if not already authenticated.
   * 
   * @param workbookId - The LUID of the workbook to download
   * @param includeExtract - Whether to include data extracts (default: false)
   * @returns Object containing the file buffer, content type, and workbook name
   * @throws Error if download fails with detailed error message
   */
  async downloadWorkbook(
    workbookId: string,
    includeExtract: boolean = false
  ): Promise<{ buffer: Buffer; contentType: string; workbookName: string }> {
    // Ensure we're authenticated
    if (!this.authToken || !this.siteId) {
      await this.authenticate();
    }
    
    try {
      const url = `/sites/${this.siteId}/workbooks/${workbookId}/content`;
      const params = includeExtract ? {} : { includeExtract: "false" };
      
      console.error(`Downloading workbook ${workbookId}...`);
      
      const response = await this.axiosInstance.get(url, {
        params,
        headers: {
          "X-Tableau-Auth": this.authToken!
        },
        responseType: "arraybuffer"
      });
      
      // Extract workbook name from Content-Disposition header
      const contentDisposition = response.headers["content-disposition"] || "";
      const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
      const workbookName = filenameMatch ? filenameMatch[1] : "workbook";
      
      const contentType = response.headers["content-type"] || "application/octet-stream";
      const buffer = Buffer.from(response.data);
      
      console.error(`Successfully downloaded workbook: ${workbookName} (${buffer.length} bytes)`);
      
      return {
        buffer,
        contentType,
        workbookName
      };
      
    } catch (error) {
      throw this.handleApiError(error, `Failed to download workbook ${workbookId}`);
    }
  }
  
  /**
   * Signs out from Tableau Server
   * 
   * Invalidates the current authentication token.
   */
  async signOut(): Promise<void> {
    if (!this.authToken) {
      return; // Already signed out
    }
    
    try {
      await this.axiosInstance.post("/auth/signout", {}, {
        headers: {
          "X-Tableau-Auth": this.authToken
        }
      });
      
      this.authToken = null;
      this.siteId = null;
      
      console.error("Successfully signed out from Tableau");
      
    } catch (error) {
      // Ignore signout errors - token may have already expired
      console.error("Error during signout (ignoring):", error);
    }
  }
  
  /**
   * Handles API errors with detailed, actionable error messages
   * 
   * @param error - The error object from axios or other sources
   * @param context - Additional context about what operation failed
   * @returns Error with detailed message for the LLM to interpret
   */
  private handleApiError(error: unknown, context: string): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      // Extract error details from response
      let errorMessage = context;
      let suggestion = "";
      
      if (axiosError.response) {
        const status = axiosError.response.status;
        const data = axiosError.response.data;
        
        switch (status) {
          case 401:
            errorMessage = `${context}: Authentication failed (401 Unauthorized)`;
            suggestion = "Verify that your PAT_NAME and PAT_TOKEN environment variables are correct and that the token has not expired.";
            break;
          
          case 403:
            errorMessage = `${context}: Access forbidden (403 Forbidden)`;
            suggestion = "Verify that your Tableau user account has permission to access this workbook. The user must have ExportXml permission.";
            break;
          
          case 404:
            errorMessage = `${context}: Workbook not found (404 Not Found)`;
            suggestion = "Verify that the workbook ID is correct and that the workbook exists on this Tableau site. Use the existing Tableau MCP tools to search for the correct workbook ID.";
            break;
          
          case 429:
            errorMessage = `${context}: Rate limit exceeded (429 Too Many Requests)`;
            suggestion = "Wait a few minutes before retrying the request.";
            break;
          
          case 500:
          case 502:
          case 503:
          case 504:
            errorMessage = `${context}: Tableau server error (${status})`;
            suggestion = "The Tableau server may be experiencing issues. Try again in a few minutes.";
            break;
          
          default:
            errorMessage = `${context}: HTTP ${status}`;
            if (typeof data === "object" && data !== null && "error" in data) {
              errorMessage += ` - ${(data as any).error}`;
            }
        }
      } else if (axiosError.request) {
        errorMessage = `${context}: No response from Tableau server`;
        suggestion = "Verify that the SERVER environment variable is correct and that the Tableau server is accessible.";
      } else {
        errorMessage = `${context}: ${axiosError.message}`;
      }
      
      const fullMessage = suggestion ? `${errorMessage}\n\nSuggestion: ${suggestion}` : errorMessage;
      return new Error(fullMessage);
    }
    
    // Handle non-axios errors
    if (error instanceof Error) {
      return new Error(`${context}: ${error.message}`);
    }
    
    return new Error(`${context}: Unknown error occurred`);
  }
}

/**
 * Creates a Tableau API client from environment variables
 * 
 * Reads configuration from environment variables and validates that
 * all required values are present.
 * 
 * @throws Error if required environment variables are missing
 */
export function createTableauClient(): TableauApiClient {
  const server = process.env.TWB_SERVER;
  const siteName = process.env.TWB_SITE_NAME;
  const patName = process.env.TWB_PAT_NAME;
  const patToken = process.env.TWB_PAT_TOKEN;
  
  // Validate required environment variables
  const missing: string[] = [];
  if (!server) missing.push("TWB_SERVER");
  if (!siteName) missing.push("TWB_SITE_NAME");
  if (!patName) missing.push("TWB_PAT_NAME");
  if (!patToken) missing.push("TWB_PAT_TOKEN");
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}\n\n` +
      `Please configure the following in your MCP settings:\n` +
      `- TWB_SERVER: Your Tableau Server URL (e.g., https://tableau.example.com)\n` +
      `- TWB_SITE_NAME: Your Tableau site name (use empty string for default site)\n` +
      `- TWB_PAT_NAME: Your Personal Access Token name\n` +
      `- TWB_PAT_TOKEN: Your Personal Access Token secret`
    );
  }
  
  return new TableauApiClient({
    server: server!,
    siteName: siteName!,
    patName: patName!,
    patToken: patToken!
  });
}
