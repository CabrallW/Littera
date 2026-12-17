import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

// IMPORTANTE — passo manual único no Supabase antes disso funcionar:
// 1. Criar a coluna `avatar_url text` na tabela `profiles`.
// 2. Criar o bucket de Storage `avatars` (pode ser público).
// 3. Adicionar as policies de Storage.
// O arquivo SETUP.md (enviado junto) tem o SQL pronto pra colar no
// SQL Editor do Supabase.

const BUCKET = 'avatars';

/**
 * Abre o seletor de imagens, faz upload para o Storage e atualiza
 * profiles.avatar_url. Retorna a nova URL pública, ou null se o usuário
 * cancelou a escolha da imagem.
 */
export async function escolherEEnviarAvatar(userId: string): Promise<string | null> {
  const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permissao.granted) {
    throw new Error('Permissão de acesso às fotos negada. Ative em Ajustes do aparelho.');
  }

  const resultado = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (resultado.canceled || !resultado.assets || resultado.assets.length === 0) {
    return null;
  }

  const imagem = resultado.assets[0];

  // Converte o arquivo local em algo que o Storage aceite.
  const resposta = await fetch(imagem.uri);
  const blob = await resposta.blob();
  const arrayBuffer = await new Response(blob).arrayBuffer();

  const extensao = imagem.uri.split('.').pop()?.toLowerCase() || 'jpg';
  const caminho = `${userId}/avatar.${extensao}`;
  const contentType = imagem.mimeType || (extensao === 'png' ? 'image/png' : 'image/jpeg');

  const { error: erroUpload } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, arrayBuffer, { contentType, upsert: true });

  if (erroUpload) throw erroUpload;

  const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
  // Evita que o app mostre a imagem antiga em cache por causa da mesma URL
  const urlComCacheBust = `${urlData.publicUrl}?t=${Date.now()}`;

  const { error: erroUpdate } = await supabase
    .from('profiles')
    .update({ avatar_url: urlComCacheBust })
    .eq('id', userId);

  if (erroUpdate) throw erroUpdate;

  return urlComCacheBust;
}