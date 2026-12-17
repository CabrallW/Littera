import { View, Text, ScrollView, SafeAreaView, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/ThemeContext';

// ⚠️ TODO — Gabriel: troque o texto abaixo pelo texto real da política de
// privacidade que você já tem. Mantive a formatação em parágrafos simples;
// pode colar como string única (use \n\n entre parágrafos) ou dividir em
// mais itens no array abaixo, um item por parágrafo/seção.
const TEXTO_POLITICA: string[] = [
  'TEXTO DE EXEMPLO — substitua este conteúdo pelo texto real da política de privacidade do Littera antes de publicar o app.',
  'Esta política descreve quais dados o Littera coleta (nome, matrícula, série, curso, e-mail, foto de perfil e histórico de empréstimos), para que são usados (gestão do acervo da biblioteca escolar) e com quem são compartilhados.',
  'Substitua este bloco pelo texto definitivo.',
];

export default function PoliticaPrivacidadeScreen() {
  const { colors: COLORS, temaAtivo } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={temaAtivo === 'escuro' ? 'light-content' : 'dark-content'} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={22} color={COLORS.onSurface} />
        </TouchableOpacity>
        <Text style={[styles.headerTitulo, { color: COLORS.onSurface }]}>Política de privacidade</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        {TEXTO_POLITICA.map((paragrafo, i) => (
          <Text key={i} style={[styles.paragrafo, { color: COLORS.onSurfaceVariant }]}>
            {paragrafo}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
  },
  headerTitulo: { fontSize: 17, fontWeight: '700' },
  paragrafo: { fontSize: 14, lineHeight: 21, marginBottom: 14 },
});