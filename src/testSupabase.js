import { supabase } from './supabase'

async function testConnection() {
  const { data, error } = await supabase
    .from('test')
    .select('*')

  console.log('Data:', data)
  console.log('Error:', error)
}

testConnection()