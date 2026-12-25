import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://eusvmxgzzfmjeqlzulxo.supabase.co'

const supabaseKey = 'sb_publishable_MpZg0BrKSkwZDw6U-j5kZQ_MJmSADEx'

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)