import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { JWT } from "npm:google-auth-library";

// CORS headers
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

serve(async (req) => {
  // Handle CORS options request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { categoryName } = await req.json();

    if (!categoryName) {
      throw new Error('Category name is required');
    }

    if (!GOOGLE_SERVICE_ACCOUNT_EMAIL || !GOOGLE_PRIVATE_KEY || !SPREADSHEET_ID) {
      throw new Error('Missing Google Service Account credentials or Spreadsheet ID in environment variables.');
    }

    // Authenticate with Google using only the auth library (much smaller bundle)
    const client = new JWT({
      email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: GOOGLE_PRIVATE_KEY,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const accessTokenRes = await client.getAccessToken();
    const token = accessTokenRes.token;

    if (!token) {
      throw new Error('Failed to generate Google API access token.');
    }

    // Fetch spreadsheet details to get current sheets (tabs)
    const getRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!getRes.ok) {
      const errorText = await getRes.text();
      throw new Error(`Failed to fetch spreadsheet: ${errorText}`);
    }

    const data = await getRes.json();
    const existingSheets = data.sheets || [];
    
    // Check if a sheet with the category name already exists
    const matchingSheet = existingSheets.find(
      (s: any) => s.properties?.title?.toLowerCase() === categoryName.toLowerCase()
    );

    let gid = matchingSheet?.properties?.sheetId;

    if (gid === undefined) {
      // The sheet doesn't exist, so create a new one via native fetch
      const addRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`, {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: {
                  title: categoryName,
                  gridProperties: {
                    rowCount: 1000,
                    columnCount: 26
                  }
                }
              }
            }
          ]
        })
      });
      
      if (!addRes.ok) {
        const errorText = await addRes.text();
        throw new Error(`Failed to create new sheet tab: ${errorText}`);
      }

      const addData = await addRes.json();
      const newSheetProps = addData.replies?.[0]?.addSheet?.properties;
      gid = newSheetProps?.sheetId;

      if (gid === undefined) {
        throw new Error('Failed to retrieve sheet ID for the newly created tab.');
      }
    }

    return new Response(JSON.stringify({ success: true, gid, categoryName }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Error managing Google Sheet tabs:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
