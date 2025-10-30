# Quick Start Guide

Get the Tableau Workbook MCP Server running in 5 minutes.

## Step 1: Install Dependencies

Open Terminal and navigate to the project directory:

```bash
cd /Users/qchriste/Library/CloudStorage/OneDrive-CHGHealthcare/Documents/Development/tableau-workbook-mcp
npm install
```

This installs:
- `@modelcontextprotocol/sdk` - MCP protocol implementation
- `axios` - HTTP client for REST API calls
- `adm-zip` - ZIP file extraction for .twbx files
- `zod` - Input validation
- TypeScript and type definitions

## Step 2: Build the Project

Compile TypeScript to JavaScript:

```bash
npm run build
```

Expected output:
```
> tableau-workbook-mcp-server@1.0.0 build
> tsc

[No errors - compilation successful]
```

Verify the `dist/` directory was created with compiled JavaScript files.

## Step 3: Configure Claude Desktop

1. **Locate your Claude Desktop config file**:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`

2. **Edit the config file** to add both MCP servers:

```json
{
  "mcpServers": {
    "tableau": {
      "command": "npx",
      "args": ["-y", "@tableau/mcp-server@latest"],
      "env": {
        "SERVER": "https://your-tableau-server.com",
        "SITE_NAME": "your_site",
        "PAT_NAME": "your_existing_pat",
        "PAT_VALUE": "your_existing_pat_secret"
      }
    },
    "tableau-workbook": {
      "command": "node",
      "args": [
        "/Users/qchriste/Library/CloudStorage/OneDrive-CHGHealthcare/Documents/Development/tableau-workbook-mcp/dist/index.js"
      ],
      "env": {
        "TWB_SERVER": "https://your-tableau-server.com",
        "TWB_SITE_NAME": "your_site",
        "TWB_PAT_NAME": "your_workbook_pat",
        "TWB_PAT_TOKEN": "your_workbook_pat_secret"
      }
    }
  }
}
```

3. **Replace the placeholder values**:
   - `your-tableau-server.com` → Your actual Tableau Server URL
   - `your_site` → Your Tableau site name (or `""` for default)
   - `your_workbook_pat` → Your PAT name for this MCP server
   - `your_workbook_pat_secret` → Your PAT secret

4. **Save the file**

## Step 4: Restart Claude Desktop

Close and restart the Claude Desktop application to load the new MCP server.

## Step 5: Test the Integration

In Claude Desktop, try this workflow:

```
Me: Can you list Tableau workbooks that contain "Sales" in the name?

Claude: [Uses tableau:list-workbooks to find workbooks]

Me: Can you download the XML for workbook ID [the ID from the list] 
    and tell me what data sources it uses?

Claude: [Uses download_tableau_workbook to get the XML and analyze it]
```

## Verification Checklist

- [ ] `npm install` completed without errors
- [ ] `npm run build` completed without errors
- [ ] `dist/index.js` file exists
- [ ] Claude Desktop config updated with both servers
- [ ] Environment variables configured correctly
- [ ] Claude Desktop restarted
- [ ] Tools appear in Claude Desktop's tool list
- [ ] Test download works successfully

## Common First-Time Issues

### Issue: "Cannot find module '@modelcontextprotocol/sdk'"

**Solution**: Run `npm install` again to ensure all dependencies are installed

---

### Issue: "Missing required environment variables"

**Solution**: Check that all four variables (TWB_SERVER, TWB_SITE_NAME, TWB_PAT_NAME, TWB_PAT_TOKEN) are set in your config

---

### Issue: "Server not appearing in Claude Desktop"

**Solution**: 
1. Verify the path to `dist/index.js` is absolute and correct
2. Check that `npm run build` completed successfully
3. Restart Claude Desktop
4. Check Claude Desktop logs for error messages

---

### Issue: Authentication fails

**Solution**:
1. Create a new Personal Access Token in Tableau
2. Verify the token has ExportXml permissions
3. Update TWB_PAT_TOKEN with the new token secret
4. Restart Claude Desktop

## What to Do Next

Once the server is running:

1. **Explore workbooks**: Use the existing Tableau MCP to browse available workbooks
2. **Download and analyze**: Use this MCP to examine workbook XML structure
3. **Understand connections**: Review data source configurations
4. **Document dashboards**: Extract dashboard layouts and components
5. **Audit calculations**: Examine calculated fields and parameters

## Getting Help

If you encounter issues:

1. Check the main [README.md](README.md) for detailed documentation
2. Review error messages carefully - they include specific suggestions
3. Verify your Tableau permissions with your administrator
4. Check that your PAT hasn't expired (they expire after a set period)

## Advanced Usage

### Development Mode

Watch for file changes and auto-recompile:

```bash
npm run watch
```

In a separate terminal, you can test the server directly:

```bash
node dist/index.js
```

(Note: The server will wait for stdin input as it uses stdio transport)

### Updating the Server

After making code changes:

```bash
npm run build
# Restart Claude Desktop to load changes
```

## Security Reminders

- Never commit your `claude_desktop_config.json` with real credentials
- Store PAT secrets securely (use a password manager)
- Rotate PATs periodically for security
- Use different PATs for different MCP servers if needed
