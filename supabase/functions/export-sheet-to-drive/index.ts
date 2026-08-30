import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { JWT } from "npm:google-auth-library";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

// CORS headers
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GOOGLE_SERVICE_ACCOUNT_EMAIL = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_EMAIL') || '';
let GOOGLE_PRIVATE_KEY = Deno.env.get('GOOGLE_PRIVATE_KEY') || '';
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
    const { gid, format, categoryName } = await req.json();

    if (!gid || !format || !categoryName) {
      throw new Error('gid, format, and categoryName are required');
    }

    // Initialize Supabase Client to upload file and insert DB record
    const authHeader = req.headers.get('Authorization')!;
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // 1. Get Google Token
    const client = new JWT({
      email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: GOOGLE_PRIVATE_KEY,
      scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    });

    const accessTokenRes = await client.getAccessToken();
    const token = accessTokenRes.token;

    if (!token) {
      throw new Error('Failed to generate Google API access token.');
    }

    // 2. Fetch the export file from Google
    // format can be 'pdf' or 'xlsx'
    const exportUrl = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=${format}&gid=${gid}`;
    
    const fileRes = await fetch(exportUrl, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!fileRes.ok) {
      const errorText = await fileRes.text();
      throw new Error(`Failed to download spreadsheet: ${errorText}`);
    }

    const fileBuffer = await fileRes.arrayBuffer();

    // 3. Upload to Supabase Storage
    const supabaseToken = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(supabaseToken);
    if (!user) {
      throw new Error('Not authenticated with Supabase');
    }

    const ext = format === 'pdf' ? 'pdf' : 'xlsx';
    const mimeType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    // Generate a unique filename
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `${categoryName}_Export_${dateStr}_${Math.random().toString(36).substring(7)}.${ext}`;
    const storagePath = `${user.id}/${fileName}`;
    const displayName = `${categoryName} Export - ${dateStr}.${ext}`;

    const { data: storageData, error: storageError } = await supabase.storage
      .from('church_drive')
      .upload(storagePath, fileBuffer, {
        contentType: mimeType,
      });

    if (storageError) {
      throw new Error(`Storage upload error: ${storageError.message}`);
    }

    // 4. Create record in drive_items table
    const { error: dbError } = await supabase.from('drive_items').insert({
      name: displayName,
      item_type: 'file',
      parent_id: null, // Save to root folder
      storage_path: storageData.path,
      size_bytes: fileBuffer.byteLength,
      mime_type: mimeType,
      created_by: user.id
    });

    if (dbError) {
      throw new Error(`Database insert error: ${dbError.message}`);
    }

    return new Response(JSON.stringify({ success: true, message: 'File saved to Drive successfully!' }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: any) {
    console.error("Error exporting sheet to drive:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  }
});
