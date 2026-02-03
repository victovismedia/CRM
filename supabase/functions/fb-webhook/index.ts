
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// Declare Deno to avoid TypeScript errors in non-Deno environments
declare const Deno: any;

// CRITICAL STEP:
// You must go to your Supabase Dashboard > Edge Functions > fb-webhook
// and DISABLE "Enforce JWT Verification". 

const VERIFY_TOKEN = "mtm-crm-lead-verify-token-2025"

serve(async (req) => {
  try {
    const url = new URL(req.url)

    // --- 1. FACEBOOK VERIFICATION HANDSHAKE (GET) ---
    if (req.method === 'GET') {
      const mode = url.searchParams.get('hub.mode')
      const token = url.searchParams.get('hub.verify_token')
      const challenge = url.searchParams.get('hub.challenge')

      console.log(`[Webhook] GET Request: mode=${mode}, token=${token}`)

      if (mode === 'subscribe' && token === VERIFY_TOKEN) {
        console.log('[Webhook] Verifying...')
        return new Response(challenge, { 
          status: 200,
          headers: { 'Content-Type': 'text/plain' } 
        })
      }
      
      return new Response('Forbidden', { status: 403 })
    }

    // --- 2. HANDLE INCOMING LEADS (POST) ---
    if (req.method === 'POST') {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')
      const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

      if (!supabaseUrl || !supabaseKey) {
        return new Response('Server Config Error', { status: 500 })
      }

      const supabaseAdmin = createClient(supabaseUrl, supabaseKey)
      const body = await req.json()

      // --- FETCH PAGE ACCESS TOKEN FROM DB ---
      // This allows the admin to update the token in the UI without redeploying code.
      // We look for the first row in app_settings.
      let FB_ACCESS_TOKEN = Deno.env.get('FB_PAGE_ACCESS_TOKEN'); // Fallback
      
      try {
        const { data: settings } = await supabaseAdmin
            .from('app_settings')
            .select('fb_page_access_token')
            .limit(1)
            .single();
        
        if (settings && settings.fb_page_access_token) {
            FB_ACCESS_TOKEN = settings.fb_page_access_token;
            console.log('[Webhook] Using Access Token from Database.');
        } else {
            console.log('[Webhook] No DB token found, checking Env Var.');
        }
      } catch (e) {
        console.error('Error fetching settings:', e);
      }


      if (body.entry) {
        for (const entry of body.entry) {
          if (entry.changes) {
            for (const change of entry.changes) {
              if (change.field === 'leadgen') {
                const leadgenId = change.value.leadgen_id
                console.log(`[Webhook] Processing Lead ID: ${leadgenId}`)
                
                if (!FB_ACCESS_TOKEN) {
                    console.error('Missing FB_PAGE_ACCESS_TOKEN (Check Settings Page or Env Vars)')
                    continue
                }

                // A. Fetch Lead Details from Facebook Graph API
                const fbUrl = `https://graph.facebook.com/v19.0/${leadgenId}?access_token=${FB_ACCESS_TOKEN}`
                const fbRes = await fetch(fbUrl)
                
                if (!fbRes.ok) {
                  console.error('FB API Error:', await fbRes.text())
                  continue
                }

                const leadData = await fbRes.json()
                
                // B. LOGGING FOR DEBUGGING
                const availableFields = leadData.field_data?.map((f: any) => f.name) || []
                console.log('[Webhook] Fields received from Facebook:', JSON.stringify(availableFields))

                // C. Map Fields
                const getField = (name: string) => leadData.field_data?.find((f: any) => f.name === name)?.values[0]

                // Mapping logic
                const newLead = {
                  name: getField('full_name') || getField('name') || getField('your_name') || 'Facebook Lead',
                  email: getField('email') || getField('work_email') || getField('your_email'),
                  phone: getField('phone_number') || getField('phone') || getField('contact_number'),
                  location: getField('city') || getField('location') || getField('street_address'),
                  source: 'Facebook Lead Ads',
                  status: 'New',
                  priority: 'High',
                  created_at: new Date().toISOString(),
                  activity_log: [{
                    id: crypto.randomUUID(),
                    type: 'info',
                    title: 'Lead Imported from Facebook',
                    date: new Date().toISOString(),
                    description: `Form ID: ${change.value.form_id}. Fields found: ${availableFields.join(', ')}`
                  }]
                }

                const { error } = await supabaseAdmin.from('leads').insert(newLead)
                
                if (error) console.error('Supabase Insert Error:', error)
                else console.log(`[Webhook] Success! Saved lead: ${newLead.name}`)
              }
            }
          }
        }
      }

      return new Response('OK', { status: 200 })
    }

    return new Response('Method Not Allowed', { status: 405 })

  } catch (err: any) {
    console.error(err)
    return new Response('Internal Server Error', { status: 500 })
  }
})
