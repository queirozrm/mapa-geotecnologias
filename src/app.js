import { company, services } from "./data.js";
import { renderServices } from "./services.js";
import { setupMenu } from "./navigation.js";
import { setupScenes } from "./scenes.js";

const $ = (selector, root = document) => root.querySelector(selector);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
setupMenu();
renderServices(services);
$("#current-year").textContent = new Date().getFullYear();

const dialog = $("#content-dialog"),
  dialogContent = $("#dialog-content");
let dialogOpener;
function openDialog(html, opener) {
  dialogOpener = opener || document.activeElement;
  dialogContent.innerHTML = html;
  dialog.showModal();
  document.body.classList.add("dialog-open");
  dialog.scrollTop = 0;
}
$(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  document.body.classList.remove("dialog-open");
  dialogOpener?.focus({ preventScroll: true });
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  )
    dialog.close();
});
document.addEventListener("click", (event) => {
  const contact = event.target.closest("[data-contact-service]");
  if (contact) {
    const service = services.find(
      (item) => item.id === contact.dataset.contactService,
    );
    $("#contact-form select").value = service.option;
    $("#contato").scrollIntoView({
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
    $("#contact-form input").focus({ preventScroll: true });
  }
});
$("#privacy-button").addEventListener("click", (event) =>
  openDialog(
    `<h2 id="dialog-title">Privacidade</h2><p>Este site não utiliza cookies de rastreamento, análise de audiência ou armazenamento local dos dados do formulário. Se você escolher um tema claro ou escuro, o navegador guarda essa preferência neste dispositivo. Os arquivos de fontes, imagens e da visualização 3D são carregados da própria hospedagem.</p><p>Ao escolher preparar uma conversa no WhatsApp, os dados preenchidos são incluídos em uma mensagem para a MAPA. Você revisa e envia a mensagem no aplicativo. Ao abrir o WhatsApp, aplicam-se também as políticas desse serviço.</p><p>Para tratar das informações compartilhadas com a empresa, entre em contato pelo e-mail <a href="mailto:${company.email}">${company.email}</a>.</p>`,
    event.currentTarget,
  ),
);
const form = $("#contact-form");
[form.elements.name, form.elements.message].forEach((field) =>
  field.addEventListener("input", () => field.setCustomValidity("")),
);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  for (const field of [form.elements.name, form.elements.message])
    field.setCustomValidity(
      field.value.trim().length < (field.name === "name" ? 2 : 10)
        ? "Preencha este campo com mais detalhes."
        : "",
    );
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const text = `Olá, MAPA! Quero conversar sobre um projeto.\n\nNome: ${data.get("name").trim()}\nEmpresa: ${data.get("company").trim() || "Não informada"}\nE-mail: ${data.get("email").trim()}\nSolução: ${data.get("service")}\n\nDesafio:\n${data.get("message").trim()}`;
  const href = `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(text)}`;
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.append(link);
  link.click();
  link.remove();
  const status = $("#form-status");
  status.replaceChildren(
    document.createTextNode(
      "Conversa preparada. Revise e envie a mensagem no WhatsApp. Se a janela não abriu, ",
    ),
  );
  const retry = document.createElement("a");
  retry.href = href;
  retry.target = "_blank";
  retry.rel = "noopener noreferrer";
  retry.textContent = "abra a conversa aqui";
  status.append(retry, document.createTextNode("."));
  status.hidden = false;
});

const requested = new URLSearchParams(location.search).get("servico");
const selected = services.find((service) => service.id === requested);
if (selected) form.elements.service.value = selected.option;
setupScenes();
