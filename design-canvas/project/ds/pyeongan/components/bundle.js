/* @ds-bundle: {"format":4,"namespace":"Pyeongan","components":[{"name":"BigButton"},{"name":"ReaderBottomBar"},{"name":"ScreenHeader"},{"name":"TestamentTabs"},{"name":"BookGrid"},{"name":"NumberGrid"},{"name":"ContinueCard"},{"name":"VerseRow"},{"name":"VerseActionSheet"},{"name":"ScaleStepper"},{"name":"SegmentedButtons"},{"name":"UndoSnackbar"},{"name":"EmptyState"},{"name":"NoticeBanner"},{"name":"AudioPanel"},{"name":"AiCard"},{"name":"TabBar"}]} */
(function () {
  // React는 그릴 때 찾는다: 번들이 React보다 먼저 실려도 깨지지 않게.
  function h() {
    var R = window.React;
    return R.createElement.apply(R, arguments);
  }

  function useState(initial) {
    return window.React.useState(initial);
  }

  function cx() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  function omit(props, keys) {
    var out = {};
    Object.keys(props).forEach(function (k) {
      if (keys.indexOf(k) === -1) out[k] = props[k];
    });
    return out;
  }

  function BigButton(props) {
    var variant = props.variant || 'secondary';
    var rest = omit(props, ['variant', 'icon', 'sub', 'block', 'size', 'children', 'className']);
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('pb-btn', 'ui-button', 'pb-btn--' + variant, props.block && 'pb-btn--block', props.size === 'large' && 'pb-btn--large', props.className)
    }),
      props.icon ? h('span', { className: 'pb-btn__icon', 'aria-hidden': 'true' }, props.icon) : null,
      h('span', { className: 'pb-btn__text' },
        h('span', { className: 'pb-btn__label' }, props.children),
        props.sub ? h('span', { className: 'pb-btn__sub ui-body' }, props.sub) : null));
  }

  function ReaderBottomBar(props) {
    return h('nav', { className: 'pb-readerbar', 'aria-label': '장 이동' },
      // 기호는 글자 위에 따로 둔다. 글자 옆에 두면 작은 휴대폰(360dp)에서 "■ / 멈추기"처럼 두 줄로 꺾인다(2026-11-21).
      h(BigButton, { icon: '‹', onClick: props.onPrev }, '이전 장'),
      // 듣는 중이면 가운데 버튼이 [■ 멈추기]로 바뀐다(2026-11-21).
      h(BigButton, { icon: props.playing ? '■' : '▶', onClick: props.onListen }, props.playing ? '멈추기' : '듣기'),
      h(BigButton, { icon: '›', variant: 'primary', onClick: props.onNext }, '다음 장'));
  }

  function ScreenHeader(props) {
    // backLabel을 빈 글자로 주면 돌아가기 버튼을 그리지 않는다(탭 바의 첫 화면).
    var back = props.backLabel === undefined ? '뒤로 가기' : props.backLabel;
    // 윗줄: 돌아가기(글자 버튼)와 오른쪽 자리, 아랫줄: 제목. 좁은 폰에서도 제목과 돌아가기가 서로 밀어내지 않는다.
    return h('header', { className: 'pb-header' },
      (back || props.right) ? h('div', { className: 'pb-header__top' },
        back ? h('button', { type: 'button', className: 'pb-header__back ui-button', onClick: props.onBack, 'aria-label': back },
          // 꺾쇠는 '뒤로 가기' 글자와 같은 높이로, 글자 가운데에 맞춘다.
          h('svg', { width: '1.2em', height: '1.2em', viewBox: '0 0 24 24', 'aria-hidden': 'true', style: { flex: 'none', marginLeft: '-0.2em' } },
            h('path', { d: 'M15 5l-7 7 7 7', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' })), back) : h('span', null),
        props.right ? h('div', { className: 'pb-header__right' }, props.right) : null) : null,
      h('h1', { className: 'pb-header__title ui-title' }, props.title));
  }

  function TestamentTabs(props) {
    var st = useState(props.value || 'nt');
    var value = st[0];
    var tabs = [{ id: 'ot', label: '구약 39권' }, { id: 'nt', label: '신약 27권' }];
    return h('div', { className: 'pb-tabs', role: 'tablist', 'aria-label': '구약과 신약' },
      tabs.map(function (t) {
        var on = t.id === value;
        return h('button', {
          key: t.id, type: 'button', role: 'tab', 'aria-selected': on,
          className: cx('pb-tab', 'ui-button', on && 'is-selected'),
          onClick: function () { st[1](t.id); if (props.onChange) props.onChange(t.id); }
        }, on ? h('span', { className: 'pb-check', 'aria-hidden': 'true' }, '✓') : null, t.label);
      }));
  }

  function BookGrid(props) {
    var books = props.books || [];
    return h('div', { className: 'pb-bookgrid' },
      books.map(function (b) {
        var on = b === props.selected;
        return h('button', {
          key: b, type: 'button', 'aria-pressed': on,
          className: cx('pb-book', 'ui-button', on && 'is-selected'),
          onClick: props.onSelect ? function () { props.onSelect(b); } : undefined
        }, on ? '✓ ' + b : b);
      }));
  }

  function NumberGrid(props) {
    var count = props.count || 1;
    var unit = props.unit || '장';
    var cells = [];
    for (var n = 1; n <= count; n++) {
      var on = n === props.selected;
      cells.push(h('button', {
        key: n, type: 'button', 'aria-label': n + unit, 'aria-pressed': on,
        className: cx('pb-num', 'ui-button', on && 'is-selected')
      }, String(n)));
    }
    return h('div', {
      className: 'pb-numgrid',
      role: 'group',
      'aria-label': props.label || (unit + ' 고르기'),
      style: { gridTemplateColumns: 'repeat(' + (props.columns || 5) + ', minmax(0, 1fr))' }
    }, cells);
  }

  function ContinueCard(props) {
    return h('section', { className: 'pb-continue', 'aria-label': '이어 읽기' },
      props.label ? h('p', { className: 'pb-continue__label ui-body' }, props.label) : null,
      h('p', { className: 'pb-continue__ref ui-headline' }, props.reference),
      props.ago ? h('p', { className: 'pb-continue__meta ui-body' }, props.ago) : null,
      h(BigButton, { variant: 'primary', block: true, onClick: props.onContinue }, props.actionLabel || '이어 읽기'));
  }

  function VerseRow(props) {
    var size = props.size || 24;
    var text = props.highlight ? h('mark', { className: 'pb-hl pb-hl--' + props.highlight }, props.text) : props.text;
    return h('p', { className: cx('pb-verse', props.selected && 'is-selected'), 'aria-selected': props.selected ? true : undefined },
      // 책갈피를 넣은 절은 절 번호 바로 앞에 작은 책갈피 표시(primary)를 둔다.
      h('span', { className: 'pb-verse__num verse-number' },
        props.bookmarked ? h('svg', { width: 12, height: 12, viewBox: '0 0 24 24', role: 'img', 'aria-label': '책갈피', style: { marginRight: 2, verticalAlign: '-1px', color: 'var(--primary)' } },
          h('path', { d: 'M6 2h12v20l-6-5-6 5z', fill: 'currentColor' })) : null,
        props.number),
      h('span', { className: 'pb-verse__text read-' + size }, text));
  }

  function VerseActionSheet(props) {
    var actions = props.actions || [
      { label: '책갈피', icon: '◆' },
      { label: '형광펜', icon: '▬' },
      { label: '메모', icon: '✎' },
      { label: '복사', icon: '⧉' },
      { label: '공유', icon: '↗' },
      { label: '쉬운 설명', icon: '?' }
    ];
    return h('div', { className: 'pb-sheet', role: 'dialog', 'aria-label': (props.reference || '선택한 절') + ' 메뉴' },
      props.reference ? h('p', { className: 'pb-sheet__title ui-body' }, props.reference) : null,
      h('div', { className: 'pb-sheet__grid' },
        actions.map(function (a) { return h(BigButton, { key: a.label, icon: a.icon }, a.label); })));
  }

  function ScaleStepper(props) {
    var min = props.min || 1;
    var max = props.max || 6;
    var st = useState(props.value || 3);
    var v = st[0];
    var name = props.label || '글자';
    return h('div', { className: 'pb-stepper', role: 'group', 'aria-label': name + ' 크기' },
      props.label ? h('p', { className: 'pb-stepper__label ui-title' }, props.label) : null,
      h(BigButton, { 'aria-label': name + ' 작게', disabled: v <= min, onClick: function () { st[1](Math.max(min, v - 1)); } }, '작게'),
      h('span', { className: 'pb-stepper__value ui-button', 'aria-live': 'polite' }, v + ' / ' + max),
      h(BigButton, { 'aria-label': name + ' 크게', disabled: v >= max, onClick: function () { st[1](Math.min(max, v + 1)); } }, '크게'));
  }

  function SegmentedButtons(props) {
    var options = props.options || [];
    var st = useState(props.value || options[0]);
    // columns를 주면 여러 줄로 놓는다(내 정보의 7칸은 2열). 마지막 줄의 남는 칸은 줄을 꽉 채운다.
    var cols = Number(props.columns) || 0;
    return h('div', { className: 'pb-seg', role: 'radiogroup', 'aria-label': props.label },
      props.label ? h('p', { className: 'pb-seg__label ui-title' }, props.label) : null,
      h('div', { className: cx('pb-seg__row', cols && 'pb-seg__row--wrap'), style: cols ? { gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))' } : undefined },
        options.map(function (o) {
          var on = o === st[0];
          return h('button', {
            key: o, type: 'button', role: 'radio', 'aria-checked': on,
            className: cx('pb-seg__opt', 'ui-button', on && 'is-selected'),
            onClick: function () { st[1](o); if (props.onChange) props.onChange(o); }
          }, on ? h('span', { className: 'pb-check', 'aria-hidden': 'true' }, '✓') : null, o);
        })));
  }

  function UndoSnackbar(props) {
    var label = props.actionLabel || '되돌리기';
    return h('div', { className: 'pb-snackbar', role: 'status' },
      h('p', { className: 'pb-snackbar__msg ui-body' }, props.message || '지웠어요'),
      h('button', { type: 'button', className: 'pb-snackbar__action ui-button', onClick: props.onUndo },
        props.seconds ? label + ' (' + props.seconds + '초)' : label));
  }

  function EmptyState(props) {
    return h('div', { className: 'pb-empty' },
      h('p', { className: 'pb-empty__title ui-button' }, props.title),
      props.body ? h('p', { className: 'pb-empty__body ui-body' }, props.body) : null,
      props.actionLabel ? h(BigButton, { onClick: props.onAction }, props.actionLabel) : null);
  }

  function NoticeBanner(props) {
    return h('aside', { className: 'pb-notice', role: 'note' },
      h('p', { className: 'pb-notice__text ui-body' }, props.children),
      props.actionLabel ? h('button', { type: 'button', className: 'pb-notice__action ui-button', onClick: props.onAction }, props.actionLabel + ' ↗') : null);
  }

  function AudioPanel(props) {
    var st = useState(true);
    var playing = st[0];
    return h('section', { className: 'pb-audio', 'aria-label': '듣기' },
      h('p', { className: 'pb-audio__now ui-body' }, (props.reference || '요한복음 3장') + ' · ' + (props.verse || 16) + '절 ' + (playing ? '읽는 중' : '멈춤')),
      h('div', { className: 'pb-audio__transport' },
        h(BigButton, { onClick: props.onPrev }, '이전 장'),
        h(BigButton, { variant: 'primary', onClick: function () { st[1](!playing); } }, playing ? '멈추기' : '듣기'),
        h(BigButton, { onClick: props.onNext }, '다음 장')),
      h(SegmentedButtons, { label: '빠르기', options: ['느리게', '보통', '빠르게'], value: props.speed || '보통' }),
      // 취침 타이머는 누를 때마다 끄기 → 15분 → 30분 → 60분. 목소리 바꾸기는 휴대폰 설정에 맡긴다(2026-11-21).
      h('div', { className: 'pb-audio__row' },
        h(BigButton, { sub: props.timer || '30분' }, '취침 타이머'),
        h(BigButton, { onClick: props.onClose }, '듣기 끝내기')));
  }

  // 탭 아이콘(24px, 선 그림). 고른 탭은 면을 채운다. 아이콘 세트를 정하면 바꾼다.
  var TAB_ICONS = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    bible: 'M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2zM12 6.5v14',
    search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21',
    records: 'M6 3.5h12v17l-6-4-6 4z'
  };
  function tabIcon(id, on) {
    var d = TAB_ICONS[id] || TAB_ICONS.home;
    return h('svg', { width: 26, height: 26, viewBox: '0 0 24 24', fill: on && id !== 'search' ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: on ? 2.4 : 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' },
      h('path', { d: d }));
  }

  function TabBar(props) {
    var items = props.items || [
      { id: 'home', label: '홈' },
      { id: 'bible', label: '성경' },
      { id: 'search', label: '검색' },
      { id: 'records', label: '내 정보' }
    ];
    var st = useState(props.value || items[0].id);
    return h('nav', { className: 'pb-tabbar', 'aria-label': '주요 화면' },
      items.map(function (t) {
        var on = t.id === st[0];
        return h('button', {
          key: t.id, type: 'button', 'aria-current': on ? 'page' : undefined,
          className: cx('pb-tabbar__item', 'ui-button', on && 'is-selected'),
          onClick: function () { st[1](t.id); if (props.onChange) props.onChange(t.id); }
        }, h('span', { className: 'pb-tabbar__icon', 'aria-hidden': 'true' }, tabIcon(t.id, on)), h('span', { className: 'pb-tabbar__label' }, t.label));
      }));
  }

  function AiCard(props) {
    var refs = props.citations || [];
    return h('section', { className: 'pb-ai', 'aria-label': 'AI 도움말, 성경 본문이 아닙니다' },
      h('p', { className: 'pb-ai__badge ui-body' }, 'AI 도움말 · 성경 본문이 아닙니다'),
      h('div', { className: 'pb-ai__body ui-body' }, props.children),
      refs.length ? h('div', { className: 'pb-ai__refs' },
        h('span', { className: 'pb-ai__refs-label ui-body' }, '함께 볼 구절'),
        refs.map(function (c) { return h('button', { key: c, type: 'button', className: 'pb-chip ui-button' }, c); })) : null,
      props.source ? h('p', { className: 'pb-ai__source ui-body' }, '참고: ' + props.source) : null,
      h('div', { className: 'pb-ai__actions' },
        h(BigButton, { onClick: props.onReport }, '이 설명이 이상해요'),
        h(BigButton, { onClick: props.onMore }, '더 물어보기')));
  }

  window.Pyeongan = Object.assign(window.Pyeongan || {}, {
    BigButton: BigButton,
    ReaderBottomBar: ReaderBottomBar,
    ScreenHeader: ScreenHeader,
    TestamentTabs: TestamentTabs,
    BookGrid: BookGrid,
    NumberGrid: NumberGrid,
    ContinueCard: ContinueCard,
    VerseRow: VerseRow,
    VerseActionSheet: VerseActionSheet,
    ScaleStepper: ScaleStepper,
    SegmentedButtons: SegmentedButtons,
    UndoSnackbar: UndoSnackbar,
    EmptyState: EmptyState,
    NoticeBanner: NoticeBanner,
    AudioPanel: AudioPanel,
    AiCard: AiCard,
    TabBar: TabBar
  });
})();
