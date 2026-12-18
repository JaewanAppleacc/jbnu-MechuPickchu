"""웹서비스설계 Term Project 보고서(docs/report.pdf) 생성기.

python3 -m pip install reportlab && python3 scripts/render-report.py
"""
import os
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.graphics.shapes import Drawing, Line, Polygon, Rect, String
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / 'docs' / 'report.pdf'
FONT = os.environ.get('REPORT_FONT_PATH', '/System/Library/Fonts/Supplemental/AppleGothic.ttf')
pdfmetrics.registerFont(TTFont('Gothic', FONT))

INK = HexColor('#20241f')
MUTED = HexColor('#5d645b')
ACCENT = HexColor('#1f5c46')
LINE = HexColor('#cfd8d1')
FILL = HexColor('#eef4f0')
WIDTH = A4[0] - 88


def style(name, size, lead, color=INK, **extra):
    return ParagraphStyle(name, fontName='Gothic', fontSize=size, leading=lead,
                          textColor=color, wordWrap='CJK', **extra)


BODY = style('body', 9.6, 14.6, spaceAfter=5)
CELL = style('cell', 8.4, 11.8)
H1 = style('h1', 15, 20, ACCENT, spaceBefore=8, spaceAfter=7, keepWithNext=1)
H2 = style('h2', 11, 15, ACCENT, spaceBefore=6, spaceAfter=4, keepWithNext=1)
TITLE = style('title', 26, 32, spaceAfter=4)
SUB = style('sub', 9.6, 14, MUTED, spaceAfter=10)

story = []


def p(text, st=BODY):
    story.append(Paragraph(escape(text), st))


def table(widths, rows):
    data = [[Paragraph(escape(value), CELL) for value in row] for row in rows]
    t = Table(data, colWidths=[w * WIDTH for w in widths], repeatRows=1)
    t.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.5, LINE),
        ('BACKGROUND', (0, 0), (-1, 0), FILL),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t)
    story.append(Spacer(1, 6))


def box(d, x, y, w, h, title, lines):
    d.add(Rect(x, y, w, h, rx=5, ry=5, fillColor=FILL, strokeColor=ACCENT, strokeWidth=0.8))
    d.add(String(x + 8, y + h - 14, title, fontName='Gothic', fontSize=9.5, fillColor=ACCENT))
    for i, text in enumerate(lines):
        d.add(String(x + 8, y + h - 29 - i * 12, text, fontName='Gothic', fontSize=8, fillColor=INK))


def arrow(d, x1, y1, x2, y2, label='', lx=None, ly=None):
    d.add(Line(x1, y1, x2, y2, strokeColor=INK, strokeWidth=0.8))
    if x1 == x2:
        s = 4 if y2 > y1 else -4
        d.add(Polygon([x2, y2, x2 - 3, y2 - s, x2 + 3, y2 - s], fillColor=INK, strokeColor=INK))
    else:
        s = 4 if x2 > x1 else -4
        d.add(Polygon([x2, y2, x2 - s, y2 + 3, x2 - s, y2 - 3], fillColor=INK, strokeColor=INK))
    if label:
        d.add(String(lx if lx is not None else (x1 + x2) / 2, ly if ly is not None else y1 + 4, label,
                     fontName='Gothic', fontSize=7.5, fillColor=MUTED, textAnchor='middle'))


def erd():
    d = Drawing(WIDTH, 172)
    box(d, 0, 58, 108, 80, 'User (Auth)', ['PK uid', 'email', '비밀번호 해시는', 'Firebase가 관리'])
    box(d, 154, 30, 146, 134, 'MealPlan (Firestore)', [
        'PK date_lunch|dinner', 'FK uid (문서 경로)', 'date, meal', 'FK restaurantId', 'note (160자 이하)',
        'createdAt, updatedAt', 'completedAt (선택)'])
    box(d, 362, 84, 145, 80, 'Menu (정적 카탈로그)', ['PK id', 'FK venueId', 'menu, price, times', 'traits, avoid'])
    box(d, 362, 0, 145, 66, 'Venue (정적 카탈로그)', ['PK venueId', '상호, 주소, 좌표', '영업 상태, 출처'])
    arrow(d, 108, 98, 154, 98, '1 : N')
    arrow(d, 300, 120, 362, 120, 'N : 1')
    arrow(d, 434, 84, 434, 66, 'N : 1', lx=452, ly=72)
    story.append(d)
    story.append(Spacer(1, 6))


