import { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { StatusPerfil } from '../lib/types';

const COLORS = {
  primary: '#1E3A8A',
  white: '#FFFFFF',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  danger: '#EF4444',
};

async function buscarStatus(): Promise<StatusPerfil | null> {
  const { data: sess } = await supabase.auth.getSession();
  const uid = sess.session?.user.id;
  if (!uid) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', uid)
    .single();

  if (error) {
    console.error('Erro ao buscar status:', error);
    return null;
  }
  return data.status as StatusPerfil;
}

export default function AguardandoAprovacaoScreen() {
  const [status, setStatus] = useState<StatusPerfil>('pendente');
  const [verificando, setVerificando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    buscarStatus().then((s) => s && setStatus(s));
  }, []);

  async function verificar() {
    setVerificando(true);
    setMensagem('');
    const s = await buscarStatus();

    if (s === 'ativo') {
      // Renova a sessão: o _layout recarrega o perfil e redireciona para a área do bibliotecário
      await supabase.auth.refreshSession();
    } else if (s) {
      setStatus(s);
      if (s === 'pendente') setMensagem('Ainda aguardando aprovação.');
    } else {
      setMensagem('Não foi possível verificar agora. Tente novamente.');
    }
    setVerificando(false);
  }

  async function sair() {
    await supabase.auth.signOut();
  }

  const rejeitado = status === 'rejeitado';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={[styles.icone, rejeitado && { backgroundColor: '#FEE2E2' }]}>
            <Feather
              name={rejeitado ? 'x-circle' : 'clock'}
              size={32}
              color={rejeitado ? COLORS.danger : COLORS.primary}
            />
          </View>

          <Text style={styles.titulo}>
            {rejeitado ? 'Solicitação não aprovada' : 'Aguardando aprovação'}
          </Text>
          <Text style={styles.texto}>
            {rejeitado
              ? 'Seu pedido de acesso como bibliotecário não foi aprovado. Fale com a biblioteca da escola.'
              : 'Seu e-mail foi confirmado. Falta um bibliotecário aprovar seu acesso. Você poderá entrar assim que isso acontecer.'}
          </Text>

          {mensagem ? <Text style={styles.mensagem}>{mensagem}</Text> : null}

          {!rejeitado && (
            <TouchableOpacity
              style={[styles.botao, verificando && { opacity: 0.7 }]}
              onPress={verificar}
              disabled={verificando}
              activeOpacity={0.85}
            >
              {verificando ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.botaoTexto}>Verificar aprovação</Text>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.botaoSecundario} onPress={sair} activeOpacity={0.7}>
            <Text style={styles.botaoSecundarioTexto}>Sair</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.primary },
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  icone: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#E0E7FF',
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 16,
  },
  titulo: {
    fontSize: 20, fontWeight: '700', color: COLORS.textPrimary,
    textAlign: 'center', marginBottom: 10,
  },
  texto: {
    fontSize: 14, color: COLORS.textSecondary, textAlign: 'center',
    lineHeight: 20, marginBottom: 16,
  },
  mensagem: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 12 },
  botao: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  botaoTexto: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  botaoSecundario: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  botaoSecundarioTexto: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' },
});