# Usage Examples

Real-world examples of using the Tableau Workbook MCP Server with Claude.

## Example 1: Analyzing Workbook Data Sources

### Scenario
You want to understand what data sources a workbook connects to and how they're configured.

### Workflow

**Step 1: Find the workbook**
```
User: Can you find workbooks named "Regional Sales Analysis"?

Claude: [Uses tableau:list-workbooks with filter name:eq:Regional Sales Analysis]

Claude: I found the "Regional Sales Analysis" workbook with ID: 
        abc123-def456-789012-345678
```

**Step 2: Download and analyze**
```
User: Download that workbook and tell me what data sources it uses

Claude: [Uses download_tableau_workbook with workbook_id="abc123-..."]

Claude: The Regional Sales Analysis workbook connects to 3 data sources:
        1. Snowflake production database (server: prod.snowflake.com)
           - Database: SALES_DW
           - Authentication: Database username/password
        
        2. Excel file (local connection)
           - Class: excel-direct
        
        3. Google Sheets connector
           - Authentication: OAuth
```

---

## Example 2: Understanding Dashboard Structure

### Scenario
You need to document the structure of a complex dashboard for a presentation.

### Workflow

```
User: I need to understand the layout of the "Executive Dashboard" workbook. 
      Can you download it and explain the dashboard structure?

Claude: [Uses tableau:search-content to find the workbook]
Claude: [Uses download_tableau_workbook with parse_dashboards=true]

Claude: The Executive Dashboard contains 2 dashboards:

Dashboard 1: "Overview"
- Contains 4 zones:
  - Zone 1: KPI Summary (type: container)
  - Zone 2: Sales Trend (type: worksheet)
  - Zone 3: Regional Map (type: worksheet)
  - Zone 4: Category Breakdown (type: worksheet)

Dashboard 2: "Detailed Analysis"
- Contains 6 zones with drill-down worksheets...
```

---

## Example 3: Auditing Workbook Connections

### Scenario
Security audit requires documenting all database connections in production workbooks.

### Workflow

```
User: I need to audit all database connections in our "Customer Analytics" workbook

Claude: [Uses download_tableau_workbook with parse_connections=true]

Claude: Here's the connection audit for Customer Analytics:

Connection Security Analysis:
1. Primary Data Warehouse
   - Server: analytics-prod.snowflake.com:443
   - Database: CUSTOMER_DATA
   - Auth Type: Username/Password (embedded)
   - ⚠️ Recommendation: Consider migrating to OAuth for better security

2. CRM Integration
   - Server: salesforce.com
   - Auth Type: OAuth
   - ✓ Using secure OAuth authentication

3. Marketing Database
   - Server: mysql-marketing.internal:3306
   - Database: CAMPAIGNS
   - Auth Type: SSO
   - ✓ Using enterprise SSO
```

---

## Example 4: Extracting Calculated Fields

### Scenario
You want to document all calculated fields in a workbook for knowledge transfer.

### Workflow

```
User: Download the "Profitability Model" workbook and extract all 
      calculated fields with their formulas

Claude: [Uses download_tableau_workbook to get XML]
Claude: [Parses XML to find all calculation elements]

Claude: I found 12 calculated fields in the Profitability Model:

1. Profit Margin
   Formula: SUM([Sales] - [Cost]) / SUM([Sales])
   
2. Year-over-Year Growth
   Formula: (SUM([Sales]) - LOOKUP(SUM([Sales]), -1)) / LOOKUP(SUM([Sales]), -1)
   
3. Customer Lifetime Value
   Formula: SUM([Revenue]) / COUNTD([Customer ID])

[... continues for all calculated fields ...]
```

---

## Example 5: Performance Optimization Analysis

### Scenario
A workbook is slow and you need to understand why.

### Workflow

```
User: Our "Sales Performance" workbook is really slow. Can you analyze 
      it and suggest performance improvements?

Claude: [Uses download_tableau_workbook with include_extract=false]
Claude: [Analyzes XML for performance issues]

Claude: I've analyzed the Sales Performance workbook. Here are the 
        performance issues I found:

⚠️ Performance Concerns:

1. Multiple data sources (8 total)
   - Consider consolidating into a single data source
   - Blending across sources impacts performance

2. Complex calculations in dashboards
   - Found 15 table calculations in high-traffic dashboards
   - Consider moving calculations to data source level

3. Connection configuration
   - Using live connections to remote servers
   - Recommendation: Create extracts for better performance

4. Dashboard complexity
   - Main dashboard has 12 worksheets
   - Consider splitting into multiple focused dashboards

Suggested optimizations:
1. Create an extract from your Snowflake connection
2. Move the "Profit Ratio" calculation to the data source
3. Reduce the number of worksheets on the main dashboard
4. Use dashboard actions instead of complex filters
```

---

## Example 6: Migrating Workbooks

### Scenario
You're migrating workbooks to a new environment and need to understand dependencies.

### Workflow