def states():
    d = Drawing(WIDTH, 118)
    box(d, 0, 42, 82, 40, '없음', ['슬롯이 비어 있음'])
    box(d, 190, 42, 112, 40, '계획', ['completedAt = null'])
    box(d, 400, 42, 107, 40, '완료', ['completedAt = 서버시각'])
    arrow(d, 82, 70, 190, 70, '저장 (중복이면 거절)')
    arrow(d, 190, 52, 82, 52, '삭제', ly=43)
    arrow(d, 302, 70, 400, 70, '먹었어요 (오늘 이전)')
    arrow(d, 400, 52, 302, 52, '완료 취소', ly=43)
    d.add(String(246, 96, '메뉴·메모 수정 가능 (완료 상태에서는 거절)', fontName='Gothic', fontSize=8,
                 fillColor=INK, textAnchor='middle'))
    d.add(String(453, 26, '완료 상태에서도 소유자 삭제 가능', fontName='Gothic', fontSize=8,
                 fillColor=INK, textAnchor='middle'))
    story.append(d)


# ---------------------------------------------------------------- 01
p('메추픽추', TITLE)
p('전북대 점심·저녁 메뉴 추천과 식사 계획 서비스 · 웹서비스설계 한국어 분반 Term Project · '
  '최재완(202422572) · 개인 프로젝트 · 2026년 12월 18일', SUB)
table([0.2, 0.8], [
    ['항목', '내용'],
    ['배포 주소', 'http://113.198.66.75:21218/ (JCloud)'],
    ['저장소', 'https://github.com/JaewanAppleacc/jbnu-MechuPickchu (main). 제출 커밋 SHA와 시연 계정은 LMS 작성란에 기재'],
    ['기술', 'React, Vite, MapLibre, Firebase Authentication, Cloud Firestore, Security Rules, Nginx, GitHub Actions'],
])
p('01 서비스 소개와 범위', H1)
p('사용자: 전북대 전주캠퍼스 학생. 문제: 점심·저녁마다 무엇을 먹을지 정하기 어렵고, 방금 먹은 메뉴가 다시 '
  '추천되면 도움이 되지 않는다. 한 문장 정의: 학생이 취향 조건으로 주변 식당 메뉴를 추천받아 끼니 계획으로 '
  '저장하고, 먹은 기록을 다음 추천에서 제외하는 서비스다.')
p('핵심 흐름: 로그인 → 큰 특성 0~3개와 세부 특성 선택 → 최대 5곳 추천(또는 무작위 추첨) → 지도·도보 경로 확인 '
  '→ 계획 저장 → 수정·삭제 → 먹었어요 → 최근 7일 동일 메뉴 제외 추천.')
table([0.5, 0.5], [
    ['구현한 기능', '구현하지 않은 기능'],
    ['이메일 회원가입·로그인·로그아웃', '관리자 화면·역할(소유권 기반 권한만 사용)'],
    ['식당 100곳, 공개 메뉴 567개, 특성 56개 기반 추천', '예약·결제, 리뷰, 실시간 메뉴·영업 정보 갱신'],
    ['개인 식사 계획 등록·조회·수정·삭제·완료', '현재 위치 기준 경로(출발지는 공과대학 7호관 고정)'],
    ['공과대학 7호관 출발 도보 경로와 예상 시간', '자체 REST API 서버, 자체 도메인 TLS'],
])

