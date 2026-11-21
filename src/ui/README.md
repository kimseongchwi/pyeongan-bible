# src/ui: 공통 부품

| 파일 | 내용 |
| --- | --- |
| `tokens.ts` | 디자인 시스템 tokens.json에서 만든 색·글자·간격·크기(손으로 고치지 않음) |
| `scale.ts` | 글자 배율 규칙: 본문 6단계, 메뉴·버튼 보통/크게/아주 크게, 휴대폰 글자 설정 최대 1.3배 |
| `useTheme.ts` | 지금 화면의 색 묶음 |
| `AppText.tsx` | 모든 글자. `variant="read"`는 본문, 나머지는 화면 글자 |
| `KeepAllText.tsx` | 낱말 중간에서 줄을 바꾸지 않는 짧은 글자(버튼·탭용) |
| `BigButton.tsx` | 큰 버튼. 주 버튼(primary)·보조 버튼(secondary), 56dp·72dp |

글자는 반드시 `AppText`로 쓴다. React Native `Text`를 바로 쓰면 사용자가 고른 글자 크기가 적용되지 않는다.

## 접근성 라벨 규칙

1. 누르는 것은 모두 `accessibilityRole`을 단다. `BigButton`은 `button`이 기본이다.
2. 화면 읽기 문구(`accessibilityLabel`)는 눈에 보이는 글자와 같게 하고, 뜻이 모자라면 대상을 붙인다.
   - 예: [크게] → "본문 글자 크게"
   - 보조 설명이 있으면 이어 읽는다. 예: "마태복음 8장, 신약 통독"
3. 아이콘만 있는 버튼은 만들지 않는다. 기호(✓, ↗)는 글자 앞뒤에 덧붙이는 장식이다.
4. 고른 상태는 글자(✓)와 `accessibilityState`(`selected`·`checked`)로 함께 알린다. 색만으로 알리지 않는다.
5. 누를 수 없는 버튼은 `disabled`로 두고, 왜 안 되는지 화면 글자로 알린다.
6. 글자를 자르지 않는다. `numberOfLines`를 쓰지 않고, 버튼은 줄을 바꿔 커진다.
   버튼·탭 글자는 `KeepAllText`로 낱말 사이에서만 줄을 바꾼다("아주 크 / 게"가 되지 않게).
7. 누르는 곳은 최소 48dp, 주 버튼 56dp, 큰 버튼 72dp다(`size` 토큰).
