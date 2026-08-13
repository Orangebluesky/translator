# Insight Translate

영문 장문을 단순 번역하는 데서 끝나지 않고, 사용 목적에 맞게 한국어로 번역한 뒤 마지막에 원문에서 얻을 수 있는 새로운 통찰을 제시하는 1페이지 웹 프로토타입입니다.

## 파일 구조

- `index.html` : 전체 화면 구조
- `style.css` : 디자인 및 반응형 UI
- `app.js` : OpenAI API 호출, 프롬프트, 오류처리, UI 동작

## 실행

가장 간단한 방법은 폴더를 VS Code에서 열고 Live Server로 `index.html`을 실행하는 것입니다.

브라우저에서 우측 상단의 설정 아이콘을 눌러 OpenAI API Key와 사용할 모델명을 입력한 뒤, 사용 목적과 영어 원문을 입력하고 번역 버튼을 누릅니다.

## 보안 주의

이 버전은 학습용 프로토타입이므로 사용자가 브라우저에서 API Key를 직접 입력하도록 되어 있습니다.

실제 배포 서비스에서는 API Key를 프론트엔드 HTML/JavaScript에 넣으면 안 됩니다. Node.js, Vercel Serverless Function 등의 서버 환경 변수에 API Key를 저장하고, 브라우저는 자신의 서버만 호출하도록 변경해야 합니다.

## 수정하기 좋은 위치

- 번역 철학/출력형식 변경: `app.js`의 `buildTranslationPrompt()`
- 기본 모델 변경: `index.html`의 `modelInput` value
- API 주소 변경: `app.js`의 `OPENAI_RESPONSES_URL`
- 전체 색상 변경: `style.css`의 `:root`
- 화면 구조 변경: `index.html`

## 디버깅

브라우저에서 `F12`를 누르고 `Console` 탭을 확인하세요. API 오류는 가능한 한 사용자 화면과 콘솔 양쪽에 표시되도록 작성되어 있습니다.
