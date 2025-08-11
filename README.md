# Account Creator Snap-in

This DevRev snap-in creates accounts from JSON data. It parses JSON input containing account information and creates the corresponding accounts in your DevRev organization.

## Features

- 📊 **JSON Parsing**: Accepts JSON data with account information
- 🏢 **Bulk Account Creation**: Creates multiple accounts in a single operation
- ✅ **Validation**: Validates required fields and provides detailed error messages
- 📋 **Detailed Results**: Returns comprehensive results including success/failure status for each account
- 🔒 **Error Handling**: Robust error handling with detailed feedback

## Input Format

The snap-in expects a JSON string with the following structure:

```json
{
  "accounts": [
    {
      "name": "Acme Corporation",
      "description": "Technology company specializing in enterprise solutions",
      "domain": "acme.com",
      "external_ref": "EXT-001",
      "tier": "enterprise"
    },
    {
      "name": "Beta Industries",
      "description": "Manufacturing company",
      "domain": "beta-industries.com",
      "tier": "mid-market"
    }
  ]
}
```

### Account Fields

- **name** (required): Display name for the account
- **description** (optional): Description of the account
- **domain** (optional): Primary domain associated with the account
- **external_ref** (optional): External reference ID
- **owned_by** (optional): Array of owner IDs
- **tier** (optional): Account tier (e.g., "enterprise", "mid-market", "small-business")

## Output

The snap-in returns a detailed JSON response with:

- Total number of accounts processed
- Number of successful creations
- Number of failed creations
- Detailed results for each account including DevRev account IDs
- Error messages for failed account creations

## Example Usage

1. **Navigate to Operations** in your DevRev workspace
2. **Find the "Create Accounts from JSON"** operation
3. **Paste your JSON data** into the Account Data field
4. **Execute** the operation
5. **Review the results** which will show success/failure for each account

## Installation

To install this snap-in in your DevRev organization:

```bash
# Authenticate with DevRev
devrev profiles authenticate --org <your-org> --usr <your-email>

# Create snap-in package
devrev snap_in_package create-one --slug account-creator | jq .

# Create snap-in version
devrev snap_in_version create-one --path ./

# Create and activate snap-in
devrev snap_in draft | jq .
devrev snap_in activate <snap-in-id>
```

## Development

To run locally for testing:

```bash
cd code
npm install
npm run dev
```

The server will start on port 3000 with endpoints:
- `POST /snapin_hook` - Main snap-in endpoint
- `GET /health` - Health check endpoint

## Error Handling

The snap-in provides comprehensive error handling:

- **JSON Parsing Errors**: Invalid JSON format
- **Validation Errors**: Missing required fields
- **API Errors**: DevRev API issues
- **Individual Account Errors**: Continues processing even if some accounts fail

## Security

- Uses DevRev service account credentials
- No sensitive data is logged
- Follows DevRev security best practices