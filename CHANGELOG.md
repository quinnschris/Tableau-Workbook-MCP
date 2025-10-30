# Changelog

All notable changes to the Tableau Workbook MCP Server will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-10-30

### Added
- Initial release of Tableau Workbook MCP Server
- Download workbooks from Tableau Server/Cloud via REST API
- Support for both .twb (XML) and .twbx (packaged) formats
- Automatic XML extraction from workbook files
- Optional parsing of connection information from workbooks
- Optional parsing of dashboard structure from workbooks
- Comprehensive error handling with actionable error messages
- Automatic XML truncation to respect LLM context windows (25,000 characters)
- Personal Access Token (PAT) authentication
- Separate configuration from existing Tableau MCP server
- TypeScript implementation with strict type checking
- Zod schema validation for all inputs
- Detailed documentation and usage examples
- Support for excluding extracts to improve download performance
- Integration with existing Tableau MCP for workbook discovery

### Security
- Secure PAT-based authentication
- No credential storage in code or logs
- HTTPS-only communication with Tableau Server
- Token invalidation after each request

### Performance
- Configurable extract inclusion for faster downloads
- Optional parsing to reduce processing overhead
- 5-minute timeout for large workbooks
- Efficient binary file handling

### Documentation
- Comprehensive README with installation instructions
- Example Claude Desktop configuration
- Detailed tool documentation with use cases
- Error handling guide with troubleshooting steps
- Integration guide with existing Tableau MCP

## [Unreleased]

### Planned Features
- Batch workbook downloads
- Workbook comparison functionality
- Extended structure parsing (parameters, calculated fields)
- Caching for frequently accessed workbooks
- Progress reporting for large downloads
- Support for workbook revisions
- Metadata-only mode for quick structure queries
