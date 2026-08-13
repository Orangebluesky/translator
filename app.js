/* =========================================================
   Insight Translate - app.js
   =========================================================
   이 파일의 역할
   1) 화면의 각 입력 요소를 가져온다.
   2) 번역 목적 + 영어 원문을 조합해 AI 프롬프트를 만든다.
   3) OpenAI Responses API를 호출한다.
   4) 번역문과 마지막 통찰을 화면에 표시한다.
   5) 로딩, 오류, 복사, 샘플 입력 등 UI 동작을 처리한다.

   ---------------------------------------------------------
   매우 중요한 보안 안내
   ---------------------------------------------------------
   이 파일에서 API Key를 "상수"로 하드코딩하지 마십시오.

   나쁜 예:
   const OPENAI_API_KEY = "sk-xxxxxxxx";

   위처럼 만들면 GitHub/Vercel에 올리는 순간 API Key가 외부에
   노출될 수 있습니다.

   이 예제는 프로토타입이므로 사용자가 화면에서 API Key를 직접
   입력하게 하고, 그 값을 브라우저 메모리에서만 사용합니다.

   실제 서비스:
   브라우저 -> 내 서버(Node/Vercel Function) -> OpenAI API
   구조로 변경하십시오.
   ========================================================= */


/* ---------------------------------------------------------
   1. OpenAI API 기본 설정
   --------------------------------------------------------- */

/*
  OpenAI Responses API 엔드포인트.
  API 방식이 바뀌면 이 상수만 수정하면 되도록 분리했습니다.
*/
const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";


/* ---------------------------------------------------------
   2. DOM 요소 가져오기
   --------------------------------------------------------- */

const apiKeyInput = document.getElementById("apiKeyInput");
const modelInput = document.getElementById("modelInput");

const settingsToggleBtn = document.getElementById("settingsToggleBtn");
const settingsPanel = document.getElementById("settingsPanel");

const goalInput = document.getElementById("goalInput");
const exampleGoalBtn = document.getElementById("exampleGoalBtn");
const presetChips = document.querySelectorAll(".preset-chip");

const sourceText = document.getElementById("sourceText");
const resultOutput = document.getElementById("resultOutput");
const charCount = document.getElementById("charCount");

const translateBtn = document.getElementById("translateBtn");
const translateBtnText = document.getElementById("translateBtnText");

const sampleTextBtn = document.getElementById("sampleTextBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");

const statusMessage = document.getElementById("statusMessage");


/* ---------------------------------------------------------
   3. 사용자에게 보여줄 예시 데이터
   --------------------------------------------------------- */

const EXAMPLE_GOAL =
  "설교와 신학 연구에 활용하기 위한 번역입니다. " +
  "신학적 개념과 논리 구조는 정확하게 유지하되, " +
  "한국어 독자가 자연스럽게 읽을 수 있도록 번역해주세요. " +
  "특히 원문이 오늘의 목회와 신앙생활에 어떤 새로운 시각을 줄 수 있는지도 마지막에 알려주세요.";

const SAMPLE_ENGLISH_TEXT = `Faith is often misunderstood as the ability to remain emotionally untouched by uncertainty. Yet the biblical tradition frequently presents faith in a very different way. Faith does not remove grief, confusion, or vulnerability. Instead, it gives a person a way to live faithfully while those realities are still present.

This distinction matters because people sometimes interpret anxiety or sorrow as evidence that their faith is weak. But a more mature understanding of faith recognizes that trust can coexist with emotional struggle. The presence of fear does not automatically mean the absence of faith. In many cases, faith is revealed precisely in the decision to keep walking while fear remains.`;