# ---------------------------------------------------------------- 02
p('02 설계', H1)
p('구성', H2)
p('브라우저(React) → Firebase Authentication(HTTPS, 로그인·ID 토큰) → Cloud Firestore API(HTTPS, 토큰 검증 후 '
  'Security Rules 평가) → 저장. JCloud의 Nginx는 빌드된 화면 파일을 제공한다. 별도의 자체 API 서버를 두지 않고, '
  '서버 측 인증·권한·상태 검사는 Firebase가 실행하는 firestore.rules가 담당한다. 화면에서 버튼을 숨기거나 '
  '클라이언트 코드를 바꿔도 Rules를 통과하지 못한 요청은 저장되지 않는다.')
p('ERD', H2)
erd()
p('User와 MealPlan은 users/{uid}/mealPlans/{슬롯} 경로로 연결한다. Menu와 Venue는 저장소에 포함한 읽기 전용 '
  '데이터이므로 DB에 넣지 않았다.')
p('핵심 상태전이도', H2)
states()
p('주요 API (Firebase SDK 호출)와 실행 주체·조건', H2)
table([0.27, 0.15, 0.58], [
    ['동작 · 호출', '실행 주체', '서버에서 검사하는 조건'],
    ['가입·로그인·로그아웃\nAuth signUp / signIn / signOut', '누구나', 'Firebase Auth가 이메일·비밀번호를 검증한다. 비밀번호는 Firebase가 해시해 보관하며 Firestore에는 저장하지 않는다.'],
    ['조회·구독\nonSnapshot(mealPlans)', '소유자', 'request.auth.uid == 경로의 uid'],
    ['저장\nrunTransaction: get → set', '소유자', '소유권, 필수·허용 필드, 날짜 형식, 끼니 값, 문서 ID = 날짜+끼니, 메모 160자, createdAt·updatedAt = 서버 시각, 완료 상태로 생성 불가. 같은 슬롯 재저장은 트랜잭션에서 거절'],
    ['수정\nrunTransaction: get → update', '소유자', '메뉴·메모·갱신 시각만 변경 가능. 완료 상태면 거절'],
    ['완료·취소\nupdateDoc(completedAt)', '소유자', 'completedAt은 null 또는 서버 시각. 한국 날짜 기준 미래 계획은 완료 거절'],
    ['삭제\ndeleteDoc', '소유자', '소유권'],
])

