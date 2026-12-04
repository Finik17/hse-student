"use strict";

const feedbackForm = document.getElementById("feedback-form");
if (feedbackForm) {
  const message = document.getElementById("message");
  const nameField = document.getElementById("name");
  const counter = document.getElementById("message-count");
  const preview = document.getElementById("feedback-preview");
  const previewDetails = document.getElementById("preview-details");
  const previewMessage = document.getElementById("preview-message");

  const countMessage = () => {
    counter.value = `${message.value.length} из ${message.maxLength}`;
  };

  nameField.addEventListener("input", () => nameField.setCustomValidity(""));
  message.addEventListener("input", () => {
    message.setCustomValidity("");
    countMessage();
  });

  feedbackForm.addEventListener("reset", () => {
    nameField.setCustomValidity("");
    message.setCustomValidity("");
    requestAnimationFrame(countMessage);
  });

  feedbackForm.addEventListener("submit", (event) => {
    event.preventDefault();
    nameField.setCustomValidity(nameField.value.trim() ? "" : "Введите имя.");
    message.setCustomValidity(message.value.trim() ? "" : "Введите текст сообщения.");
    if (!feedbackForm.reportValidity()) return;

    const fields = new FormData(feedbackForm);
    const labels = [
      ["Имя", "name"],
      ["Почта", "email"],
      ["Кампус", "campus"],
      ["Тема", "topic"],
      ["Вид обращения", "kind"]
    ];

    previewDetails.replaceChildren();
    labels.forEach(([label, key]) => {
      const value = fields.get(key).trim();
      if (!value) return;

      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      previewDetails.append(term, description);
    });

    previewMessage.textContent = message.value.trim();
    preview.showModal();
  });

  countMessage();
  feedbackForm.querySelector('button[type="submit"]').disabled = false;
}
