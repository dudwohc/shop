const form = document.querySelector("#login-form");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const passwordToggle = document.querySelector("#toggle-password");
const loginButton = form.querySelector('button[type="submit"]');
const message = document.querySelector("#login-message");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PENDING_LOGIN_TOAST_KEY = "baram:pending-login-toast";
let isSubmitting = false;

try {
  sessionStorage.removeItem(PENDING_LOGIN_TOAST_KEY);
} catch (error) {
  console.error("이전 로그인 알림 상태를 지우지 못했습니다.", { name: error.name });
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error-message", isError);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSubmitting) {
    return;
  }

  emailInput.removeAttribute("aria-invalid");
  passwordInput.removeAttribute("aria-invalid");
  showMessage("");

  const email = emailInput.value.trim();
  if (!email) {
    emailInput.setAttribute("aria-invalid", "true");
    showMessage("이메일을 입력해 주세요.", true);
    emailInput.focus();
    return;
  }

  if (!emailPattern.test(email)) {
    emailInput.setAttribute("aria-invalid", "true");
    showMessage("이메일 형식을 확인해 주세요.", true);
    emailInput.focus();
    return;
  }

  if (!passwordInput.value) {
    passwordInput.setAttribute("aria-invalid", "true");
    showMessage("비밀번호를 입력해 주세요.", true);
    passwordInput.focus();
    return;
  }

  isSubmitting = true;
  loginButton.disabled = true;
  showMessage("로그인 중입니다.");
  let loginSucceeded = false;

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: passwordInput.value }),
    });

    let result;
    try {
      result = await response.json();
    } catch (error) {
      console.error("로그인 API 응답을 읽지 못했습니다.", { name: error.name });
      showMessage("서버 응답을 읽을 수 없습니다.", true);
      return;
    }

    if (!response.ok) {
      if (result.field === "email") {
        emailInput.setAttribute("aria-invalid", "true");
        emailInput.focus();
      } else if (result.field === "password") {
        passwordInput.setAttribute("aria-invalid", "true");
        passwordInput.focus();
      }
      showMessage(typeof result.error === "string"
        ? result.error
        : "로그인 요청을 처리하지 못했습니다.", true);
      return;
    }

    if (!result || !result.user || typeof result.user.name !== "string") {
      console.error("로그인 API 응답의 사용자 정보가 올바르지 않습니다.");
      showMessage("서버 응답을 확인할 수 없습니다.", true);
      return;
    }

    let welcomeToastQueued = true;
    try {
      sessionStorage.setItem(PENDING_LOGIN_TOAST_KEY, "pending");
    } catch (error) {
      welcomeToastQueued = false;
      console.error("로그인 환영 알림 상태를 저장하지 못했습니다.", { name: error.name });
    }

    loginSucceeded = true;
    showMessage(welcomeToastQueued
      ? "로그인되었습니다. 이동합니다."
      : "로그인되었습니다. 환영 알림을 저장하지 못했습니다. 이동합니다.");
    window.setTimeout(() => window.location.assign("./index.html"), 500);
  } catch (error) {
    console.error("로그인 API 연결 오류.", { name: error.name });
    showMessage("서버에 연결할 수 없습니다. Node.js 서버가 실행 중인지 확인해 주세요.", true);
  } finally {
    if (!loginSucceeded) {
      isSubmitting = false;
      loginButton.disabled = false;
    }
  }
});

passwordToggle.addEventListener("click", () => {
  const showPassword = passwordInput.type === "password";
  passwordInput.type = showPassword ? "text" : "password";
  passwordToggle.textContent = showPassword ? "숨기기" : "보기";
  passwordToggle.setAttribute("aria-label", showPassword ? "비밀번호 숨기기" : "비밀번호 보기");
  passwordToggle.setAttribute("aria-pressed", String(showPassword));
});

document.querySelectorAll("[data-unavailable-message]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showMessage(link.dataset.unavailableMessage);
  });
});
