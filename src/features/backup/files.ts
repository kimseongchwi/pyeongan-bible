/**
 * 백업 파일 내보내기·고르기(휴대폰). expo-file-system 58의 File과 expo-sharing 58을 쓴다(2026-12-16, 휴대폰에서 확인 전).
 * - 내보내기: 임시 폴더에 파일을 만들고 휴대폰의 공유 창을 연다. 어디에 둘지(내 파일, 드라이브, 메신저 등)는 사용자가 고른다.
 * - 고르기: 휴대폰의 파일 고르기 창을 연다.
 * 웹은 files.web.ts가 맡는다.
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** 공유 창을 열었으면 true. 이 휴대폰에서 공유를 못 하면 false. */
export async function saveBackupFile(name: string, text: string): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: '기록 백업 파일 보내기' });
  return true;
}

/** 고른 파일의 글. 고르지 않고 닫았으면 null. */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', 'application/octet-stream'] });
  if (picked.canceled) return null;
  return picked.result.text();
}
