# 바람상점

## 소개

바람상점은 교육용 쇼핑몰입니다. 상품 목록을 보고, 상품을 검색하고, 장바구니를 사용할 수 있습니다. 실제 결제 기능은 없고 개인정보를 저장하지 않습니다.

## 파일 역할

| 파일 | 역할 |
|---|---|
| `README.md` | 프로젝트 소개와 실행, 테스트, 배포 정보를 안내합니다. |
| `.env.example` | 비밀값 환경 변수의 빈 예시를 제공합니다. |
| `.github/copilot-instructions.md` | Copilot이 이 프로젝트에서 따를 작업 지침입니다. |
| `.github/workflows/ci.yml` | GitHub Actions에서 테스트를 실행하고, `main`에 push되면 GitHub Pages로 배포합니다. |
| `.gitignore` | `.env`와 `node_modules/`가 Git에 포함되지 않게 합니다. |
| `app.js` | 상품 화면, 검색, 장바구니 화면 동작을 처리합니다. |
| `cart.js` | 장바구니 수량을 확인하고 합계와 배송비를 계산합니다. |
| `docs/비밀값_점검표.md` | 저장소의 비밀값 점검 결과를 기록합니다. |
| `docs/장애보고서_v2.md` | v2 수량 입력 장애와 조치 내용을 기록합니다. |
| `images/desk_scene.png` | 노트 상품 이미지입니다. |
| `images/mug_photo.png` | 머그컵 상품 이미지입니다. |
| `images/pouch_photo.png` | 파우치 상품 이미지입니다. |
| `index.html` | 쇼핑몰 화면의 HTML 구조입니다. |
| `package.json` | 프로젝트 정보와 실행·테스트 명령을 담습니다. |
| `products.json` | 상품 이름과 가격 정보를 담습니다. |
| `search.js` | 상품명 검색을 처리합니다. |
| `storage.js` | 브라우저 저장 공간에 장바구니를 저장하고 불러옵니다. |
| `style.css` | 쇼핑몰 화면의 색상, 배치, 반응형 스타일을 정합니다. |
| `tests/cart.test.mjs` | 장바구니와 가격 계산을 테스트합니다. |
| `tests/search.test.mjs` | 상품 검색을 테스트합니다. |
| `tests/storage.test.mjs` | 장바구니 저장과 복원을 테스트합니다. |

## 준비

- Windows
- VS Code
- Node.js 22 이상
- Git

## 실행

VS Code Copilot에게 다음과 같이 요청합니다.

> 이 쇼핑몰을 내 컴퓨터에서 볼 수 있게 띄워 줘

또는 VS Code 터미널에서 다음 명령을 실행하고, 터미널에 표시된 로컬 서버 주소를 엽니다.

```powershell
npm start
```

`index.html`을 더블클릭해서 열지 마세요.

## 테스트

VS Code 터미널에서 실행합니다.

```powershell
npm test
```

PowerShell에서 명령 실행이 막히면 다음 명령을 사용합니다.

```powershell
npm.cmd test
```

현재 테스트는 총 20개입니다.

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

이 쇼핑몰은 실제 결제, 회원 기능, 주문 접수를 제공하지 않습니다. 브라우저에 표시되는 합계는 보여 주기용입니다. 실제 서비스에서는 서버에서 합계를 다시 계산해야 합니다.
