/**
 * 앱 안의 아이콘은 모두 이 한 벌(Feather: 가는 선, 둥근 끝)을 쓴다. 목업(design-canvas-v2)의 아이콘과 같은 모양이다(2026-12-22 결정).
 * 채운 모양이 따로 없으므로 고른 상태는 색과 글자로 알린다(예: 탭은 파란색, 책갈피는 "저장됨").
 * 다른 아이콘 묶음을 화면에서 바로 가져오지 않는다.
 */
import Feather from '@expo/vector-icons/Feather';

export type IconName = keyof typeof Feather.glyphMap;

export const Icon = Feather;
