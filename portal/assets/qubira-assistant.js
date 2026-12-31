(() => {
  "use strict";
  if (window.__QUBIRA_WIDGET_V1__) return;
  window.__QUBIRA_WIDGET_V1__ = true;

  const API = "https://qubera-ai-lab.qubera.workers.dev";
  const mount = () => {
    if (!document.body || document.getElementById("qubira-ai-host")) return;
    const host = document.createElement("div");
    host.id = "qubira-ai-host";
    document.body.appendChild(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML =
      '<link rel="stylesheet" href="/assets/qubira-assistant.css">' +
      '<button class="launcher" type="button" aria-label="افتح مساعد QUBIRA" aria-expanded="false">' +
        '<span class="mark">Q</span><span class="launcher-copy"><b>QUBIRA AI</b><small>مساعد المنصة الذكي</small></span><span class="online-dot"></span>' +
      '</button>' +
      '<section class="panel" role="dialog" aria-label="مساعد QUBIRA" aria-modal="false" hidden>' +
        '<header class="head"><div class="brand"><span class="brand-mark">Q</span><span><b>QUBIRA AI</b><small>مساعدك داخل المنصة</small></span></div><button class="close" type="button" aria-label="إغلاق">×</button></header>' +
        '<div class="state"><i></i><span>متصل بمحرك QUBIRA AI</span></div>' +
        '<div class="messages" aria-live="polite"><div class="message assistant"><p>مرحباً! أنا مساعد QUBIRA. اسألني عن المنصة أو التقنيات أو الأدوات، وسأحاول إرشادك بإجابات مدعومة بالمراجع.</p></div></div>' +
        '<form class="composer"><textarea maxlength="4000" rows="2" placeholder="اكتب سؤالك هنا..." aria-label="رسالتك" required></textarea><div class="composer-foot"><span class="hint">Enter للإرسال · Shift+Enter لسطر جديد</span><button class="send" type="submit" aria-label="إرسال">➤</button></div></form>' +
        '<div class="status" role="status">لا يُرسل محتوى الصفحة أو الحقول تلقائياً.</div>' +
      '</section>';

    const $ = (selector) => root.querySelector(selector);
    const launcher = $(".launcher");
    const panel = $(".panel");
    const close = $(".close");
    const form = $(".composer");
    const input = $("textarea");
    const messages = $(".messages");
    const status = $(".status");
    const sendButton = $(".send");

    const toggle = (open) => {
      panel.hidden = !open;
      launcher.setAttribute("aria-expanded", String(open));
      if (open) input.focus();
    };
    launcher.addEventListener("click", () => toggle(panel.hidden));
    close.addEventListener("click", () => toggle(false));

    const addMessage = (text, role, refs) => {
      const item = document.createElement("div");
      item.className = "message " + role;
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      item.appendChild(paragraph);
      if (Array.isArray(refs) && refs.length) {
        const sourceList = document.createElement("div");
        sourceList.className = "sources";
        const heading = document.createElement("b");
        heading.textContent = "المراجع";
        sourceList.appendChild(heading);
        refs.slice(0, 5).forEach((ref) => {
          if (!ref || !ref.url) return;
          const link = document.createElement("a");
          link.href = ref.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = ref.title || ref.url;
          sourceList.appendChild(link);
        });
        item.appendChild(sourceList);
      }
      messages.appendChild(item);
      messages.scrollTop = messages.scrollHeight;
    };

    let busy = false;
    const send = async () => {
      const question = input.value.trim();
      if (!question || busy) return;
      addMessage(question, "user");
      input.value = "";
      busy = true;
      sendButton.disabled = true;
      status.textContent = "يفكر مساعد QUBIRA...";
      try {
        const response = await fetch(API + "/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: question,
            locale: document.documentElement.lang || "ar"
          })
        });
        const data = await response.json();
        if (!response.ok) {
          const message = data && data.error && (data.error.message || data.error);
          throw new Error(typeof message === "string" ? message : "تعذر الحصول على إجابة.");
        }
        addMessage(data.answer || "لم يصل رد نصي من النموذج.", "assistant", data.references || []);
        status.textContent = "اكتمل الرد · مصادر مسترجعة: " + (Number(data.retrieved) || 0);
      } catch (error) {
        addMessage("تعذر الاتصال بمساعد QUBIRA: " + (error.message || "خطأ غير معروف"), "assistant");
        status.textContent = "تحقق من الاتصال ثم حاول مرة أخرى.";
      } finally {
        busy = false;
        sendButton.disabled = false;
        input.focus();
      }
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      send();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();