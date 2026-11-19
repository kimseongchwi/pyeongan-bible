/* @ds-bundle: {"format":4,"namespace":"Pyeongan","components":[{"name":"BigButton"},{"name":"ReaderBottomBar"},{"name":"ScreenHeader"},{"name":"TestamentTabs"},{"name":"BookGrid"},{"name":"NumberGrid"},{"name":"ContinueCard"},{"name":"VerseRow"},{"name":"VerseActionSheet"},{"name":"ScaleStepper"},{"name":"SegmentedButtons"},{"name":"UndoSnackbar"},{"name":"EmptyState"},{"name":"NoticeBanner"},{"name":"AudioPanel"},{"name":"AiCard"}]} */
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
      h(BigButton, { onClick: props.onPrev }, '이전 장'),
      h(BigButton, { onClick: props.onListen }, '듣기'),
      h(BigButton, { variant: 'primary', onClick: props.onNext }, '다음 장'));
  }

  function ScreenHeader(props) {
    var back = props.backLabel || '처음';
    return h('header', { className: 'pb-header' },
      h('button', { type: 'button', className: 'pb-header__back ui-button', onClick: props.onBack, 'aria-label': back + '으로 돌아가기' },
        h('span', { 'aria-hidden': 'true' }, '← '), back),
      h('h1', { className: 'pb-header__title ui-title' }, props.title),
      h('div', { className: 'pb-header__right' }, props.right || null));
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
        }, on ? '✓ ' + t.label : t.label);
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
      h('p', { className: 'pb-continue__label ui-body' }, props.label || '이어 읽기'),
      h('p', { className: 'pb-continue__ref ui-headline' }, props.reference),
      props.ago ? h('p', { className: 'pb-continue__meta ui-body' }, props.ago) : null,
      h(BigButton, { variant: 'primary', block: true, onClick: props.onContinue }, props.actionLabel || '계속 읽기'));
  }

  function VerseRow(props) {
    var size = props.size || 24;
    var text = props.highlight ? h('mark', { className: 'pb-hl pb-hl--' + props.highlight }, props.text) : props.text;
    return h('p', { className: cx('pb-verse', props.selected && 'is-selected'), 'aria-selected': props.selected ? true : undefined },
      h('span', { className: 'pb-verse__num verse-number' }, props.number),
      h('span', { className: 'pb-verse__text read-' + size }, text));
  }

  function VerseActionSheet(props) {
    var actions = props.actions || [
      { label: '책갈피', icon: '◆' },
      { label: '형광펜', icon: '▬' },
      { label: '메모', icon: '✎' },
      { label: '복사', icon: '⧉' },
      { label: '보내기', icon: '↗' },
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
      props.label ? h('p', { className: 'pb-stepper__label ui-body' }, props.label) : null,
      h(BigButton, { 'aria-label': name + ' 작게', disabled: v <= min, onClick: function () { st[1](Math.max(min, v - 1)); } }, '작게'),
      h('span', { className: 'pb-stepper__value ui-button', 'aria-live': 'polite' }, v + ' / ' + max),
      h(BigButton, { 'aria-label': name + ' 크게', disabled: v >= max, onClick: function () { st[1](Math.min(max, v + 1)); } }, '크게'));
  }

  function SegmentedButtons(props) {
    var options = props.options || [];
    var st = useState(props.value || options[0]);
    return h('div', { className: 'pb-seg', role: 'radiogroup', 'aria-label': props.label },
      props.label ? h('p', { className: 'pb-seg__label ui-body' }, props.label) : null,
      h('div', { className: 'pb-seg__row' },
        options.map(function (o) {
          var on = o === st[0];
          return h('button', {
            key: o, type: 'button', role: 'radio', 'aria-checked': on,
            className: cx('pb-seg__opt', 'ui-button', on && 'is-selected'),
            onClick: function () { st[1](o); if (props.onChange) props.onChange(o); }
          }, on ? '✓ ' + o : o);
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
        h(BigButton, { variant: 'primary', onClick: function () { st[1](!playing); } }, playing ? '■ 멈추기' : '▶ 듣기'),
        h(BigButton, { onClick: props.onNext }, '다음 장')),
      h(SegmentedButtons, { label: '빠르기', options: ['느리게', '보통', '빠르게'], value: props.speed || '보통' }),
      h('div', { className: 'pb-audio__row' },
        h(BigButton, { sub: props.timer || '30분' }, '취침 타이머'),
        h(BigButton, {}, '목소리 바꾸기')));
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
    AiCard: AiCard
  });
})();