```
User: I need to migrate "Q4 Analysis" to our new Tableau Cloud instance. 
      What connections will I need to reconfigure?

Claude: [Uses download_tableau_workbook]
Claude: [Analyzes connection dependencies]

Claude: For migrating Q4 Analysis to Tableau Cloud, you'll need to reconfigure:

🔌 Database Connections Required:
1. Snowflake Production Warehouse
   - Current: on-prem.snowflake.company.com
   - New: cloud-instance.snowflake.com
   - Auth: Will need new OAuth connection

2. Internal MySQL Database  
   - Current: mysql-internal.company.local:3306
   - ⚠️ Issue: Internal server not accessible from Cloud
   - Solution: Create extract or migrate database to cloud-accessible location

📁 File-Based Connections:
- Excel: "SalesTargets.xlsx"
  - Currently embedded in .twbx
  - Will remain functional after migration

🔑 Authentication Updates Needed:
- Snowflake: Reconfigure OAuth
- MySQL: Consider switching to extract
```

---

## Example 7: Comparing Workbook Versions

### Scenario
You have two versions of a workbook and want to understand what changed.

### Workflow

```
User: Can you compare the current "Monthly Report" workbook with the 
      version from last month to see what changed?

Claude: I'll need to download both versions. Do you have the workbook 
        revision number for last month's version, or should I get the 
        current version first?

User: Just get the current version for now

Claude: [Uses download_tableau_workbook for current version]

Claude: I've downloaded the current version. Here's what I can tell you:

Current Version Structure:
- 5 dashboards
- 18 worksheets  
- 3 data sources
- 8 parameters

If you have access to revision history, you could use the existing 
Tableau MCP to get the revision list, then I can help compare specific versions.
```

---

## Example 8: Documenting Parameter Usage

### Scenario
Creating documentation for a workbook with many parameters.

### Workflow

```
User: Download the "Interactive Sales Report" and document all its parameters

Claude: [Uses download_tableau_workbook]
Claude: [Parses XML for parameter definitions]

Claude: The Interactive Sales Report uses 6 parameters:

📊 Date Range Parameters:
1. Start Date
   - Type: Date
   - Current Value: 2024-01-01
   - Allowable: All dates
   
2. End Date
   - Type: Date  
   - Current Value: 2024-12-31
   - Allowable: All dates

🎯 Filter Parameters:
3. Region
   - Type: String (list)
   - Current Value: All
   - Allowable: North, South, East, West, All
   
4. Product Category
   - Type: String (list)
   - Current Value: All
   - Allowable: [15 categories listed]

💰 Threshold Parameters:
5. Minimum Sales
   - Type: Integer
   - Current Value: 10000
   - Range: 0 to 1000000
   
6. Top N Customers
   - Type: Integer
   - Current Value: 10
   - Range: 1 to 100
```

---

## Example 9: Quick Structure Check

### Scenario
You just want to know basic information about a workbook without deep analysis.

### Workflow

```
User: What's in the "Marketing Metrics" workbook?

Claude: [Uses download_tableau_workbook with parse_connections=true, 
         parse_dashboards=true]

Claude: The Marketing Metrics workbook contains:

📊 Content:
- 3 dashboards
- 12 worksheets
- 2 data sources

🔌 Data Sources:
- Google Analytics (OAuth connection)
- Marketing Database (Snowflake)

📈 Dashboards:
- Campaign Performance
- Channel Analysis  
- ROI Dashboard

Would you like me to analyze any specific aspect in more detail?
```

---

## Example 10: Troubleshooting Connection Issues

### Scenario
A workbook won't refresh and you need to diagnose connection problems.

### Workflow

```
User: The "Daily Sales" workbook isn't refreshing. Can you check its connections?

Claude: [Uses download_tableau_workbook with parse_connections=true]

Claude: I've examined the Daily Sales workbook connections. I found a potential issue:

❌ Problem Identified:
Connection to "sales-db.company.local:3306"
- Server: sales-db.company.local (internal hostname)
- Port: 3306 (MySQL default)
- Auth: Username/password (embedded)

🔍 Diagnosis:
This connection uses an internal hostname that may not be resolvable 
from Tableau Cloud, or the database server may be behind a firewall.

💡 Solutions:
1. Check if the database server is accessible from your Tableau Server
2. Verify firewall rules allow connections on port 3306
3. Test the connection manually from Tableau Desktop
4. Consider creating an extract if live connection isn't critical
5. Update to use a fully qualified domain name instead of .local

Would you like me to check the other connections or analyze the extract settings?
```

---

## Tips for Effective Usage

### 1. Always Start with Search
Use the existing Tableau MCP to find workbooks before downloading:
- `tableau:list-workbooks` - Browse all workbooks
- `tableau:search-content` - Search by keywords

### 2. Use Parsing Options Strategically
- Enable `parse_connections` when investigating data source issues
- Enable `parse_dashboards` when documenting workbook structure  
- Disable both for fastest downloads when you only need raw XML

### 3. Handle Large Workbooks
- Set `include_extract: false` (default) for workbooks with large data extracts
- Be patient - downloads can take 30-60 seconds for large files
- XML will be truncated at 25,000 characters, but structure parsing provides overview

### 4. Combine with Other Tableau Tools
This MCP complements (doesn't replace) the existing Tableau MCP:
- Use `tableau:query-datasource` for data queries
- Use `tableau:get-view-image` for visual previews
- Use this server for structural analysis and documentation

### 5. Leverage Claude's Analysis
After downloading, ask Claude to:
- Identify optimization opportunities
- Document complex calculations
- Generate migration plans
- Create architecture diagrams
- Audit security configurations

## Next Steps

- Read the main [README.md](README.md) for complete documentation
- Review [CHANGELOG.md](CHANGELOG.md) for version history
- Check error messages carefully - they contain specific guidance
- Experiment with different parsing options for your use cases
