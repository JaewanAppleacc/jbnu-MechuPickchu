# 메추픽추

전북대학교 전주캠퍼스 신정문 야경으로 시작하는 점심·저녁 추천과 식사 계획 서비스입니다.

과제 보고서는 [docs/report.pdf](docs/report.pdf)에 있습니다.

JCloud 배포 사이트: [http://113.198.66.75:21218/](http://113.198.66.75:21218/)

## 실행

Node.js 24와 Java 21 이상을 준비합니다. 두 터미널에서 같은 프로젝트 디렉터리를 사용합니다.

```sh
npm ci
npm run emulators
```

```sh
npm run dev
```

개발 기본 설정은 로컬 Firebase Authentication(9099)과 Firestore(8080)에 연결합니다. 테스트 계정은 앱에서 임시 이메일·비밀번호로 가입할 수 있습니다. 로컬 에뮬레이터를 종료하면 기본 설정에서는 데이터가 초기화됩니다.

## 핵심 흐름

1. 점심 또는 저녁을 고르고 맛, 식감, 온도, 조리 방식 등 10개 기준 중 원하는 것을 선택합니다. 세 번째 선택에서 자동 이동합니다. 하단 버튼으로 바로 넘어가면 0개 선택 시 전체 기준, 1~2개 선택 시 해당 기준의 세부 특성을 볼 수 있습니다.
2. 예산·지역·제외 조건으로 범위를 좁히고, 결과를 일치순 또는 가격순으로 정렬합니다. **이 식당의 다른 메뉴**에서 같은 시간·예산·제외 조건에 맞는 메뉴로 바꿀 수 있습니다. 지도에 표시할 후보를 고르면 창이 닫히고, 각 번호 핀에서 선택한 메뉴명을 확인할 수 있습니다.
3. 결과에서 **계획에 담기**를 선택하고 이메일로 로그인합니다. 날짜와 식사 시간을 확인한 뒤 저장합니다.
4. **내 식사 계획**에서 목록과 상세를 조회하고 메뉴·메모를 수정하거나 삭제합니다. 같은 날의 같은 식사는 한 건만 저장할 수 있습니다.

## 식당과 메뉴 출처

전북대 전주캠퍼스 신정문에서 직선거리 2km 이내 식당 100곳의 공개 메뉴 567개를 `src/restaurantData.js`에 담았습니다. 전주시 음식점 자료의 상호·주소·좌표·영업 상태를 기준으로 상호가 일치하는 메뉴 자료를 연결했습니다. 89곳은 2022년 4월 전주시 자료에 공개된 메뉴명과 가격을, 11곳은 개별 매장 메뉴 페이지에 공개된 값을 사용합니다. 각 추천 결과에서 메뉴 출처를 열 수 있습니다. [전주시 음식점 기본정보](https://www.data.go.kr/data/15076735/fileData.do) · [전주시 음식점 메뉴정보](https://www.data.go.kr/data/15076737/fileData.do)

음식점 기본정보의 영업 상태는 2025년 6월 기준입니다. 가격과 영업시간은 방문 전 매장에서 확인해 주세요. 추천 특성과 제외 조건은 메뉴명으로 추정하며, 메뉴에 최소 주문 인원이 표시된 경우 인원 필터에 반영합니다. 알레르기 관련 재료는 매장에서 확인해 주세요.

## 테스트와 구조

```sh
npm test
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run test:rules
npm run build
```

규칙 테스트는 실행 중인 에뮬레이터를 사용합니다. 소유자 CRUD, 중복 거절, 비로그인 및 타인 접근 거절을 검증합니다. GitHub Actions 설정은 `.github/workflows/ci.yml`에 있습니다.

- 추천 · `src/dining.js`의 명세와 정렬 전략, `src/diningFlow.js`의 선택·결과 화면 상태 전이
- 계획 · `src/mealPlan.js`의 계획 생성 및 명령, `src/firebaseClient.js`의 인증 어댑터
- 저장 · `src/plansRepository.js`의 생성 트랜잭션과 실시간 구독, `firestore.rules`의 소유권 검사
- 계획 경로 · `users/{uid}/mealPlans/{YYYY-MM-DD}_{lunch|dinner}`

## Firebase 및 JCloud

현재 배포 주소는 **[http://113.198.66.75:21218/](http://113.198.66.75:21218/)** 입니다. JCloud의 기존 포트 포워딩으로 외부 `21218`번 포트가 인스턴스 `10.0.1.218`의 HTTP `80`번 포트에 연결되고, Nginx가 프로덕션 빌드를 제공합니다. 임시 터널을 거치지 않으며 SSH 터미널을 닫아도 서비스가 유지됩니다. 채점 기간 동안 JCloud 인스턴스는 실행 상태로 유지합니다.

2026년 12월 16일 외부 HTTP 요청에서 배포 HTML이 로컬 빌드와 일치하고 JavaScript·CSS가 정상 응답하는지 확인했습니다. HTTP 접속에서는 브라우저의 현재 위치 권한이 제한될 수 있어 내 위치 기반 거리 안내는 사용할 수 없을 수 있습니다. 테스트 계정과 비밀번호는 공개 저장소에 올리지 않고 LMS 제출란에 제공합니다.

1. 과제용 Firebase 프로젝트에서 웹 앱과 Firestore 데이터베이스를 생성합니다.
2. `.env.example`을 `.env.jcloud.local`로 복사하고 Firebase 웹 앱 설정을 입력합니다. `VITE_USE_FIREBASE_EMULATORS=false`를 사용합니다. 이 설정은 로컬 개발 에뮬레이터에 영향을 주지 않습니다.
3. `npx --yes firebase-tools@15.40.0 deploy --only auth,firestore:rules --project 실제_프로젝트_ID`로 이메일·비밀번호 로그인 및 Firestore 규칙을 적용합니다.
4. `npm run build:jcloud` 후 JCloud 웹 서버에서 `dist/`를 정적으로 제공합니다. 이 명령은 Firebase 웹 앱 설정이 없거나 에뮬레이터를 가리키면 빌드를 중단합니다. 배포 도메인으로 접속해 이메일 로그인과 저장·수정·삭제를 확인합니다.
5. 배포에서 A·B 테스트 계정을 각각 만들어 본인과 타인 권한을 시연하고, 계정 정보는 LMS의 제출란에 기재합니다.

## 지도와 사진

- 신정문 사진은 사용자가 첨부한 야경을 편집해 사용했습니다. 시작 지점은 [전북대학교 신정문](https://www.openstreetmap.org/way/1228643053)입니다.
- 지도는 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c)를 표시합니다. 도로·건물 형상은 [OpenStreetMap](https://www.openstreetmap.org/copyright) ODbL 데이터입니다.
- 초기 특성 선택 화면의 원형 오브젝트와 색 전환은 [Superlocal](https://www.superlocaldesign.com/en) 홈을 참고했습니다. 현재 큰 특성은 사진 카드로 배치하며 세부 특성과 같은 크기의 창에 표시합니다.
- 큰 특성 카드의 입체 움직임과 추천 단계 전환은 [6G Studio](https://6g-studio.com/)에서 참고했습니다. 초기 화면의 어두운 바탕과 사진 배열은 [Cipher](https://cipher.tv/)를 참고했습니다.

### 음식 참고 사진

사진은 실제 추천 식당의 메뉴 사진과 연결되지 않습니다. 화면용으로 압축·리사이즈했고 화면에서 일부가 잘릴 수 있습니다.

- 맛 · [Tteokbokki](https://commons.wikimedia.org/wiki/File:Tteokbokki.JPG), Popo le Chien, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- 식감 · [Korean Kimchi Mandu](https://commons.wikimedia.org/wiki/File:Korean_Kimchi_Mandu.jpg), Hankook12, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- 온도 · [Naengmyeon](https://commons.wikimedia.org/wiki/File:Korean_noodles-Naengmyeon-01.jpg), yoppy, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- 조리 방식 · [김치찌개](https://commons.wikimedia.org/wiki/File:Korean_stew_dish_-_Kimchi-jjigae_Kimchi_Stew_2019_(01).jpg), 한국농수산식품유통공사, [공공누리 제1유형](https://www.kogl.or.kr/info/license.do)
- 주재료 · [Korean Bibimbap](https://commons.wikimedia.org/wiki/File:Korean_Bibimbap.jpg), Shene81, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- 식사 스타일 · [Bibimbap, Kimchi, Jjigae, Banchan](https://commons.wikimedia.org/wiki/File:Korean.food-Bibimbap.Kimchi.Jjigae.Banchan.jpg), kk+, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- 음식 종류·포만감·메뉴 형태·먹는 상황의 사진은 화면에 사용할 음식 참고 이미지로 생성했습니다.
- 한글 글꼴은 [Gowun Dodum](https://fonts.google.com/specimen/Gowun+Dodum)을 사용합니다. [라이선스](src/fonts/GowunDodum-OFL.txt)를 포함했습니다.

## 최근 식사와 제외 추천

로그인한 뒤 내 식사 계획의 ‘먹었어요’를 누르면 최근 7일 식사 목록에 표시됩니다. 목록 아래 ‘최근 먹은 메뉴 빼고 추천’을 누르면 동일한 메뉴명을 가진 후보가 모든 식당에서 제외됩니다. 추천 창 상단에서 제외 조건을 끌 수 있습니다. 미래 계획은 완료할 수 없고 완료한 계획은 완료 취소 후 수정할 수 있습니다. 식사 날짜는 한국 시간을 기준으로 계산합니다.
