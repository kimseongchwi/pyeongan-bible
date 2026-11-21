/**
 * 휴대폰 음성(expo-speech)으로 절을 읽는다. 한 번에 한 '회차'만 읽는다.
 * 장을 넘기면 화면이 바뀌면서 이전 화면이 정리되는데, 그때 새 화면의 읽기를 멈추지 않도록
 * 회차 번호가 맞을 때만 멈추고, 끝난 뒤의 다음 동작도 회차가 맞을 때만 한다.
 * Android에는 일시정지가 없다. [멈추기] 뒤 다시 들으면 그 절 처음부터 읽는다.
 */
import * as Speech from 'expo-speech';

let session = 0;

export function newSession(): number {
  session += 1;
  void Speech.stop();
  return session;
}

export function isCurrent(id: number): boolean {
  return id === session;
}

export function speakVerse(id: number, text: string, rate: number, onDone: () => void) {
  if (!isCurrent(id)) return;
  Speech.speak(text, {
    language: 'ko-KR',
    rate,
    onDone: () => {
      if (isCurrent(id)) onDone();
    },
  });
}

/** 이 회차가 아직 읽고 있으면 멈춘다. */
export function stopSession(id: number) {
  if (!isCurrent(id)) return;
  session += 1;
  void Speech.stop();
}
