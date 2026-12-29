(() => {
  const $ = id => document.getElementById(id);
  const state = { base: "", token: "", files: [] };
  const formatBytes = n => n < 1024 ? n + " B" : n < 1048576 ? (n/1024).toFixed(1)+" KB" : n < 1073741824 ? (n/1048576).toFixed(1)+" MB" : (n/1073741824).toFixed(2)+" GB";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const api = async (path, options = {}) => {
    const response = await fetch(state.base + path, { ...options, headers: { ...(options.body instanceof Uint8Array ? {} : { "Content-Type":"application/json" }), "Authorization":"Bearer "+state.token, ...(options.headers || {}) } });
    const type = response.headers.get("content-type") || "";
    if (!response.ok) {
      let message = response.statusText;
      if (type.includes("json")) { const data = await response.json(); message = data.error || message; }
      throw new Error(message);
    }
    return type.includes("json") ? response.json() : response;
  };
  function setConnection(label, tone) { $("connectionState").textContent = label; $("connectionState").className = "state "+tone; }
  async function connect() {
    const base = $("apiUrl").value.trim().replace(/\/+$/, "");
    const token = $("apiToken").value.trim();
    if (!/^https:\/\//i.test(base) || !token) throw new Error("أدخل رابط HTTPS ومفتاح الوصول.");
    state.base = base; state.token = token;
    const response = await fetch(base + "/health");
    if (!response.ok) throw new Error("تعذر الوصول إلى الخدمة.");
    const health = await response.json();
    if (!health.authConfigured) throw new Error("الخدمة تعمل لكن NOVA_VAULT_TOKEN غير مضبوط في Worker.");
    await loadFiles();
    setConnection("متصل وآمن", "good");
  }
  async function loadFiles() {
    const data = await api("/v1/files");
    state.files = data.files || [];
    $("fileCount").textContent = String(state.files.length);
    renderFiles();
  }
  function renderFiles() {
    const q = $("fileSearch").value.trim().toLowerCase();
    const files = state.files.filter(file => file.name.toLowerCase().includes(q));
    $("fileList").innerHTML = files.length ? files.map(file => `<div class="file-row"><span class="file-glyph">▤</span><div class="file-info"><b>${esc(file.name)}</b><small>${formatBytes(file.size)} · ${new Date(file.createdAt).toLocaleDateString()}</small></div><div class="file-actions"><button data-download="${esc(file.id)}">تنزيل</button><button data-delete="${esc(file.id)}">حذف</button></div></div>`).join("") : '<div class="empty"><span>⌕</span><b>لا توجد ملفات مطابقة</b></div>';
  }
  async function uploadFile(file) {
    const item = document.createElement("div");
    item.className = "upload-item";
    item.innerHTML = `<div class="upload-row"><b>${esc(file.name)}</b><small>بدء الرفع...</small></div><div class="progress"><i></i></div>`;
    $("uploadQueue").prepend(item);
    const label = item.querySelector("small"), bar = item.querySelector("i");
    try {
      const created = await api("/v1/uploads", { method:"POST", body:JSON.stringify({ name:file.name, mime:file.type || "application/octet-stream", size:file.size }) });
      const parts = created.parts;
      for (let part=0; part<parts; part++) {
        const start = part * created.chunkSize, end = Math.min(file.size, start + created.chunkSize);
        const chunk = new Uint8Array(await file.slice(start,end).arrayBuffer());
        await api("/v1/uploads/"+created.uploadId+"/parts/"+part, { method:"PUT", body:chunk, headers:{ "Content-Type":"application/octet-stream" } });
        const pct = Math.round((part+1)/parts*100);
        bar.style.width = pct+"%"; label.textContent = pct+"%";
      }
      await api("/v1/uploads/"+created.uploadId+"/complete", { method:"POST", body:"{}" });
      label.textContent = "اكتمل الرفع"; await loadFiles();
    } catch (err) { label.textContent = "فشل: "+err.message; label.style.color = "#ff718d"; throw err; }
  }
  async function downloadFile(id) {
    const response = await api("/v1/files/"+id);
    const blob = await response.blob();
    const file = state.files.find(x => x.id === id);
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = file?.name || "nova-file"; a.click(); URL.revokeObjectURL(url);
  }
  async function deleteFile(id) {
    if (!confirm("هل تريد حذف هذا الملف نهائياً؟")) return;
    await api("/v1/files/"+id, { method:"DELETE" }); await loadFiles();
  }
  $("connectBtn").addEventListener("click", async () => {
    $("connectBtn").disabled = true; setConnection("جارٍ الفحص...", "neutral");
    try { await connect(); } catch (err) { setConnection("فشل الاتصال", "bad"); alert(err.message); }
    finally { $("connectBtn").disabled = false; }
  });
  $("refreshBtn").addEventListener("click", async () => { try { await loadFiles(); } catch (err) { alert(err.message); } });
  $("fileInput").addEventListener("change", async event => {
    const files = [...event.target.files]; event.target.value = "";
    for (const file of files) { try { await uploadFile(file); } catch (err) { console.error(err); } }
  });
  $("fileSearch").addEventListener("input", renderFiles);
  $("fileList").addEventListener("click", async event => {
    const download = event.target.closest("[data-download]"), remove = event.target.closest("[data-delete]");
    try { if (download) await downloadFile(download.dataset.download); if (remove) await deleteFile(remove.dataset.delete); }
    catch (err) { alert(err.message); }
  });
})();
