import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  SafeAreaView, StatusBar, ActivityIndicator, Image, Alert, Switch,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../lib/types';
import { useTheme } from '../../lib/ThemeContext';
import { escolherEEnviarAvatar } from '../../lib/avatar';
import {
  buscarConfigNotificacoes, salvarConfigNotificacoes, ConfigNotificacoes,
  buscarConfigLeitura, salvarConfigLeitura, ConfigLeitura, TemaLeitor,
} from '../../lib/configuracoesLocais';
import { listarArquivosDigitais, removerArquivoDigital, ArquivoDigital } from '../../lib/arquivosDigitais';
import { File } from 'expo-file-system';

const NOMES_SERIE: Record<string, string> = { '1': '1ª série', '2': '2ª série', '3': '3ª série' };

export default function ConfiguracoesScreen() {
  const { colors: COLORS, preferencia, definirPreferencia, temaAtivo } = useTheme();
  const styles = criarStyles(COLORS);

  const [carregando, setCarregando] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enviandoAvatar, setEnviandoAvatar] = useState(false);

  const [notificacoes, setNotificacoes] = useState<ConfigNotificacoes | null>(null);
  const [leitura, setLeitura] = useState<ConfigLeitura | null>(null);
  const [arquivos, setArquivos] = useState<ArquivoDigital[]>([]);
  const [espacoOcupadoMb, setEspacoOcupadoMb] = useState<number | null>(null);

  useEffect(() => {
    carregarTudo();
  }, []);

  // Recarrega a lista de arquivos sempre que a aba volta a ficar em foco
  // (o aluno pode ter apagado algo na aba "Meus Livros" nesse meio tempo)
  useFocusEffect(
    useCallback(() => {
      carregarArquivos();
    }, [])
  );

  async function carregarTudo() {
    setCarregando(true);
    await Promise.all([carregarPerfil(), carregarPreferencias(), carregarArquivos()]);
    setCarregando(false);
  }

  async function carregarPerfil() {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .single();

    if (!error && data) setProfile(data as Profile);
  }

  async function carregarPreferencias() {
    setNotificacoes(await buscarConfigNotificacoes());
    setLeitura(await buscarConfigLeitura());
  }

  async function carregarArquivos() {
    const lista = await listarArquivosDigitais();
    setArquivos(lista);

    try {
      let totalBytes = 0;
      for (const arquivo of lista) {
        try {
          const ref = new File(arquivo.uriLocal);
          if (typeof ref.size === 'number') totalBytes += ref.size;
        } catch {
          // arquivo pode ter sido apagado manualmente fora do app — ignora
        }
      }
      setEspacoOcupadoMb(lista.length > 0 ? totalBytes / (1024 * 1024) : 0);
    } catch {
      setEspacoOcupadoMb(null);
    }
  }

  async function handleTrocarAvatar() {
    if (!profile) return;
    setEnviandoAvatar(true);
    try {
      const novaUrl = await escolherEEnviarAvatar(profile.id);
      if (novaUrl) {
        setProfile({ ...profile, avatar_url: novaUrl });
      }
    } catch (e: any) {
      Alert.alert('Não deu pra trocar a foto', e.message ?? 'Tenta de novo em alguns instantes.');
    } finally {
      setEnviandoAvatar(false);
    }
  }

  async function handleMudarNotificacao(chave: keyof ConfigNotificacoes, valor: boolean) {
    if (!notificacoes) return;
    const nova = { ...notificacoes, [chave]: valor };
    setNotificacoes(nova);
    await salvarConfigNotificacoes(nova);
  }

  async function handleMudarTemaLeitor(tema: TemaLeitor) {
    if (!leitura) return;
    const nova = { ...leitura, temaLeitor: tema };
    setLeitura(nova);
    await salvarConfigLeitura(nova);
  }

  async function handleMudarFonte(delta: number) {
    if (!leitura) return;
    const novoTamanho = Math.max(80, Math.min(160, leitura.tamanhoFonte + delta));
    const nova = { ...leitura, tamanhoFonte: novoTamanho };
    setLeitura(nova);
    await salvarConfigLeitura(nova);
  }

  function handleLimparArquivos() {
    if (arquivos.length === 0) return;
    Alert.alert(
      'Limpar arquivos digitais',
      `Isso vai apagar ${arquivos.length} arquivo(s) importado(s) deste aparelho. Os livros do acervo da biblioteca não são afetados.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar tudo',
          style: 'destructive',
          onPress: async () => {
            for (const arquivo of arquivos) {
              await removerArquivoDigital(arquivo.id);
            }
            await carregarArquivos();
          },
        },
      ]
    );
  }

  function handleSair() {
    Alert.alert('Sair da conta', 'Tem certeza que quer sair?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => supabase.auth.signOut(),
        // o listener em app/_layout.tsx já cuida do redirecionamento sozinho
      },
    ]);
  }

  if (carregando || !profile || !notificacoes || !leitura) {
    return (
      <SafeAreaView style={[styles.container, styles.centro]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  const iniciais = profile.nome
    ?.split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={temaAtivo === 'escuro' ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={styles.header}>
          <Text style={styles.headerTitulo}>Configurações</Text>
        </View>

        {/* ─── Perfil ─── */}
        <View style={styles.secao}>
          <TouchableOpacity
            style={styles.linhaAvatar}
            onPress={handleTrocarAvatar}
            disabled={enviandoAvatar}
          >
            <View style={styles.avatarWrapper}>
              {profile.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatarImagem} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarIniciais}>{iniciais}</Text>
                </View>
              )}
              <View style={styles.avatarBadge}>
                {enviandoAvatar ? (
                  <ActivityIndicator size="small" color={COLORS.onPrimary} />
                ) : (
                  <Ionicons name="camera" size={14} color={COLORS.onPrimary} />
                )}
              </View>
            </View>
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text style={styles.nome}>{profile.nome}</Text>
              <Text style={styles.subtexto}>
                {profile.matricula ? `Matrícula ${profile.matricula} · ` : ''}
                {profile.serie ? NOMES_SERIE[profile.serie] : ''}
                {profile.curso ? ` · ${profile.curso}` : ''}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        {/* ─── Aparência ─── */}
        <SecaoTitulo texto="Aparência" styles={styles} />
        <View style={styles.secao}>
          <Text style={styles.rotuloCampo}>Tema do app</Text>
          <View style={styles.linhaChips}>
            <Chip
              texto="Sistema"
              ativo={preferencia === 'sistema'}
              onPress={() => definirPreferencia('sistema')}
              styles={styles}
            />
            <Chip
              texto="Claro"
              ativo={preferencia === 'claro'}
              onPress={() => definirPreferencia('claro')}
              styles={styles}
            />
            <Chip
              texto="Escuro"
              ativo={preferencia === 'escuro'}
              onPress={() => definirPreferencia('escuro')}
              styles={styles}
            />
          </View>
        </View>

        {/* ─── Leitura ─── */}
        <SecaoTitulo texto="Leitura" styles={styles} />
        <View style={styles.secao}>
          <Text style={styles.rotuloCampo}>Tema do leitor (PDF/EPUB)</Text>
          <View style={styles.linhaChips}>
            <Chip texto="Claro" ativo={leitura.temaLeitor === 'claro'} onPress={() => handleMudarTemaLeitor('claro')} styles={styles} />
            <Chip texto="Sépia" ativo={leitura.temaLeitor === 'sepia'} onPress={() => handleMudarTemaLeitor('sepia')} styles={styles} />
            <Chip texto="Escuro" ativo={leitura.temaLeitor === 'escuro'} onPress={() => handleMudarTemaLeitor('escuro')} styles={styles} />
          </View>

          <Text style={[styles.rotuloCampo, { marginTop: 18 }]}>Tamanho da fonte (EPUB)</Text>
          <View style={styles.linhaFonte}>
            <TouchableOpacity style={styles.botaoFonte} onPress={() => handleMudarFonte(-10)}>
              <Ionicons name="remove" size={18} color={COLORS.onSurface} />
            </TouchableOpacity>
            <Text style={styles.valorFonte}>{leitura.tamanhoFonte}%</Text>
            <TouchableOpacity style={styles.botaoFonte} onPress={() => handleMudarFonte(10)}>
              <Ionicons name="add" size={18} color={COLORS.onSurface} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── Notificações ─── */}
        <SecaoTitulo texto="Notificações" styles={styles} />
        <View style={styles.secao}>
          <LinhaSwitch
            titulo="Reserva pronta pra retirar"
            descricao="Avisar quando um livro reservado chegar"
            valor={notificacoes.reservaPronta}
            onMudar={(v) => handleMudarNotificacao('reservaPronta', v)}
            styles={styles}
            colors={COLORS}
          />
          <View style={styles.divisor} />
          <LinhaSwitch
            titulo="Lembrete de devolução"
            descricao="Avisar perto da data de entrega"
            valor={notificacoes.lembreteDevolucao}
            onMudar={(v) => handleMudarNotificacao('lembreteDevolucao', v)}
            styles={styles}
            colors={COLORS}
          />
        </View>

        {/* ─── Arquivos digitais ─── */}
        <SecaoTitulo texto="Armazenamento" styles={styles} />
        <View style={styles.secao}>
          <Text style={styles.subtexto}>
            {arquivos.length === 0
              ? 'Nenhum arquivo importado neste aparelho.'
              : `${arquivos.length} arquivo(s) importado(s)${
                  espacoOcupadoMb !== null ? ` · ${espacoOcupadoMb.toFixed(1)} MB` : ''
                }`}
          </Text>
          {arquivos.length > 0 && (
            <TouchableOpacity style={styles.botaoPerigo} onPress={handleLimparArquivos}>
              <Text style={styles.botaoPerigoTexto}>Limpar arquivos importados</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ─── Privacidade e sobre ─── */}
        <SecaoTitulo texto="Privacidade" styles={styles} />
        <View style={styles.secao}>
          <TouchableOpacity style={styles.linhaNavegavel} onPress={() => router.push('/politica-privacidade')}>
            <Text style={styles.linhaNavegavelTexto}>Política de privacidade</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <SecaoTitulo texto="Sobre" styles={styles} />
        <View style={styles.secao}>
          <Text style={styles.subtexto}>Littera · versão {Constants.expoConfig?.version ?? '—'}</Text>
        </View>

        {/* ─── Sair ─── */}
        <TouchableOpacity style={styles.botaoSair} onPress={handleSair}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.botaoSairTexto}>Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Componentes pequenos reaproveitados dentro da tela ───────────────────────

function SecaoTitulo({ texto, styles }: { texto: string; styles: any }) {
  return <Text style={styles.secaoTitulo}>{texto}</Text>;
}

function Chip({
  texto, ativo, onPress, styles,
}: { texto: string; ativo: boolean; onPress: () => void; styles: any }) {
  return (
    <TouchableOpacity
      style={[styles.chip, ativo && styles.chipAtivo]}
      onPress={onPress}
    >
      <Text style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>{texto}</Text>
    </TouchableOpacity>
  );
}

function LinhaSwitch({
  titulo, descricao, valor, onMudar, styles, colors,
}: {
  titulo: string; descricao: string; valor: boolean; onMudar: (v: boolean) => void;
  styles: any; colors: any;
}) {
  return (
    <View style={styles.linhaSwitch}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.linhaSwitchTitulo}>{titulo}</Text>
        <Text style={styles.subtexto}>{descricao}</Text>
      </View>
      <Switch
        value={valor}
        onValueChange={onMudar}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

// ─── Estilos (recriados a cada mudança de tema, por isso é uma função) ────────
function criarStyles(COLORS: any) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centro: { justifyContent: 'center', alignItems: 'center' },
    header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
    headerTitulo: { fontSize: 24, fontWeight: '700', color: COLORS.onSurface },

    secao: {
      backgroundColor: COLORS.surface,
      marginHorizontal: 16,
      marginTop: 10,
      borderRadius: 14,
      padding: 16,
    },
    secaoTitulo: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginTop: 18,
      marginHorizontal: 20,
      marginBottom: 2,
    },

    linhaAvatar: { flexDirection: 'row', alignItems: 'center' },
    avatarWrapper: { position: 'relative' },
    avatarImagem: { width: 56, height: 56, borderRadius: 28 },
    avatarPlaceholder: {
      width: 56, height: 56, borderRadius: 28,
      backgroundColor: COLORS.surfaceVariant,
      alignItems: 'center', justifyContent: 'center',
    },
    avatarIniciais: { fontSize: 20, fontWeight: '700', color: COLORS.primary },
    avatarBadge: {
      position: 'absolute', right: -2, bottom: -2,
      width: 22, height: 22, borderRadius: 11,
      backgroundColor: COLORS.primary,
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 2, borderColor: COLORS.surface,
    },
    nome: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
    subtexto: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },

    rotuloCampo: { fontSize: 14, fontWeight: '600', color: COLORS.onSurface, marginBottom: 8 },
    linhaChips: { flexDirection: 'row', gap: 8 },
    chip: {
      paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20,
      backgroundColor: COLORS.surfaceVariant,
    },
    chipAtivo: { backgroundColor: COLORS.primary },
    chipTexto: { fontSize: 13, fontWeight: '600', color: COLORS.onSurfaceVariant },
    chipTextoAtivo: { color: COLORS.onPrimary },

    linhaFonte: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    botaoFonte: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: COLORS.surfaceVariant,
      alignItems: 'center', justifyContent: 'center',
    },
    valorFonte: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface, minWidth: 46, textAlign: 'center' },

    linhaSwitch: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    linhaSwitchTitulo: { fontSize: 14, fontWeight: '600', color: COLORS.onSurface },
    divisor: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },

    botaoPerigo: { marginTop: 12, alignSelf: 'flex-start' },
    botaoPerigoTexto: { color: COLORS.danger, fontWeight: '600', fontSize: 14 },

    linhaNavegavel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    linhaNavegavelTexto: { fontSize: 14, fontWeight: '600', color: COLORS.onSurface },

    botaoSair: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      marginTop: 28, marginHorizontal: 16, paddingVertical: 14,
      borderRadius: 14, borderWidth: 1, borderColor: COLORS.danger,
    },
    botaoSairTexto: { color: COLORS.danger, fontWeight: '700', fontSize: 15 },
  });
}