"use strict";

function initFeedbackForm() {
  const feedbackForm = document.getElementById("feedback-form");
  if (!feedbackForm) return;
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

const replyTopics = [
  {
    keywords: ["расписание", "расписания", "пара", "пары", "парах", "парам", "занятия", "занятий", "лекция", "лекции", "семинар", "семинары"],
    replies: [
      "Под скриншотом можно раскрыть расписание текстом.",
      "Время начала пар и номера аудиторий есть в таблице расписания.",
      "В примере расписания есть лекции и семинары по нескольким предметам."
    ]
  },
  {
    keywords: ["миэм", "корпус", "корпуса", "корпусе", "корпусу", "кампус", "кампуса", "кампусе", "адрес", "адресу", "карта", "карте", "карту", "таллинская", "таллинской"],
    replies: [
      "Корпус МИЭМ находится в Москве на Таллинской улице, 34.",
      "Нажми на метку карты, чтобы увидеть адрес корпуса.",
      "Под картой есть ссылка на этот корпус в OpenStreetMap."
    ]
  },
  {
    keywords: ["сайт", "сайта", "сайте", "форма", "формы", "форму", "обратная", "обратной", "чат", "чате"],
    replies: [
      "Форма обратной связи находится на отдельной странице в меню.",
      "В форме можно выбрать тему и посмотреть сообщение перед закрытием.",
      "На главной есть пример расписания, карта корпуса и этот чат."
    ]
  },
  {
    keywords: ["привет", "приветствую", "здравствуйте", "здравствуй", "добрый"],
    replies: [
      "Привет! О чём хочешь спросить?",
      "Привет! Могу подсказать, где расписание или карта.",
      "Здравствуйте! Спросите про пары, корпус или сайт."
    ]
  }
];

function getReply(message) {
  const words = message.toLowerCase().replace(/ё/g, "е").match(/[а-яa-z0-9]+/g) || [];
  const topic = replyTopics.find(item => item.keywords.some(word => words.includes(word)));
  if (!topic) return "Попробуй спросить о расписании, корпусе или сайте.";

  const index = Math.floor(Math.random() * topic.replies.length);
  return topic.replies[index];
}

function initChat() {
  const form = document.getElementById("chat-form");
  if (!form) return;

  const input = document.getElementById("chat-message");
  const messages = document.getElementById("chat-messages");

  function addMessage(text, own = false, audioUrl = "") {
    const entry = document.createElement("div");
    entry.classList.add("chat-entry");
    if (own) entry.classList.add("own");

    const sender = document.createElement("span");
    sender.classList.add("chat-sender");
    sender.textContent = own ? "Вы" : "Автор · автоответ";

    const body = document.createElement("p");
    body.classList.add("chat-text");
    body.textContent = text;
    entry.append(sender, body);

    if (audioUrl) {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.src = audioUrl;
      audio.setAttribute("aria-label", "Прослушать голосовое сообщение");
      entry.append(audio);
    }

    messages.append(entry);
    messages.scrollTop = messages.scrollHeight;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    addMessage(text, true);
    input.value = "";
    addMessage(getReply(text));
  });

  addMessage("Привет! Можешь спросить о расписании, корпусе или сайте.");
  form.querySelector('button[type="submit"]').disabled = false;
  initVoiceChat(addMessage);
}

