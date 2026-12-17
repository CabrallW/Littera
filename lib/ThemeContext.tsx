import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TEMA_CLARO, TEMA_ESCURO, ThemeColors } from './theme';

const CHAVE_STORAGE = '@littera:tema_preferencia';

export type PreferenciaTema = 'sistema' | 'claro' | 'escuro';

type ThemeContextType = {
  colors: ThemeColors;
  // tema resolvido de verdade ('sistema' nunca aparece aqui, já é claro/escuro)
  temaAtivo: 'claro' | 'escuro';
  // o que o usuário escolheu (pode ser 'sistema')
  preferencia: PreferenciaTema;
  definirPreferencia: (pref: PreferenciaTema) => void;
  carregando: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const esquemaDispositivo = useColorScheme(); // 'light' | 'dark' | null
  const [preferencia, setPreferencia] = useState<PreferenciaTema>('sistema');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE_STORAGE)
      .then((valor) => {
        if (valor === 'claro' || valor === 'escuro' || valor === 'sistema') {
          setPreferencia(valor);
        }
      })
      .finally(() => setCarregando(false));
  }, []);

  function definirPreferencia(pref: PreferenciaTema) {
    setPreferencia(pref);
    AsyncStorage.setItem(CHAVE_STORAGE, pref).catch((e) =>
      console.log('Erro ao salvar preferência de tema:', e)
    );
  }

  const temaAtivo: 'claro' | 'escuro' =
    preferencia === 'sistema' ? (esquemaDispositivo === 'dark' ? 'escuro' : 'claro') : preferencia;

  const colors = temaAtivo === 'escuro' ? TEMA_ESCURO : TEMA_CLARO;

  return (
    <ThemeContext.Provider value={{ colors, temaAtivo, preferencia, definirPreferencia, carregando }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme precisa estar dentro de <ThemeProvider>');
  return ctx;
}