# ---------------------------------------------------------------- 03
p('03 구현과 설계 결정', H1)
table([0.3, 0.7], [
    ['선택', '이유'],
    ['Firebase Auth + Firestore Rules', '비밀번호 처리와 토큰 검증을 직접 만들지 않고, 소유권·상태 규칙을 데이터 가까이에서 강제한다. 대신 카탈로그 존재 여부처럼 Rules로 표현하기 어려운 검사는 제한된다.'],
    ['문서 ID = 날짜_끼니 + 트랜잭션', '하루 한 끼 한 계획이라는 규칙을 ID로 표현한다. 중복 요청이 동시에 와도 두 번째 문서가 생기지 않는다.'],
    ['단일 문서 상태 변경', '완료·수정은 문서 하나만 바꾸므로 여러 데이터의 부분 저장 문제가 생기지 않는다. 다중 문서 복구 시나리오는 해당 없음.'],
    ['정적 식당 카탈로그', '공개 자료는 자주 바뀌지 않아 빌드에 포함했다. 갱신하려면 다시 배포해야 한다.'],
    ['추천 로직 분리', 'src/dining.js(필터·정렬), src/diningFlow.js(화면 상태), src/mealPlan.js(계획 검증), src/plansRepository.js(저장)를 분리해 화면 없이 테스트한다.'],
    ['도보 경로 사전 계산', 'OpenStreetMap 도보망으로 7호관 남쪽 출입구에서의 경로를 미리 계산해 외부 길찾기 API 없이 표시한다.'],
])
p('재사용 범위', H2)
p('이 저장소는 같은 학기 초급프로젝트 과목에 작성자가 만든 "전북대 한 끼" 코드를 확장한 것이다(같은 Git 이력을 가진다).')
table([0.5, 0.5], [
    ['가져온 부분(12월 15~16일)', '이번에 새로 만들거나 바꾼 부분(12월 18일)'],
    ['인트로와 지도, 특성 선택 추천, Firebase 로그인, 계획 CRUD, 중복 방지, 완료 기록, 최근 메뉴 제외, Security Rules 기본형', '가상 식당 90곳 중심의 시연 데이터(100곳·305메뉴)를 공개 자료 기반 100곳·567메뉴로 교체, 추천 최대 5곳, 카운트다운 추첨, 큰 식당 정보창, 7호관 출발 도보 경로, 카드 UI 개선, 서비스명 변경, 관련 테스트와 Rules 테스트의 메뉴 ID 갱신'],
])
p('변경 이유: 가상 데이터로는 실제 점심 결정을 도울 수 없고, 추천 다음에 "어떻게 가는가"까지 이어지지 않았기 때문이다.')
p('개발 중 해결한 문제', H2)
table([0.45, 0.55], [
    ['문제', '원인과 수정'],
    ['개발 화면(5173)에서 시연 계정 로그인이 실패', '로컬 에뮬레이터에 연결돼 있었다. 실제 프로젝트 설정을 읽도록 고치고 로그인과 기록을 다시 확인했다.'],
    ['추천 화면에서 로그인할 방법이 없음', '추천 창과 지도 화면에 로그인 버튼을 추가했다.'],
    ['배포 서버에서 지도 워커(.mjs)가 로드되지 않을 수 있음', 'Nginx가 .mjs를 application/javascript로 응답하도록 설정하고 응답 헤더를 확인했다.'],
    ['기존 시연 기록이 사라진 메뉴 ID를 참조', '새 카탈로그의 메뉴 ID로 교체했다.'],
])

# ---------------------------------------------------------------- 04
p('04 검증 결과', H1)
p('자동화 테스트(2026-12-18, Node.js 24): npm test 12개 통과(추천 필터·정렬, 화면 상태 전이, 카탈로그, 도보 경로, '
  '계획 검증, 최근 식사). Firestore 에뮬레이터 Rules 통합 테스트 1개 통과(CRUD·구독·중복·비로그인/타인 거절·완료 '
  '상태를 한 시나리오에서 검사). 실제 Firebase 설정의 배포 빌드(npm run build:jcloud) 성공. 같은 테스트와 빌드를 '
  'GitHub Actions(.github/workflows/ci.yml)에서 실행한다.')