function initVoiceChat(addMessage) {
  const recordButton = document.getElementById("record-voice");
  const status = document.getElementById("voice-status");
  const draft = document.getElementById("voice-draft");
  const preview = document.getElementById("voice-preview");
  const sendButton = document.getElementById("send-voice");
  const deleteButton = document.getElementById("delete-voice");

  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    status.textContent = "Запись в этом браузере недоступна. Можно отправить текст.";
    return;
  }

  let recorder = null;
  let timer = null;
  let requestNumber = 0;
  let draftUrl = "";
  const sentUrls = [];

  function releaseStream(stream) {
    stream.getTracks().forEach(track => track.stop());
  }

  function resetRecordButton() {
    recordButton.textContent = "Записать";
    recordButton.disabled = Boolean(draftUrl);
  }

  function finishRecording(current) {
    clearTimeout(timer);
    releaseStream(current.stream);
    recorder = null;
    resetRecordButton();
  }

  function stopRecording() {
    if (recorder?.state !== "recording") return;
    recordButton.disabled = true;
    status.textContent = "Готовим запись…";
    recorder.stop();
  }

  async function startRecording() {
    const request = ++requestNumber;
    recordButton.disabled = true;
    status.textContent = "Ожидаем разрешение на микрофон…";
    let stream;

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (request !== requestNumber) {
        releaseStream(stream);
        return;
      }

      const current = new MediaRecorder(stream);
      const chunks = [];
      current.addEventListener("dataavailable", event => {
        if (event.data.size) chunks.push(event.data);
      });
      current.addEventListener("stop", () => {
        if (recorder !== current) return;
        finishRecording(current);
        if (!chunks.length) {
          status.textContent = "Получилась пустая запись. Попробуй ещё раз.";
          return;
        }

        const audio = new Blob(chunks, { type: current.mimeType || chunks[0].type });
        draftUrl = URL.createObjectURL(audio);
        preview.src = draftUrl;
        draft.hidden = false;
        resetRecordButton();
        status.textContent = "Запись готова. Её можно прослушать или отправить.";
      });
      current.addEventListener("error", () => {
        if (recorder !== current) return;
        finishRecording(current);
        status.textContent = "Во время записи произошла ошибка. Попробуй ещё раз.";
      });

      current.start();
      recorder = current;
      recordButton.textContent = "Остановить";
      recordButton.disabled = false;
      status.textContent = "Идёт запись (до 30 секунд).";
      timer = setTimeout(stopRecording, 30000);
    } catch (error) {
      if (stream) releaseStream(stream);
      if (request !== requestNumber) return;
      resetRecordButton();
      status.textContent = error.name === "NotAllowedError"
        ? "Доступ к микрофону не разрешён. Можно отправить текст."
        : "Микрофон недоступен. Можно отправить текст.";
    }
  }

  function closeDraft() {
    draftUrl = "";
    preview.removeAttribute("src");
    preview.load();
    draft.hidden = true;
    resetRecordButton();
  }

  recordButton.addEventListener("click", () => {
    if (recorder) stopRecording();
    else startRecording();
  });

  sendButton.addEventListener("click", () => {
    if (!draftUrl) return;
    sentUrls.push(draftUrl);
    addMessage("Голосовое сообщение", true, draftUrl);
    closeDraft();
    status.textContent = "";
    addMessage("Голосовое добавлено. Для ответа по теме напиши вопрос текстом.");
  });

  deleteButton.addEventListener("click", () => {
    if (!draftUrl) return;
    const url = draftUrl;
    closeDraft();
    URL.revokeObjectURL(url);
    status.textContent = "Запись удалена.";
  });

  window.addEventListener("pagehide", event => {
    requestNumber++;
    if (recorder) {
      const current = recorder;
      recorder = null;
      if (current.state !== "inactive") current.stop();
      finishRecording(current);
    }
    if (event.persisted) {
      resetRecordButton();
      if (!draftUrl) status.textContent = "";
    } else {
      if (draftUrl) URL.revokeObjectURL(draftUrl);
      sentUrls.forEach(url => URL.revokeObjectURL(url));
    }
  });

  recordButton.disabled = false;
}

function initMap() {
  const container = document.getElementById("campus-map");
  if (!container) return;

  const status = document.getElementById("map-status");
  if (!window.L) {
    status.textContent = "Карта не загрузилась. Корпус можно открыть по ссылке выше.";
    return;
  }

  const campus = [55.8034302, 37.4099802];
  container.hidden = false;
  const map = L.map(container, { scrollWheelZoom: false }).setView(campus, 16);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  tiles.on("tileerror", () => {
    status.textContent = "Часть карты не загрузилась. Корпус можно открыть по ссылке выше.";
  });
  tiles.addTo(map);
  L.marker(campus, { alt: "Корпус МИЭМ", title: "Корпус МИЭМ" })
    .addTo(map)
    .bindPopup("МИЭМ НИУ ВШЭ, Таллинская улица, 34");
}

window.onload = function () {
  initFeedbackForm();
  initChat();
  initMap();
};