/* ---------------------------------------------------------
   4. 번역 프롬프트 생성 함수
   ---------------------------------------------------------
   이 함수는 서비스의 "두뇌 설계도"에 해당합니다.

   번역 품질을 바꾸고 싶다면 가장 먼저 이 부분을 수정하세요.

   설계 원칙:
   - 원문 의미를 임의로 바꾸지 않는다.
   - 사용 목적에 따라 문체와 용어 수준을 조정한다.
   - 번역과 통찰을 명확히 분리한다.
   - 통찰은 원문에서 논리적으로 도출 가능한 범위에 한정한다.
   --------------------------------------------------------- */
function buildTranslationPrompt(goal, englishText) {
  return `
당신은 영어 장문을 한국어로 번역하는 전문 번역가이자 분석가입니다.

[사용자의 번역 목적]
${goal}

[작업 지침]
1. 아래 영어 원문의 의미, 논리, 강조점을 정확하게 보존하여 한국어로 번역하세요.
2. 직역 때문에 한국어 문장이 부자연스러워지지 않도록 문맥에 맞게 자연스럽게 표현하세요.
3. 사용자의 목적에 가장 적합한 문체와 용어 수준을 선택하세요.
4. 중요한 전문 용어는 임의로 의미를 단순화하지 마세요.
5. 원문에 없는 사실을 번역문 안에 추가하지 마세요.
6. 지나친 의역, 과장, 감정적 해석을 피하세요.
7. 번역이 끝난 뒤, 반드시 별도의 섹션에서 원문으로부터 얻을 수 있는 '신선한 통찰'을 제시하세요.
8. 통찰은 원문과 사용 목적을 연결해 2~4개 정도 제시하되, 원문에 근거하지 않은 억지 해석은 피하세요.
9. 통찰에서는 단순 요약이 아니라 "이 내용이 왜 중요하며, 어떤 새로운 관점으로 볼 수 있는가"를 보여주세요.
10. 응답은 반드시 한국어로 작성하세요.

[출력 형식]

## 목적에 맞춘 한국어 번역
(전체 번역문)

## 핵심 내용
- 핵심을 2~4개 항목으로 간결하게 정리

## 원문에서 발견할 수 있는 신선한 통찰
1. ...
2. ...
3. ...

[영어 원문]
${englishText}
`.trim();
}


/* ---------------------------------------------------------
   5. OpenAI 응답 텍스트 추출 함수
   ---------------------------------------------------------
   Responses API의 JSON 응답 구조에서 텍스트를 찾아냅니다.

   API나 SDK 버전에 따라 편의를 위해 output_text가 제공될 수도 있고,
   output[].content[].text 구조로 들어올 수도 있으므로
   둘 다 처리하도록 방어적으로 작성했습니다.
   --------------------------------------------------------- */
function extractTextFromOpenAIResponse(data) {

  // 1순위: output_text가 문자열로 직접 존재하는 경우
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  // 2순위: output 배열 안에서 text 타입의 콘텐츠를 탐색
  if (Array.isArray(data.output)) {
    const collected = [];

    for (const outputItem of data.output) {
      if (!Array.isArray(outputItem.content)) continue;

      for (const contentItem of outputItem.content) {
        /*
          일반적인 Responses API 텍스트 출력은
          contentItem.text 형태로 접근할 수 있습니다.
        */
        if (
          typeof contentItem.text === "string" &&
          contentItem.text.trim()
        ) {
          collected.push(contentItem.text.trim());
        }
      }
    }

    if (collected.length > 0) {
      return collected.join("\n\n");
    }
  }

  /*
    여기까지 왔다면 예상한 응답 구조와 다르다는 뜻입니다.
    디버깅할 때 콘솔의 data 값을 확인하십시오.
  */
  console.error("예상하지 못한 OpenAI 응답 구조:", data);

  throw new Error(
    "AI 응답은 도착했지만 번역 텍스트를 읽어내지 못했습니다. 개발자 콘솔에서 응답 구조를 확인해주세요."
  );
}


/* ---------------------------------------------------------
   6. OpenAI Responses API 호출 함수
   ---------------------------------------------------------
   fetch()를 사용하여 별도의 라이브러리 없이 동작하도록 만들었습니다.
   --------------------------------------------------------- */
