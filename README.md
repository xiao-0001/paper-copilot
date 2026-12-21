# 頂會投稿全流程助手

生成式 AI 課程期末專案。網站：https://xiaoce.me/paper-copilot/

| 站 | 頁面 | 做什麼 |
|---|---|---|
| 查規則 | [速查手冊](https://xiaoce.me/venue-handbook/) | 6 個會議、132 條規定，每條附官方原文 |
| 問細節 | search.html | BM25 搜尋三個資料庫，AI 只根據前 5 筆回答（RAG） |
| 投稿前 | checklist.html | 規定變成檢查清單 |
| 收到審稿 | rebuttal.html | 規則檢查 + AI 審稿人回饋與改寫（第 8 週 v2 prompt），改寫結果再檢查一次 |

- 靜態網站，不用安裝。`python3 build.py` 從速查手冊的資料產生 `data/rules.js`。
- 網站與 repo 都不含任何 API key。AI 功能使用者自己輸入 OpenRouter key，只存在瀏覽器 localStorage，由瀏覽器直接呼叫 OpenRouter。
