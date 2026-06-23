const BKASH_BASE_URL = process.env.BKASH_SANDBOX_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';

interface BkashTokenResponse {
  id_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  statusCode: string;
  statusMessage: string;
}

interface BkashPaymentCreateResponse {
  paymentID: string;
  bkashURL: string;
  callbackURL: string;
  successCallbackURL: string;
  failureCallbackURL: string;
  cancelledCallbackURL: string;
  amount: string;
  intent: string;
  currency: string;
  paymentCreateTime: string;
  transactionStatus: string;
  merchantInvoiceNumber: string;
  statusCode: string;
  statusMessage: string;
}

interface BkashPaymentExecuteResponse {
  paymentID: string;
  trxID: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  intent: string;
  paymentExecuteTime: string;
  merchantInvoiceNumber: string;
  customerMsisdn: string;
  statusCode: string;
  statusMessage: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getBkashToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const response = await fetch(`${BKASH_BASE_URL}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: process.env.BKASH_USERNAME || '',
      password: process.env.BKASH_PASSWORD || '',
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY || '',
      app_secret: process.env.BKASH_APP_SECRET || '',
    }),
  });

  const data: BkashTokenResponse = await response.json();

  if (data.statusCode === '0000') {
    cachedToken = {
      token: data.id_token,
      expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    };
    return data.id_token;
  }

  throw new Error(`bKash token grant failed: ${data.statusMessage}`);
}

export async function createBkashPayment(
  amount: number,
  invoiceNumber: string,
  callbackURL: string
): Promise<BkashPaymentCreateResponse> {
  const token = await getBkashToken();

  const response = await fetch(`${BKASH_BASE_URL}/tokenized/checkout/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: token,
      'X-APP-Key': process.env.BKASH_APP_KEY || '',
    },
    body: JSON.stringify({
      mode: '0011',
      payerReference: invoiceNumber,
      callbackURL,
      amount: amount.toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: invoiceNumber,
    }),
  });

  return response.json();
}

export async function executeBkashPayment(paymentID: string): Promise<BkashPaymentExecuteResponse> {
  const token = await getBkashToken();

  const response = await fetch(`${BKASH_BASE_URL}/tokenized/checkout/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: token,
      'X-APP-Key': process.env.BKASH_APP_KEY || '',
    },
    body: JSON.stringify({ paymentID }),
  });

  return response.json();
}
