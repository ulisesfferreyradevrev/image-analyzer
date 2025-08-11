import { run } from './functions/operation_handler';

export type FunctionFactoryType = 'operation_handler';

export const FunctionFactory = {
  operation_handler: run,
};

export const ALL_FUNCTIONS: FunctionFactoryType[] = ['operation_handler'];
