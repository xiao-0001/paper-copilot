// 共用：頁首導覽、AI 設定、呼叫 OpenRouter
{
const NAV = [["index.html", "首頁"], ["search.html", "規則搜尋"], ["checklist.html", "投稿前清單"], ["rebuttal.html", "Rebuttal 檢查"]];
const here = location.pathname.split("/").pop() || "index.html";
const header = document.querySelector("header.top .wrap");
if (header) {
  header.innerHTML = `<a class="logo" href="index.html"><i></i>投稿全流程助手</a>
  <nav class="main">${NAV.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ""}>${t}</a>`).join("")}
  <a href="https://xiaoce.me/venue-handbook/" target="_blank" rel="noopener">速查手冊 ↗</a></nav>
  <button class="ghost" id="theme" type="button" aria-label="切換淺色或深色"></button>
  <button class="ghost" id="ai-open" type="button">AI 設定</button>`;
}

const store = {
  get(k, d = "") { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

// 淺色／深色切換：記在瀏覽器裡，換頁也維持
const root = document.documentElement;
const sysDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
function applyTheme(t) {
  if (t) root.dataset.theme = t; else delete root.dataset.theme;
  const dark = t ? t === "dark" : sysDark();
  const b = document.getElementById("theme");
  if (b) b.textContent = dark ? "淺色" : "深色";
}
applyTheme(store.get("theme"));
document.getElementById("theme")?.addEventListener("click", () => {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : sysDark();
  const next = dark ? "light" : "dark";
  store.set("theme", next); applyTheme(next);
});

const dlg = document.createElement("dialog");
dlg.innerHTML = `<h2>AI 設定</h2>
<p class="small">網站本身不含任何 API key。你的 OpenRouter key 只存在這個瀏覽器的 localStorage，呼叫時從你的瀏覽器直接送到 OpenRouter，不會經過其他伺服器、也不會上傳到 GitHub。</p>
<label for="ai-key">OpenRouter API key</label>
<input id="ai-key" type="password" placeholder="sk-or-..." autocomplete="off">
<p class="note">到 openrouter.ai 的 Keys 頁面免費申請。</p>
<label for="ai-model">模型</label>
<input id="ai-model" type="text">
<p class="note">預設 openrouter/free：OpenRouter 會自動挑一個免費模型，所以每次結果可能不同。</p>
<div class="row" style="margin-top:14px"><button id="ai-save" type="button">儲存</button><button id="ai-clear" class="ghost" type="button">清除 key</button><button id="ai-close" class="ghost" type="button">關閉</button></div>`;
document.body.append(dlg);
const $ = (id) => document.getElementById(id);
$("ai-open")?.addEventListener("click", () => { $("ai-key").value = store.get("or_key"); $("ai-model").value = store.get("or_model", "openrouter/free"); dlg.showModal(); });
$("ai-save").onclick = () => { store.set("or_key", $("ai-key").value.trim()); store.set("or_model", $("ai-model").value.trim() || "openrouter/free"); dlg.close(); document.dispatchEvent(new Event("ai-change")); };
$("ai-clear").onclick = () => { store.del("or_key"); $("ai-key").value = ""; document.dispatchEvent(new Event("ai-change")); };
$("ai-close").onclick = () => dlg.close();

window.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.store = store;
window.hasKey = () => !!store.get("or_key");
window.openAI = () => $("ai-open").click();
window.askAI = async (system, user) => {
  const key = store.get("or_key");
  if (!key) throw new Error("還沒設定 API key，請按右上角「AI 設定」。");
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json", "X-Title": "Paper Copilot" },
    body: JSON.stringify({ model: store.get("or_model", "openrouter/free"), messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`OpenRouter 回傳 ${res.status}：${data?.error?.message || "未知錯誤"}`);
  return { text: data.choices?.[0]?.message?.content || "（模型沒有回傳內容）", model: data.model || "" };
};
window.COLORS = { "acl-arr": "#e6261f", neurips: "#0a5cff", iclr: "#00a05a", icml: "#d99a00", cvpr: "#7a3cff", emnlp: "#ff6a00", aaai: "#0097a7", iccv: "#c2185b", eccv: "#5d4037" };
}
