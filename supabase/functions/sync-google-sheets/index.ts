import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { google } from "npm:googleapis";

// Get these from Supabase Secrets
const GOOGLE_SERVICE_ACCOUNT_EMAIL = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL') || '';

// The private key must have literal \n replaced with actual newlines if stored as a single line string.
let GOOGLE_PRIVATE_KEY = Deno.env.get('GOOGLE_PRIVATE_KEY') || '';
// Remove wrapping quotes if they were included from the .env file
GOOGLE_PRIVATE_KEY = GOOGLE_PRIVATE_KEY.replace(/^"|"$/g, '');
if (GOOGLE_PRIVATE_KEY.includes('\\n')) {
  GOOGLE_PRIVATE_KEY = GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n');
}

const SPREADSHEET_ID = Deno.env.get('GOOGLE_SPREADSHEET_ID') || '';
// e.g., 'Sheet1!A:E'
const RANGE = Deno.env.get('GOOGLE_SPREADSHEET_RANGE') || 'Sheet1!A:F';

serve(async (req) => {
  try {
    const payload = await req.json();

    // Check if it's an INSERT trigger
    if (payload.type === 'INSERT' && payload.table === 'finance_transactions') {
      const record = payload.record;

      // Authenticate with Google
      if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY) {
        throw new Error('Missing Google Service Account credentials in environment variables.');
      }

      const auth = new google.auth.JWT(
        GOOGLE_SERVICE_ACCOUNT_EMAIL,
        undefined,
        GOOGLE_PRIVATE_KEY,
        ['https://www.googleapis.com/auth/spreadsheets']
      );

      const sheets = google.sheets({ version: 'v4', auth });

      // Prepare the row data
      // Columns: Date, Category, Amount, Type, Status, Description
      const row = [
        record.transaction_date,
        record.category,
        record.amount,
        record.type,
        record.status,
        record.description || ''
      ];

      // Append to sheet
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: RANGE,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [row],
        },
      });

      return new Response(JSON.stringify({ success: true, message: 'Appended to Google Sheets' }), {
        headers: { "Content-Type": "application/json" },
        status: 200,
      });
    }

    return new Response(JSON.stringify({ success: true, message: 'Ignored payload' }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Error syncing to Google Sheets:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