async function requestTranslation({ apiKey, model, goal, englishText }) {

  const prompt = buildTranslationPrompt(goal, englishText);

  /*
    POST 요청 본문
    model : 사용자가 화면에서 지정
    input : 모델에게 전달할 지시 + 원문
  */
  const requestBody = {
    model: model,
    input: prompt
  };

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",

      /*
        API Key 인증.
        절대로 GitHub에 API Key를 문자열로 직접 넣지 마십시오.
      */
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(requestBody)
  });

  /*
    OpenAI가 400, 401, 429, 500 등의 오류를 반환할 때도
    가능하면 JSON 본문을 읽어서 사용자에게 정확한 원인을 보여줍니다.
  */
  let data;

  try {
    data = await response.json();
  } catch (jsonError) {
    throw new Error(
      `서버 응답을 JSON으로 읽지 못했습니다. HTTP 상태코드: ${response.status}`
    );
  }

  if (!response.ok) {
    const apiMessage =
      data?.error?.message ||
      `OpenAI API 요청에 실패했습니다. HTTP ${response.status}`;

    throw new Error(apiMessage);
  }

  return extractTextFromOpenAIResponse(data);
}


/* ---------------------------------------------------------
   7. 입력값 검증
   --------------------------------------------------------- */
function validateInputs() {

  const apiKey = apiKeyInput.value.trim();
  const model = modelInput.value.trim();
  const goal = goalInput.value.trim();
  const englishText = sourceText.value.trim();

  if (!apiKey) {
    throw new Error(
      "OpenAI API Key가 비어 있습니다. 오른쪽 위 설정(⚙)에서 API Key를 입력해주세요."
    );
  }

  if (!model) {
    throw new Error(
      "사용할 AI 모델명이 비어 있습니다. 설정에서 모델명을 입력해주세요."
    );
  }

  if (!goal) {
    throw new Error(
      "번역의 사용 목적을 먼저 입력해주세요. 목적이 구체적일수록 번역 품질이 좋아집니다."
    );
  }

  if (!englishText) {
    throw new Error(
      "번역할 영어 원문을 입력해주세요."
    );
  }

  /*
    지나치게 긴 텍스트는 모델의 컨텍스트 제한이나 비용에 영향을 줄 수 있습니다.
    여기서는 강제로 막지 않고 사용자에게 맡깁니다.
    실제 서비스에서는 token 계산 후 길이 제한을 두는 것이 좋습니다.
  */

  return {
    apiKey,
    model,
    goal,
    englishText
  };
}


/* ---------------------------------------------------------
   8. UI 상태 제어 함수
   --------------------------------------------------------- */

/* 로딩 상태를 켜거나 끄는 공통 함수 */
function setLoading(isLoading) {
  translateBtn.disabled = isLoading;
  translateBtn.classList.toggle("is-loading", isLoading);

  translateBtnText.textContent = isLoading
    ? "AI가 번역하고 있습니다..."
    : "AI로 목적형 번역하기";
}


/* 상태 메시지 출력 */
function showStatus(message, type = "error") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${
    type === "success" ? "is-success" : "is-error"
  }`;
}


/* 상태 메시지 제거 */
function clearStatus() {
  statusMessage.textContent = "";
  statusMessage.className = "status-message";
}


/* 결과 출력 */
function showResult(text) {
  /*
    보안을 위해 innerHTML이 아니라 textContent 사용.
    모델이 <script> 등을 출력해도 실행되지 않습니다.
  */
  resultOutput.textContent = text;
  copyBtn.disabled = false;
}


/* 초기 결과 영역 복구 */
function resetResult() {
  resultOutput.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">文</div>
      <p>번역 결과가 이곳에 표시됩니다.</p>
      <span>마지막에는 원문에서 발견할 수 있는 신선한 통찰도 함께 제시됩니다.</span>
    </div>
  `;

  copyBtn.disabled = true;
}


