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
}

interface CreateAccountsInput {
  account_data_json: string;
}

export class CreateAccounts extends OperationBase {
  constructor(e: FunctionInput) {
    super(e);
  }

  async run(
    context: OperationContext,
    input: ExecuteOperationInput,
    _resources: any
  ): Promise<OperationOutput> {
    try {
      const inputData = input.data as CreateAccountsInput;
      
      let accounts: AccountData[];
      try {
        const parsed = JSON.parse(inputData.account_data_json);
        accounts = parsed.accounts || [];
      } catch (_) {
        return OperationOutput.fromJSON({
          error: {
            message: '❌ Invalid JSON format',
            type: Error_Type.InvalidRequest,
          },
        });
      }

      const results: any[] = [];

      for (const [index, account] of accounts.entries()) {
        try {
          if (!account.name) {
            results.push({
              index: index + 1,
              success: false,
              error: 'Name is required',
            });
            continue;
          }

          // Minimal payload - only name, description, domain
          const payload = {
            display_name: account.name,
            description: account.description || '',
            domains: account.domain ? [account.domain] : [],
          };

          const response = await fetch('https://api.devrev.ai/accounts.create', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${context.secrets.access_token}`,
            },
            body: JSON.stringify(payload),
          });

          const data = await response.json() as any;

          if (response.ok) {
            results.push({
              index: index + 1,
              success: true,
              account_id: data.account?.id,
            });
          } else {
            results.push({
              index: index + 1,
              success: false,
              error: data?.error?.message || `HTTP ${response.status}`,
            });
          }

        } catch (error: any) {
          results.push({
            index: index + 1,
            success: false,
            error: error.message,
          });
        }
      }

      const summary = {
        total: accounts.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        results,
      };

      return OperationOutput.fromJSON({
        output: {
          values: [{
            result: JSON.stringify(summary, null, 2)
          }],
        } as OutputValue,
      });

    } catch (error: any) {
      return OperationOutput.fromJSON({
        error: {
          message: `Error: ${error.message}`,
          type: Error_Type.Unknown,
        },
      });
    }
  }
} 