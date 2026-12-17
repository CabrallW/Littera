import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Sem isso, no celular a sessão fica só em memória e o usuário
    // precisa logar de novo toda vez que abre o app.
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Só na web o link do e-mail traz o token na URL
    detectSessionInUrl: Platform.OS === 'web',
  },
});