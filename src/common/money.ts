/**
 * All amounts in the API are integers in kuruş (1 TRY = 100 kuruş) to avoid
 * floating point rounding errors. 15000.50 TRY is sent as 1500050.
 */
export const MONEY_DESCRIPTION = 'Amount in kuruş (integer). 15.000,50 TL = 1500050';
