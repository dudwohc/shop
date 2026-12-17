# 바람상점

## 소개

바람상점은 교육용 쇼핑몰입니다. 상품 목록, 검색, 장바구니와 로컬 개발용 회원가입·로그인 기능이 있습니다. 실제 결제와 주문 접수는 제공하지 않습니다. 회원가입을 시험할 때는 가상 계정만 사용하세요.

## 파일 역할

| 파일 | 역할 |
|---|---|
| `README.md` | 프로젝트 소개와 실행, 테스트, 배포 정보를 안내합니다. |
| `.env.example` | 비밀값 환경 변수의 빈 예시를 제공합니다. |
| `.github/copilot-instructions.md` | Copilot이 이 프로젝트에서 따를 작업 지침입니다. |
| `.github/workflows/ci.yml` | GitHub Actions에서 의존성을 설치하고 테스트한 뒤, `main`에 push되면 GitHub Pages로 배포합니다. |
| `.gitignore` | `.env`, `node_modules/`, SQLite 데이터베이스 파일이 Git에 포함되지 않게 합니다. |
| `public/js/app.js` | 상품 화면, 검색, 장바구니 화면 동작을 처리합니다. |
| `public/js/cart.js` | 장바구니 수량을 확인하고 합계와 배송비를 계산합니다. |
| `docs/비밀값_점검표.md` | 저장소의 비밀값 점검 결과를 기록합니다. |
| `docs/장애보고서_v2.md` | v2 수량 입력 장애와 조치 내용을 기록합니다. |
| `public/images/desk_scene.png` | 노트 상품 이미지입니다. |
| `public/images/mug_photo.png` | 머그컵 상품 이미지입니다. |
| `public/images/pouch_photo.png` | 파우치 상품 이미지입니다. |
| `public/index.html` | 쇼핑몰 화면의 HTML 구조입니다. |
| `public/login.html`, `public/css/login.css`, `public/js/login.js` | 로그인 화면과 로그인 API 요청을 처리합니다. |
| `package.json`, `package-lock.json` | 프로젝트 명령과 npm 패키지 버전을 기록합니다. |
| `public/products.json` | 상품 이름과 가격 정보를 담습니다. |
| `public/js/search.js` | 상품명 검색을 처리합니다. |
| `server/database.js` | SQLite 데이터베이스와 `users` 테이블을 준비합니다. |
| `server/server.js` | 정적 페이지와 회원가입·로그인·로그아웃 API 및 세션을 처리합니다. |
| `public/signup.html`, `public/css/signup.css`, `public/js/signup.js` | 회원가입 화면, 입력 검사, 로컬 API 요청을 처리합니다. |
| `public/js/storage.js` | 브라우저 저장 공간에 장바구니를 저장하고 불러옵니다. |
| `public/css/style.css` | 쇼핑몰 화면의 색상, 배치, 반응형 스타일을 정합니다. |
| `tests/cart.test.mjs` | 장바구니와 가격 계산을 테스트합니다. |
| `tests/login-api.test.mjs` | 로그인, 세션 확인, 로그아웃 API를 가상 데이터로 테스트합니다. |
| `tests/search.test.mjs` | 상품 검색을 테스트합니다. |
| `tests/signup-api.test.mjs` | SQLite 자동 생성과 회원가입 API를 가상 데이터로 테스트합니다. |
| `tests/storage.test.mjs` | 장바구니 저장과 복원을 테스트합니다. |
| `data/shop.db` | 서버 실행 때 자동 생성되는 로컬 회원 데이터베이스입니다. Git에 포함되지 않습니다. |

## 준비

- Windows
- VS Code
- Node.js 22.13 이상 (`node:sqlite` 사용)
- Git

## 실행

터미널에서 의존성을 설치한 다음 서버를 실행합니다.

```powershell
npm ci
npm start
```

기본 주소는 `http://127.0.0.1:3000/`이고, 회원가입 페이지는 `http://127.0.0.1:3000/signup.html`입니다. `index.html`을 더블클릭해 열지 마세요. 서버를 처음 실행하면 `data/` 폴더와 `shop.db` 파일, `users` 테이블이 자동으로 만들어집니다.

## 테스트

VS Code 터미널에서 실행합니다.

```powershell
npm test
```

PowerShell에서 명령 실행이 막히면 다음 명령을 사용합니다.

```powershell
npm.cmd test
```

테스트는 기존 상품 검색·장바구니 검사와 SQLite 회원가입 API 검사를 함께 실행합니다. 회원가입 테스트에는 가상 데이터만 사용하며 임시 데이터베이스를 만듭니다.

## 로컬 데이터베이스 확인

SQLite 프로그램을 따로 설치하지 않아도 됩니다. Node.js 내장 모듈로 비밀번호 해시를 제외한 회원 목록을 확인할 수 있습니다.

```powershell
node --input-type=module -e "import { DatabaseSync } from 'node:sqlite'; import path from 'node:path'; const db = new DatabaseSync(path.join(process.cwd(), 'data', 'shop.db')); console.table(db.prepare('SELECT id, name, email, marketing_consent, created_at FROM users').all()); db.close();"
```

실제 이메일이나 비밀번호 대신 테스트용 가상 정보를 사용하세요. 비밀번호 원문은 저장하지 않고 Argon2id 해시만 저장합니다. API 응답에는 해시가 포함되지 않습니다.

## 배포

바람상점은 GitHub Pages를 이용해 배포합니다.

- 배포 플랫폼: GitHub Pages
- GitHub 사용자 이름: dudwohc
- GitHub 주소: https://github.com/dudwohc/shop
- 배포 방식: GitHub Actions 자동 배포
- 배포 설정 파일: `.github/workflows/ci.yml`
- 배포 조건: `main` 브랜치에 push하면 자동 배포

| 설정 | 값 |
|---|---|
| 앱 위치 (`app_location`) | 확인 필요 |
| 출력 위치 (`output_location`) | 확인 필요 |
| `skip_app_build` | 확인 필요 |

배포 주소: 【여기에 내 배포 주소】

## 장애 사례

[장애보고서 v2](docs/장애보고서_v2.md)

## 한계

회원가입·로그인·로그아웃 API는 로컬 개발용입니다. GitHub Pages는 정적 파일만 배포하므로 Node.js API와 SQLite를 실행하지 않습니다. 실제 서비스에 배포하기 전에는 HTTPS, 영속 세션 저장소, DB 백업, 요청 제한, 이메일 확인, 개인정보·약관 보관 정책, 모니터링 등 보안 설정을 별도로 마련해야 합니다. 결제와 주문 접수는 구현되어 있지 않습니다. 브라우저에 표시되는 합계는 보여 주기용이므로 실제 서비스에서는 서버에서 다시 계산해야 합니다.
