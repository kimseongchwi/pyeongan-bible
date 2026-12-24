/**
 * 말씀 카드를 그림으로 만들어 휴대폰의 공유 창에 넘긴다(2026-12-23).
 * - 화면에 그려진 카드를 PNG 파일(앱의 임시 폴더)로 찍고, 어디로 보낼지·어디에 저장할지는 사용자가 공유 창에서 고른다.
 * - 앱이 스스로 어디로 보내지 않고, 사진첩 권한도 받지 않는다.
 * - 웹처럼 그림을 넘길 수 없는 곳에서는 false를 돌려준다.
 */
import * as Sharing from 'expo-sharing';
import type { ComponentRef } from 'react';
import { Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export async function shareCardImage(card: ComponentRef<typeof View> | null, title: string): Promise<boolean> {
  if (!card || Platform.OS === 'web' || !(await Sharing.isAvailableAsync())) return false;
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title });
  return true;
}
