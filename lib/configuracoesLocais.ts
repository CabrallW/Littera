import AsyncStorage from '@react-native-async-storage/async-storage';

// Preferências que não vivem no Supabase (são só do aparelho), seguindo
// o mesmo padrão de lib/progressoLeitura.ts e lib/arquivosDigitais.ts.

const CHAVE_NOTIFICACOES = '@littera:config_notificacoes';
const CHAVE_LEITURA = '@littera:config_leitura';

export type ConfigNotificacoes = {
  reservaPronta: boolean;
  lembreteDevolucao: boolean;
};

export type TemaLeitor = 'claro' | 'sepia' | 'escuro';

export type ConfigLeitura = {
  temaLeitor: TemaLeitor;
  tamanhoFonte: number; // em %, 100 = padrão
};

const PADRAO_NOTIFICACOES: ConfigNotificacoes = {
  reservaPronta: true,
  lembreteDevolucao: true,
};

const PADRAO_LEITURA: ConfigLeitura = {
  temaLeitor: 'claro',
  tamanhoFonte: 100,
};

export async function buscarConfigNotificacoes(): Promise<ConfigNotificacoes> {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_NOTIFICACOES);
    if (!bruto) return PADRAO_NOTIFICACOES;
    return { ...PADRAO_NOTIFICACOES, ...JSON.parse(bruto) };
  } catch (e) {
    console.log('Erro ao buscar config de notificações:', e);
    return PADRAO_NOTIFICACOES;
  }
}

export async function salvarConfigNotificacoes(config: ConfigNotificacoes) {
  await AsyncStorage.setItem(CHAVE_NOTIFICACOES, JSON.stringify(config));
}

export async function buscarConfigLeitura(): Promise<ConfigLeitura> {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_LEITURA);
    if (!bruto) return PADRAO_LEITURA;
    return { ...PADRAO_LEITURA, ...JSON.parse(bruto) };
  } catch (e) {
    console.log('Erro ao buscar config de leitura:', e);
    return PADRAO_LEITURA;
  }
}

export async function salvarConfigLeitura(config: ConfigLeitura) {
  await AsyncStorage.setItem(CHAVE_LEITURA, JSON.stringify(config));
}