/* ---------------------------------------------------------
   9. 실제 번역 실행 함수
   --------------------------------------------------------- */
async function handleTranslate() {
  clearStatus();

  try {
    const values = validateInputs();

    setLoading(true);

    /*
      API 호출.
      await를 사용하므로 응답이 올 때까지 아래 코드 실행을 기다립니다.
    */
    const translatedText = await requestTranslation(values);

    showResult(translatedText);
    showStatus("번역과 통찰 생성이 완료되었습니다.", "success");

  } catch (error) {

    /*
      개발 중에는 console.error를 꼭 남겨두는 편이 좋습니다.
      브라우저에서 F12 -> Console을 열어 상세 오류를 확인할 수 있습니다.
    */
    console.error("번역 실행 오류:", error);

    /*
      브라우저 환경의 네트워크/CORS 오류는 종종
      "Failed to fetch"로 표시됩니다.
    */
    if (
      String(error.message).includes("Failed to fetch") ||
      error instanceof TypeError
    ) {
      showStatus(
        "OpenAI 서버에 연결하지 못했습니다. 인터넷 연결, 브라우저 보안정책(CORS), API 주소를 확인해주세요. 공개 서비스라면 서버리스 백엔드를 사용하는 방식을 권장합니다."
      );
    } else {
      showStatus(error.message || "알 수 없는 오류가 발생했습니다.");
    }

  } finally {
    setLoading(false);
  }
}


/* ---------------------------------------------------------
   10. 이벤트 연결
   --------------------------------------------------------- */

/* 번역 버튼 */
translateBtn.addEventListener("click", handleTranslate);


/*
  Ctrl + Enter 또는 Cmd + Enter로도 번역 가능
  장문 입력 후 마우스를 이동하지 않아도 됩니다.
*/
sourceText.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    handleTranslate();
  }
});


/* 영어 입력 글자 수 표시 */
sourceText.addEventListener("input", () => {
  charCount.textContent = `${sourceText.value.length.toLocaleString()}자`;
});


/* AI 설정 패널 열고 닫기 */
settingsToggleBtn.addEventListener("click", () => {
  settingsPanel.classList.toggle("is-collapsed");
});


/* 사용 목적 예시 넣기 */
exampleGoalBtn.addEventListener("click", () => {
  goalInput.value = EXAMPLE_GOAL;
  goalInput.focus();
});


/* 목적 프리셋 버튼 */
presetChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    goalInput.value = chip.dataset.goal || "";
  });
});


/* 샘플 영문 넣기 */
sampleTextBtn.addEventListener("click", () => {
  sourceText.value = SAMPLE_ENGLISH_TEXT;
  charCount.textContent = `${sourceText.value.length.toLocaleString()}자`;

  if (!goalInput.value.trim()) {
    goalInput.value = EXAMPLE_GOAL;
  }

  sourceText.focus();
});


/* 입력 초기화 */
clearBtn.addEventListener("click", () => {
  sourceText.value = "";
  charCount.textContent = "0자";
  clearStatus();
  resetResult();
  sourceText.focus();
});


/* 결과 복사 */
copyBtn.addEventListener("click", async () => {
  try {
    const text = resultOutput.textContent.trim();

    if (!text) return;

    await navigator.clipboard.writeText(text);

    showStatus("번역 결과를 클립보드에 복사했습니다.", "success");

  } catch (error) {
    console.error("클립보드 복사 오류:", error);

    showStatus(
      "자동 복사에 실패했습니다. 결과 텍스트를 직접 선택해 복사해주세요."
    );
  }
});


/* ---------------------------------------------------------
   11. 초기 실행
   ---------------------------------------------------------
   처음 화면에서는 설정 패널을 닫아 깔끔하게 보이게 하되,
   번역을 처음 시도할 때 API Key가 없다면 오류 안내에서
   설정 버튼 위치를 알려줍니다.
   --------------------------------------------------------- */
resetResult();
