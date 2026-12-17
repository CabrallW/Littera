import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { Serie, Curso, TipoUsuario } from '../lib/types';

const COLORS = {
  primary: '#1E3A8A',
  secondary: '#10B981',
  bg: '#F3F4F6',
  white: '#FFFFFF',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
};

function traduzirErro(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('already registered')) return 'Este e-mail já está cadastrado.';
  if (m.includes('database error')) {
    return 'Não foi possível concluir o cadastro. Confira os dados; a matrícula pode já estar em uso.';
  }
  if (m.includes('password')) return 'Senha inválida ou muito fraca. Use ao menos 6 caracteres.';
  if (m.includes('rate limit')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (m.includes('invalid') && m.includes('email')) return 'E-mail inválido.';
  return 'Não foi possível concluir o cadastro. Tente novamente.';
}

export default function CadastroScreen() {
  const [funcao, setFuncao] = useState<TipoUsuario>('aluno');
  const [matricula, setMatricula] = useState('');
  const [nome, setNome] = useState('');
  const [serieId, setSerieId] = useState<number | null>(null);
  const [cursoId, setCursoId] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [series, setSeries] = useState<Serie[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [carregandoListas, setCarregandoListas] = useState(true);

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    async function carregarListas() {
      const [s, c] = await Promise.all([
        supabase.from('series').select('id, nome').order('id'),
        supabase.from('cursos').select('id, nome').order('id'),
      ]);
      if (s.error || c.error) {
        console.error('Erro ao carregar séries/cursos:', s.error || c.error);
        setErro('Não foi possível carregar séries e cursos. Verifique sua conexão.');
      } else {
        setSeries(s.data ?? []);
        setCursos(c.data ?? []);
      }
      setCarregandoListas(false);
    }
    carregarListas();
  }, []);

  const ehAluno = funcao === 'aluno';

  function validar(nomeLimpo: string): string | null {
    if (nomeLimpo.split(' ').length < 2) return 'Informe seu nome completo.';
    if (ehAluno) {
      if (!/^\d{7}$/.test(matricula)) return 'A matrícula deve ter 7 dígitos numéricos.';
      if (serieId === null) return 'Selecione a série.';
      if (cursoId === null) return 'Selecione o curso.';
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'E-mail inválido.';
    if (senha.length < 6) return 'A senha deve ter ao menos 6 caracteres.';
    if (senha !== confirmarSenha) return 'As senhas não conferem.';
    return null;
  }

  async function handleCadastro() {
    const nomeLimpo = nome.trim().replace(/\s+/g, ' ');
    const msg = validar(nomeLimpo);
    if (msg) {
      setErro(msg);
      return;
    }

    setErro('');
    setLoading(true);

    try {
      if (ehAluno) {
        const { data: livre, error: errMat } = await supabase.rpc('matricula_disponivel', {
          p_matricula: matricula,
        });
        if (errMat) throw errMat;
        if (livre === false) {
          setErro('Esta matrícula já está cadastrada.');
          return;
        }
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: senha,
        options: {
          emailRedirectTo: Linking.createURL('/'),
          data: {
            funcao,
            nome: nomeLimpo,
            matricula: ehAluno ? matricula : null,
            serie_id: ehAluno ? serieId : null,
            curso_id: ehAluno ? cursoId : null,
          },
        },
      });

      if (error) {
        setErro(traduzirErro(error.message));
        return;
      }

      // Com confirmação de e-mail ligada, o Supabase devolve um usuário "falso"
      // (sem identities) quando o e-mail já existe.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setErro('Este e-mail já está cadastrado.');
        return;
      }

      // Sem sessão = falta confirmar o e-mail. Com sessão, o _layout redireciona sozinho.
      if (!data.session) setSucesso(true);
    } catch (e) {
      console.error('Erro no cadastro:', e);
      setErro('Não foi possível concluir o cadastro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  if (sucesso) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
        <View style={[styles.container, { justifyContent: 'center' }]}>
          <View style={styles.card}>
            <View style={styles.sucessoIcone}>
              <Feather name="mail" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.sucessoTitulo}>Confirme seu e-mail</Text>
            <Text style={styles.sucessoTexto}>
              Enviamos um link de confirmação para {email.trim().toLowerCase()}. Abra o e-mail e
              toque no link para ativar sua conta.
            </Text>
            {!ehAluno && (
              <Text style={styles.sucessoTexto}>
                Depois disso, seu acesso como bibliotecário ainda precisará ser aprovado por um
                bibliotecário já cadastrado.
              </Text>
            )}
            <TouchableOpacity
              style={styles.botao}
              onPress={() => router.replace('/')}
              activeOpacity={0.85}
            >
              <Text style={styles.botaoTexto}>Voltar para o login</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Feather name="user-plus" size={44} color={COLORS.white} style={{ marginBottom: 10 }} />
            <Text style={styles.headerTitulo}>Criar conta</Text>
            <Text style={styles.headerSub}>Preencha seus dados para acessar a biblioteca</Text>
          </View>

          <View style={styles.card}>
            {/* Função */}
            <Text style={styles.campoLabel}>Função</Text>
            <View style={styles.segmentado}>
              {(['aluno', 'bibliotecario'] as TipoUsuario[]).map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.segmento, funcao === f && styles.segmentoAtivo]}
                  onPress={() => setFuncao(f)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.segmentoTexto, funcao === f && styles.segmentoTextoAtivo]}>
                    {f === 'aluno' ? 'Aluno' : 'Bibliotecário'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {!ehAluno && (
              <View style={styles.aviso}>
                <Feather name="info" size={16} color={COLORS.primary} style={{ marginRight: 8 }} />
                <Text style={styles.avisoTexto}>
                  O acesso como bibliotecário precisa ser aprovado por um bibliotecário já
                  cadastrado.
                </Text>
              </View>
            )}

            {/* Matrícula (só aluno) */}
            {ehAluno && (
              <View style={styles.campoContainer}>
                <Text style={styles.campoLabel}>Número de matrícula</Text>
                <View style={styles.inputContainer}>
                  <Feather name="hash" size={18} color={COLORS.textSecondary} style={styles.inputIcone} />
                  <TextInput
                    style={styles.input}
                    placeholder="7 dígitos"
                    placeholderTextColor={COLORS.textMuted}
                    value={matricula}
                    onChangeText={(t) => setMatricula(t.replace(/\D/g, '').slice(0, 7))}
                    keyboardType="number-pad"
                    maxLength={7}
                  />
                </View>
              </View>
            )}

            {/* Nome */}
            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>Nome completo</Text>
              <View style={styles.inputContainer}>
                <Feather name="user" size={18} color={COLORS.textSecondary} style={styles.inputIcone} />
                <TextInput
                  style={styles.input}
                  placeholder="Seu nome completo"
                  placeholderTextColor={COLORS.textMuted}
                  value={nome}
                  onChangeText={setNome}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Série e curso (só aluno) */}
            {ehAluno && (
              <>
                <View style={styles.campoContainer}>
                  <Text style={styles.campoLabel}>Série</Text>
                  {carregandoListas ? (
                    <ActivityIndicator color={COLORS.primary} style={{ alignSelf: 'flex-start' }} />
                  ) : (
                    <View style={styles.chips}>
                      {series.map((s) => (
                        <TouchableOpacity
                          key={s.id}
                          style={[styles.chip, serieId === s.id && styles.chipAtivo]}
                          onPress={() => setSerieId(s.id)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.chipTexto, serieId === s.id && styles.chipTextoAtivo]}>
                            {s.nome}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                <View style={styles.campoContainer}>
                  <Text style={styles.campoLabel}>Curso</Text>
                  {carregandoListas ? (
                    <ActivityIndicator color={COLORS.primary} style={{ alignSelf: 'flex-start' }} />
                  ) : (
                    <View style={styles.chips}>
                      {cursos.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={[styles.chip, cursoId === c.id && styles.chipAtivo]}
                          onPress={() => setCursoId(c.id)}
                          activeOpacity={0.8}
                        >
                          <Text style={[styles.chipTexto, cursoId === c.id && styles.chipTextoAtivo]}>
                            {c.nome}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </>
            )}

            {/* E-mail */}
            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>E-mail</Text>
              <View style={styles.inputContainer}>
                <Feather name="mail" size={18} color={COLORS.textSecondary} style={styles.inputIcone} />
                <TextInput
                  style={styles.input}
                  placeholder="seu@email.com"
                  placeholderTextColor={COLORS.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Senha */}
            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>Senha</Text>
              <View style={styles.inputContainer}>
                <Feather name="lock" size={18} color={COLORS.textSecondary} style={styles.inputIcone} />
                <TextInput
                  style={styles.input}
                  placeholder="Mínimo de 6 caracteres"
                  placeholderTextColor={COLORS.textMuted}
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry={!mostrarSenha}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setMostrarSenha(!mostrarSenha)} activeOpacity={0.7}>
                  <Feather
                    name={mostrarSenha ? 'eye-off' : 'eye'}
                    size={18}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.campoContainer}>
              <Text style={styles.campoLabel}>Confirmar senha</Text>
              <View style={styles.inputContainer}>
                <Feather name="lock" size={18} color={COLORS.textSecondary} style={styles.inputIcone} />
                <TextInput
                  style={styles.input}
                  placeholder="Repita a senha"
                  placeholderTextColor={COLORS.textMuted}
                  value={confirmarSenha}
                  onChangeText={setConfirmarSenha}
                  secureTextEntry={!mostrarSenha}
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Erro */}
            {erro ? (
              <View style={styles.erroContainer}>
                <Feather name="alert-triangle" size={16} color={COLORS.danger} style={{ marginRight: 6 }} />
                <Text style={styles.erroTexto}>{erro}</Text>
              </View>
            ) : null}

            {/* Botão */}
            <TouchableOpacity
              style={[styles.botao, (loading || carregandoListas) && styles.botaoDisabled]}
              onPress={handleCadastro}
              disabled={loading || carregandoListas}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.botaoTexto}>Cadastrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.linkLogin} onPress={() => router.replace('/')} activeOpacity={0.7}>
              <Text style={styles.linkLoginTexto}>
                Já tem conta? <Text style={styles.linkLoginDestaque}>Entrar</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.primary },
  container: { flex: 1, paddingHorizontal: 24 },
  scroll: { paddingHorizontal: 24, paddingVertical: 32 },
  header: { alignItems: 'center', marginBottom: 24 },
  headerTitulo: { fontSize: 26, fontWeight: '700', color: COLORS.white, marginBottom: 6 },
  headerSub: { fontSize: 14, color: '#93C5FD', textAlign: 'center' },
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
  campoContainer: { marginBottom: 16 },
  campoLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 6 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: COLORS.bg,
  },
  inputIcone: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: COLORS.textPrimary, paddingVertical: 0 },
  segmentado: {
    flexDirection: 'row', backgroundColor: COLORS.bg,
    borderRadius: 12, padding: 4, marginBottom: 16,
  },
  segmento: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  segmentoAtivo: { backgroundColor: COLORS.primary },
  segmentoTexto: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  segmentoTextoAtivo: { color: COLORS.white },
  aviso: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#E0E7FF', borderRadius: 8, padding: 10, marginBottom: 16,
  },
  avisoTexto: { fontSize: 13, color: COLORS.primary, flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bg,
  },
  chipAtivo: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipTexto: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextoAtivo: { color: COLORS.white },
  erroContainer: {
    backgroundColor: '#FEE2E2', borderRadius: 8,
    padding: 10, marginBottom: 16, flexDirection: 'row', alignItems: 'center',
  },
  erroTexto: { fontSize: 13, color: COLORS.danger, flex: 1 },
  botao: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 14, alignItems: 'center', marginTop: 4,
  },
  botaoDisabled: { opacity: 0.7 },
  botaoTexto: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  linkLogin: { alignItems: 'center', marginTop: 16 },
  linkLoginTexto: { fontSize: 14, color: COLORS.textSecondary },
  linkLoginDestaque: { color: COLORS.primary, fontWeight: '700' },
  sucessoIcone: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#E0E7FF',
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 16,
  },
  sucessoTitulo: {
    fontSize: 20, fontWeight: '700', color: COLORS.textPrimary,
    textAlign: 'center', marginBottom: 10,
  },
  sucessoTexto: {
    fontSize: 14, color: COLORS.textSecondary, textAlign: 'center',
    lineHeight: 20, marginBottom: 12,
  },
});