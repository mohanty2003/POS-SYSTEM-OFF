import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vlndxorcgqyfkqwnyftj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsbmR4b3JjZ3F5ZmtxdG55ZnRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQxMTY3MjAsImV4cCI6MjA0OTY5MjcyMH0.LVkc2jUPwFpGhSaRczDtrYGT4pEKvMOsKqxQlGumx9o';

const supabase = createClient(supabaseUrl, supabaseKey);

async function updatePaymentMethod() {
  console.log('Updating payment_method from "digital" to "upi"...');
  
  const { data, error, count } = await supabase
    .from('sales')
    .update({ payment_method: 'upi' })
    .eq('payment_method', 'digital')
    .select();

  if (error) {
    console.error('Error updating records:', error);
  } else {
    console.log(`Successfully updated ${data?.length || 0} records from "digital" to "upi"`);
  }
}

updatePaymentMethod();
