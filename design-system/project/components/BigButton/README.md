# BigButton

누르는 모든 동작의 기본 버튼으로, 높이 56(`touch-primary`) 이상에 우리말 글자를 `ui-button`(20)으로 쓴다.

- `primary`(갈색 채움)는 화면의 주 행동 하나에만 쓴다: 홈의 [이어 읽기], 본문의 [다음 장].
- `secondary`(흰 바탕 + `line-strong` 테두리)는 나머지 전부다.
- 글자는 동사로 끝나는 2~5글자로 쓴다: 이어 읽기, 되돌리기, 다음 장. 아이콘만 있는 버튼은 만들지 않는다.
- `icon`은 글자 앞 장식이며 화면 읽기 기능이 읽지 않는다. `sub`는 아래 줄 보조 설명(`ui-body`)이다.
- 홈 큰 버튼과 절 메뉴는 `size="large"`(72)를 쓴다.
- 버튼 사이는 최소 `space-2`(8)다.
- 비활성은 흐리게 하지 않고 `ink-muted` 글자 + `line` 테두리로 보인다.
- 앱에서는 `Pressable` + `Text`, `accessibilityRole="button"`, `minHeight: touch-primary`로 만든다.
