const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const passwordConfirmInput = document.querySelector("#password-confirm");
const termsInput = document.querySelector("#terms");
const privacyInput = document.querySelector("#privacy");
const marketingInput = document.querySelector("#marketing");
const signupButton = document.querySelector("#signup-button");
const nameError = document.querySelector("#name-error");
const emailError = document.querySelector("#email-error");
const passwordError = document.querySelector("#password-error");
const passwordConfirmError = document.querySelector("#password-confirm-error");
const termsError = document.querySelector("#terms-error");
const privacyError = document.querySelector("#privacy-error");
const message = document.querySelector("#signup-message");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fieldErrors = [
  [nameInput, nameError],
  [emailInput, emailError],
  [passwordInput, passwordError],
  [passwordConfirmInput, passwordConfirmError],
  [termsInput, termsError],
  [privacyInput, privacyError],
];

const apiFieldTargets = {
  name: [nameInput, nameError],
  email: [emailInput, emailError],
  password: [passwordInput, passwordError],
  passwordConfirm: [passwordConfirmInput, passwordConfirmError],
  termsAccepted: [termsInput, termsError],
  privacyAccepted: [privacyInput, privacyError],
};

let isSubmitting = false;

signupButton.addEventListener("click", async () => {
  if (isSubmitting) {
    return;
  }

  message.textContent = "";

  for (const [input, errorMessage] of fieldErrors) {
    input.removeAttribute("aria-invalid");
    errorMessage.textContent = "";
  }

  const invalidInputs = [];
  const showError = (input, errorMessage, text) => {
    input.setAttribute("aria-invalid", "true");
    errorMessage.textContent = text;
    invalidInputs.push(input);
  };

  if (!nameInput.value.trim()) {
    showError(nameInput, nameError, "이름을 입력해 주세요.");
  }

  const email = emailInput.value.trim();
  if (!email) {
    showError(emailInput, emailError, "이메일을 입력해 주세요.");
  } else if (!emailPattern.test(email)) {
    showError(emailInput, emailError, "이메일 형식을 확인해 주세요.");
  }

  const passwordLength = Array.from(passwordInput.value).length;
  if (!passwordInput.value) {
    showError(passwordInput, passwordError, "비밀번호를 입력해 주세요.");
  } else if (passwordLength < 8) {
    showError(passwordInput, passwordError, "비밀번호는 8자 이상 입력해 주세요.");
  }

  if (!passwordConfirmInput.value) {
    showError(
      passwordConfirmInput,
      passwordConfirmError,
      "비밀번호를 한 번 더 입력해 주세요.",
    );
  } else if (passwordConfirmInput.value !== passwordInput.value) {
    showError(
      passwordConfirmInput,
      passwordConfirmError,
      "비밀번호가 일치하지 않습니다.",
    );
  }

  if (!termsInput.checked) {
    showError(termsInput, termsError, "이용약관에 동의해 주세요.");
  }

  if (!privacyInput.checked) {
    showError(
      privacyInput,
      privacyError,
      "개인정보 수집·이용에 동의해 주세요.",
    );
  }

  if (invalidInputs.length > 0) {
    message.textContent = "입력 항목을 확인해 주세요.";
    invalidInputs[0].focus();
    return;
  }

  isSubmitting = true;
  signupButton.disabled = true;
  message.textContent = "회원가입 요청을 전송하고 있습니다.";
  let signupSucceeded = false;

  try {
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passwordInput.value,
        passwordConfirm: passwordConfirmInput.value,
        termsAccepted: termsInput.checked,
        privacyAccepted: privacyInput.checked,
        marketingConsent: marketingInput.checked,
      }),
    });

    let result;
    try {
      result = await response.json();
    } catch (error) {
      console.error("회원가입 API 응답을 읽지 못했습니다.", { name: error.name });
      message.textContent = "서버 응답을 읽을 수 없습니다.";
      return;
    }

    if (!response.ok) {
      const fieldTarget = apiFieldTargets[result.field];
      if (fieldTarget && typeof result.error === "string") {
        fieldTarget[0].setAttribute("aria-invalid", "true");
        fieldTarget[1].textContent = result.error;
        fieldTarget[0].focus();
      }
      message.textContent = typeof result.error === "string"
        ? result.error
        : "회원가입 요청을 처리하지 못했습니다.";
      return;
    }

    signupSucceeded = true;
    message.textContent = `${result.message} 로그인 페이지로 이동합니다.`;
    window.setTimeout(() => window.location.assign("./login.html"), 1000);
  } catch (error) {
    console.error("회원가입 API 연결 오류.", { name: error.name });
    message.textContent = "서버에 연결할 수 없습니다. Node.js 서버가 실행 중인지 확인해 주세요.";
  } finally {
    if (!signupSucceeded) {
      isSubmitting = false;
      signupButton.disabled = false;
    }
  }
});
