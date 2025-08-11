import {
  Error_Type,
  ExecuteOperationInput,
  FunctionInput,
  OperationBase,
  OperationContext,
  OperationOutput,
  OutputValue,
} from '@devrev/typescript-sdk/dist/snap-ins';

import fetch from 'node-fetch';

interface AccountData {
  name: string;
  description?: string;
  domain?: string;
  external_ref?: string;
  owned_by?: string[];
  tier?: string;
  [key: string]: any;
}

interface AccountDataInput {
  accounts: AccountData[];
}

interface CreateAccountsInput {
  account_data_json: string;
}

export class CreateAccounts extends OperationBase {
  constructor(e: FunctionInput) {
    super(e);
  }

  override GetContext(): OperationContext {
    return super.GetContext();
  }

  private tryFixAndParseJSON(input: string): AccountDataInput | null {
    try {
      return JSON.parse(input);
    } catch (_) {
      try {
        let fixed = input.trim();
        fixed = fixed.replace(/'/g, '"');
        fixed = fixed.replace(/,\s*}/g, '}');
        fixed = fixed.replace(/,\s*]/g, ']');
        const parsed = JSON.parse(fixed);
        return parsed;
      } catch {
        return null;
      }
    }
  }

  async run(
    context: OperationContext,
    input: ExecuteOperationInput,
    _resources: any
  ): Promise<OperationOutput> {
    try {
      const inputData = input.data as CreateAccountsInput;
      const accountData = this.tryFixAndParseJSON(inputData.account_data_json);

      console.log('Received account data JSON:', inputData.account_data_json);

      if (!accountData || !accountData.accounts || !Array.isArray(accountData.accounts)) {
        return OperationOutput.fromJSON({
          error: {
            message:
              '❌ Invalid JSON format for account_data_json. Expected an object with "accounts" array. Try something like {"accounts": [{"name": "Company Name", "description": "Description", "domain": "example.com"}]}.',
            type: Error_Type.InvalidRequest,
          },
        });
      }

      const results = [];
      const errors: string[] = [];

      for (const [index, account] of accountData.accounts.entries()) {
        try {
          console.log(`Creating account ${index + 1}:`, account);

          if (!account.name) {
            errors.push(`Account ${index + 1}: Name is required`);
            continue;
          }

          const accountPayload: any = {
            display_name: account.name,
            description: account.description || '',
            domains: account.domain ? [account.domain] : [],
          };

          if (account.external_ref) {
            accountPayload.external_ref = account.external_ref;
          }

          if (account.owned_by && Array.isArray(account.owned_by)) {
            accountPayload.owned_by = account.owned_by;
          }

          if (account.tier) {
            accountPayload.tier = account.tier;
          }

          console.log('Calling DevRev API with payload:', JSON.stringify(accountPayload, null, 2));

          const response = await fetch('https://api.devrev.ai/accounts.create', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${context.secrets.access_token}`,
            },
            body: JSON.stringify(accountPayload),
          });

          const data = (await response.json()) as {
            account?: { id?: string; display_id?: string };
            error?: { message?: string }
          };

          console.log('DevRev API response:', JSON.stringify(data, null, 2));

          if (!response.ok) {
            const errorMessage = data?.error?.message || `HTTP ${response.status}: ${response.statusText}`;

            results.push({
              index: index + 1,
              input: account,
              success: false,
              error: errorMessage,
              message: `Failed to create account: ${account.name}`,
            });

            errors.push(`Account ${index + 1} (${account.name}): ${errorMessage}`);
          } else {
            results.push({
              index: index + 1,
              input: account,
              success: true,
              account_id: data.account?.id,
              display_id: data.account?.display_id,
              message: `Successfully created account: ${account.name}`,
            });

            console.log(`Successfully created account: ${account.name} (ID: ${data.account?.id})`);
          }

        } catch (accountError: any) {
          console.error(`Error creating account ${index + 1}:`, accountError);

          const errorMessage = accountError.message || 'Unknown error';

          results.push({
            index: index + 1,
            input: account,
            success: false,
            error: errorMessage,
            message: `Failed to create account: ${account.name}`,
          });

          errors.push(`Account ${index + 1} (${account.name}): ${errorMessage}`);
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;

      const summary: any = {
        total_accounts: accountData.accounts.length,
        successful_creations: successCount,
        failed_creations: failureCount,
        results: results,
      };

      if (errors.length > 0) {
        summary.errors = errors;
      }

      return OperationOutput.fromJSON({
        output: {
          values: [{
            result: JSON.stringify(summary, null, 2)
          }],
        } as OutputValue,
      });

    } catch (error: any) {
      console.error('Unexpected error during account creation:', error);

      return OperationOutput.fromJSON({
        error: {
          message: `Unexpected error during account creation: ${error.message || error}`,
          type: Error_Type.Unknown,
        },
      });
    }
  }
} 