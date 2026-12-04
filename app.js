const filterButtons = [...document.querySelectorAll("[data-filter]")];
const jobs = [...document.querySelectorAll("[data-category]")];
const filterStatus = document.querySelector("#filter-status");
const previewMenu = document.querySelector(".preview-menu");

previewMenu?.addEventListener("click", (event) => {
  if (event.target.closest("a")) previewMenu.open = false;
});

function openLinkedAnswer() {
  const answer = document.getElementById(location.hash.slice(1));
  if (answer instanceof HTMLDetailsElement) answer.open = true;
}

openLinkedAnswer();
window.addEventListener("hashchange", openLinkedAnswer);

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    for (const filterButton of filterButtons) {
      filterButton.setAttribute("aria-pressed", String(filterButton === button));
    }

    let visibleCount = 0;
    for (const job of jobs) {
      job.hidden = button.dataset.filter !== "todas" && job.dataset.category !== button.dataset.filter;
      if (!job.hidden) visibleCount += 1;
    }
    filterStatus.textContent = visibleCount === 1 ? "1 exemplo disponível." : `${visibleCount} exemplos disponíveis.`;
  });
}

const dialog = document.querySelector(".signup");
const form = dialog.querySelector("form");
const roleInput = form.elements.perfil;
const emailInput = form.elements.email;
const submitButton = form.querySelector("button");
const status = dialog.querySelector(".signup-status");
const doneButton = dialog.querySelector(".done-button");
const closeButton = dialog.querySelector(".close-button");
let trigger;
let activeRequest;

for (const button of document.querySelectorAll("[data-interest]")) {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    trigger = button;
    form.reset();
    roleInput.value = button.dataset.interest;
    dialog.querySelector("h2").textContent = roleInput.value === "empresa" ? "Quero contratar" : "Quero trabalhar";
    form.hidden = false;
    doneButton.hidden = true;
    status.textContent = "";
    status.removeAttribute("data-error");
    dialog.showModal();
  });
}

function closeSignup() {
  activeRequest?.abort();
  activeRequest = undefined;
  submitButton.disabled = false;
  emailInput.readOnly = false;
  dialog.close();
  trigger?.focus({ preventScroll: true });
}

closeButton.addEventListener("click", closeSignup);
doneButton.addEventListener("click", closeSignup);
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeSignup();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const request = new AbortController();
  activeRequest = request;
  submitButton.disabled = true;
  emailInput.readOnly = true;
  status.removeAttribute("data-error");
  status.textContent = "Salvando seu interesse…";

  try {
    const response = await fetch("/api/interesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ perfil: roleInput.value, email: emailInput.value }),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    });
    if (!response.ok) throw new Error("Falha no cadastro");
    if (request.signal.aborted) return;

    status.textContent = "Interesse registrado. Seu e-mail está na lista do piloto.";
    doneButton.hidden = false;
    doneButton.focus();
    form.hidden = true;
  } catch {
    if (request.signal.aborted) return;
    status.setAttribute("data-error", "true");
    status.textContent = "Não conseguimos registrar seu interesse. Tente novamente.";
  } finally {
    if (activeRequest === request) {
      activeRequest = undefined;
      submitButton.disabled = false;
      emailInput.readOnly = false;
    }
  }
});