table([0.23, 0.24, 0.2, 0.33], [
    ['준비 상태', '수행 동작', '예상 결과', '실제 결과·근거'],
    ['배포 화면, 비로그인', '맛·식감·조리 방식과 세부 특성 선택', '조건에 맞는 추천', '통과. 5곳과 메뉴 표시(화면)'],
    ['추천 5곳', '지도 표시 후 핀 열기', '정보창과 경로·시간', '통과. 순두부찌개, 7호관 출발 도보 약 14분(화면)'],
    ['시연 A 로그인', '빈 점심 슬롯에 저장', '저장·목록 반영', '통과(화면)'],
    ['같은 슬롯에 계획 있음', '다시 저장', '거절, 기존 유지', '통과. 중복 안내(화면), Rules 테스트'],
    ['저장된 계획', '메모 수정', '문서 갱신', '통과(화면)'],
    ['A 로그인·기록 있음', '새로고침, 재로그인', '인증·기록 유지', '통과(화면, SDK)'],
    ['A의 계획', 'B·비로그인이 읽기·쓰기·삭제', '거절, 데이터 유지', '통과. 에뮬레이터, 실제 Firebase는 B 읽기 거절'],
    ['완료된 계획', '메뉴·메모 수정', '거절', '통과. Rules 테스트, 실제 저장소'],
    ['미래 계획', '먹었어요 요청', '거절', '통과. Rules 테스트'],
    ['검증용 계획', '삭제', '문서 없음', '통과. 실제 저장소'],
    ['잘못된 날짜·끼니·긴 메모', '생성 함수와 Rules 호출', '입력 거절', '통과. 도메인·Rules 테스트'],
    ['저장 중 네트워크 오류', '트랜잭션 실패', '부분 저장 없음', '단일 문서 트랜잭션이라 부분 저장이 없다. 오류 상황을 주입한 별도 테스트는 하지 않았다.'],
])
p('알려진 오류·제한사항', H2)
for text in [
    '메뉴 ID가 카탈로그에 실제로 있는지와 그 메뉴의 식사 시간은 클라이언트에서만 검사한다. Rules는 ID 형식만 검사한다.',
    'Rules의 날짜 검사는 형식 검사라서 2월 31일 같은 값을 직접 요청하면 저장될 수 있다(화면과 생성 함수는 거절).',
    '음식점 기본정보의 영업 상태는 2025년 6월, 공공 메뉴 가격은 2022년 4월 기준이다. 특성·제외 조건은 메뉴명에서 추정하며 알레르기는 매장 확인이 필요하다.',
    '도보 시간은 분당 75m를 가정한 추정이며 실시간 통행 상황을 반영하지 않는다.',
    '배포 주소는 HTTP다(Firebase 통신은 HTTPS). 번들이 커서 첫 로딩이 느릴 수 있고, 외부 지도 타일이 필요하다. 모바일 전 화면 조합은 검증하지 않았다.',
]:
    p('· ' + text)

# ---------------------------------------------------------------- 05
p('05 기여와 자료 활용', H1)
p('최재완(개인 프로젝트): 주제와 사용 흐름 결정, 추천 조건·화면 요구사항 작성, 화면을 사용해 보며 문제 발견과 '
  '수정 지시, Firebase·JCloud 계정 설정, 배포와 제출.')
p('AI 활용: ChatGPT Codex로 화면·추천·저장·테스트 코드와 문서를 작성하고 배포를 진행했다. Claude Code로 마감 '
  '전 테스트·빌드 재실행, 배포본 일치 확인, 이 보고서의 정리를 했다. AI 결과는 화면 확인과 테스트로 검토했고, '
  '예를 들어 로그인 버튼 누락과 시연 계정 로그인 실패는 직접 사용해 발견한 뒤 수정하게 했다.')
table([0.3, 0.7], [
    ['외부 자료', '활용과 출처'],
    ['식당·메뉴', '전주시 음식점 기본정보 data.go.kr/data/15076735, 메뉴정보 data.go.kr/data/15076737, 개별 매장 공개 메뉴(11곳)'],
    ['지도', 'Esri World Imagery, OpenStreetMap(ODbL) 도로·건물·도보망'],
    ['UI 참고', 'superlocaldesign.com, 6g-studio.com, cipher.tv (코드를 복사하지 않고 구성을 참고)'],
    ['사진·글꼴', 'Wikimedia Commons 음식 사진(저자·라이선스는 README), 생성 이미지 4장, 신정문 야경 편집본, Gowun Dodum(OFL)'],
])


def footer(canvas, doc):
    canvas.setFont('Gothic', 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(44, 28, '메추픽추 · 웹서비스설계 Term Project · 최재완 202422572')
    canvas.drawRightString(A4[0] - 44, 28, str(doc.page))


document = SimpleDocTemplate(str(OUTPUT), pagesize=A4, leftMargin=44, rightMargin=44,
                             topMargin=44, bottomMargin=48, title='메추픽추 · 웹서비스설계 Term Project 보고서',
                             author='최재완')
document.build(story, onFirstPage=footer, onLaterPages=footer)
print(OUTPUT)
