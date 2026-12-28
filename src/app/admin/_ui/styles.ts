// 관리자 화면이 함께 쓰는 클래스 묶음. 디자인 토큰은 src/app/_design/design.css와 admin.css에 있다.

// 페이지 틀
export const PAGE = 'mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-6 lg:gap-6 lg:px-8 lg:py-8';
export const PAGE_TITLE = 'text-title font-extrabold text-ink lg:text-display';
export const SECTION_TITLE = 'text-heading font-bold text-ink';
export const SUB_TITLE = 'text-label font-bold text-ink';
// 안쪽 여백을 바꿀 땐 CARD_BASE에 p-*를 붙인다.
export const CARD_BASE = 'rounded-card border border-line bg-surface shadow-card';
export const CARD = `${CARD_BASE} p-4 lg:p-5`;
export const MUTED = 'text-body text-ink-3';
export const HINT = 'text-caption font-normal text-ink-3';

// 알림: 오류는 coral-soft 면에 coral-deep 글자(5.8:1), 안내는 pistachio-soft 면에 pistachio-ink 글자(4.7:1)
export const ALERT =
  'rounded-control border border-coral/30 bg-coral-soft px-4 py-3 text-label font-semibold text-coral-deep [overflow-wrap:anywhere]';
export const NOTICE =
  'rounded-control border border-pistachio/40 bg-pistachio-soft px-4 py-3 text-label font-semibold text-pistachio-ink [overflow-wrap:anywhere]';
export const INFO = 'rounded-control border border-line bg-surface px-4 py-3 text-label text-ink-2 [overflow-wrap:anywhere]';

// 입력
export const FIELD = 'flex min-w-0 flex-col gap-1.5 text-label font-semibold text-ink-2';
export const INPUT =
  'h-11 w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 text-body font-normal text-ink transition-[border-color,box-shadow] placeholder:text-ink-3 hover:border-ink-3 focus:border-ink focus:ring-4 focus:ring-ink/10 focus:outline-hidden disabled:cursor-not-allowed disabled:border-line disabled:bg-sunken disabled:text-ink-3';
export const SELECT = `dp-select ${INPUT}`;
export const SELECT_SM =
  'dp-select h-9 min-w-0 rounded-control border border-line-strong bg-surface pl-2.5 text-label text-ink transition-[border-color,box-shadow] hover:border-ink-3 focus:border-ink focus:ring-4 focus:ring-ink/10 focus:outline-hidden disabled:cursor-not-allowed disabled:border-line disabled:bg-sunken disabled:text-ink-3';
export const CHECKBOX = 'size-[18px] shrink-0 cursor-pointer accent-ink disabled:cursor-not-allowed';
export const CHECK_LABEL =
  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface px-3 text-label font-medium text-ink transition-colors hover:bg-cream has-checked:border-ink has-checked:bg-cream has-disabled:cursor-not-allowed has-disabled:opacity-60';
export const FIELDSET = 'flex min-w-0 flex-wrap gap-2 border-0 p-0';
export const LEGEND = 'mb-1.5 p-0 text-label font-semibold text-ink-2';
// 넓은 화면에서 입력란을 여러 칸으로 놓는 폼 격자
export const FORM_GRID = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4';
export const FORM_ACTIONS = 'flex flex-wrap items-center gap-2';

// 버튼: 주(에스프레소), 보조(테두리), 위험(코랄 테두리)
const BTN =
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45';
const MD = 'h-11 px-4 text-label';
const SM = 'h-9 px-3 text-caption';
const PRIMARY = 'bg-ink text-white hover:bg-ink-2 disabled:hover:bg-ink';
const SECONDARY = 'border border-line-strong bg-surface text-ink hover:bg-sunken disabled:hover:bg-surface';
const DANGER =
  'border border-coral-ink/50 bg-surface text-coral-ink hover:bg-coral-soft hover:text-coral-deep disabled:hover:bg-surface disabled:hover:text-coral-ink';
export const BTN_PRIMARY = `${BTN} ${MD} ${PRIMARY}`;
export const BTN_SECONDARY = `${BTN} ${MD} ${SECONDARY}`;
export const BTN_DANGER = `${BTN} ${MD} ${DANGER}`;
export const BTN_PRIMARY_SM = `${BTN} ${SM} ${PRIMARY}`;
export const BTN_SECONDARY_SM = `${BTN} ${SM} ${SECONDARY}`;
export const BTN_DANGER_SM = `${BTN} ${SM} ${DANGER}`;
// 표 칸 안의 작은 보조 버튼(조사 격자의 내리기·다시 올리기)
export const BTN_SECONDARY_XS = `${BTN} h-8 px-2.5 text-caption ${SECONDARY}`;

// 밑줄 링크. 글자 굵기·색을 바꿀 땐 LINK_BASE에 직접 붙인다(LINK에 덧붙이면 겹치는 클래스가 서로 다툰다).
export const LINK_BASE = 'underline decoration-line-strong underline-offset-2 transition-colors hover:decoration-ink';
export const LINK = `${LINK_BASE} font-semibold text-ink`;

// 표: 둥근 카드 안에서 가로로 넘기고, 머리글 줄은 카드 안에서 고정한다.
export const TABLE_WRAP = 'overflow-x-auto rounded-card border border-line bg-surface shadow-card';
// 행이 많아지는 표: 넓은 화면에서는 카드 높이를 화면에 맞추고 그 안에서 세로로 넘겨 머리글을 붙잡아 둔다.
export const TABLE_WRAP_TALL = `${TABLE_WRAP} lg:max-h-[calc(100dvh-11rem)]`;
export const TABLE = [
  'w-full border-separate border-spacing-0 text-left text-body',
  '[&_th]:h-11 [&_th]:border-b [&_th]:border-line [&_th]:bg-cream [&_th]:px-3 [&_th]:text-caption [&_th]:font-semibold [&_th]:whitespace-nowrap [&_th]:text-ink-2',
  '[&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10',
  '[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-3',
  '[&_th:first-child]:pl-4 [&_td:first-child]:pl-4 [&_th:last-child]:pr-4 [&_td:last-child]:pr-4',
  '[&>tbody>tr:last-child>td]:border-b-0 [&>tbody>tr]:transition-colors [&>tbody>tr:not([data-detail]):hover]:bg-cream/70',
].join(' ');
// 숫자·날짜 칸: 오른쪽 맞춤과 고정폭 숫자
export const NUM = 'text-right tabular-nums whitespace-nowrap';
// 표 안에서 펼치는 폼 행. 가로로 넘긴 표에서도 폼이 보이는 자리에 머물도록 왼쪽에 붙인다.
export const DETAIL_CELL = 'bg-cream/60';
export const DETAIL_BOX = 'sticky left-4 max-w-[calc(100vw-4.5rem)] lg:max-w-3xl';

// 불러오는 동안 자리를 잡아 두는 회색 막대
// 모서리를 다르게 줄 땐 SKELETON_BASE에 rounded-*를 붙인다.
export const SKELETON_BASE = 'animate-pulse bg-sunken';
export const SKELETON = `${SKELETON_BASE} rounded-control`;
