# 語言夜市

https://102938374jdk.github.io/lang-market/

給中文使用者的八語學習網：馬來、泰、越南、印尼、菲律賓、柬埔寨、日、韓。雙擊 `index.html` 即可使用。

- 學法照「字根五感單字」（../word-senses）：字根有圖、記憶句、心智圖、拆解、小測驗；單字頁有圖像算式、例句、易混淆字、五感聯想、描寫、筆記；左側固定選單
- 其他：12 單元 × 10 句、文字發音、4 個句型、1 段對話、排句子、間隔複習（1、2、4、8、16 天）
- 進度存在瀏覽器 localStorage（鍵 `lang-market-v1`，用「語言代碼＋句子編號」記錄，所以不要更動既有句子的順序）

## 改內容
- `data/units.js`：共用的中文課綱
- `data/<語言>.js`：每行 `原文|拼音|備註`，順序必須和課綱一致
- 改完跑 `python tools/make_audio.py <語言>`（edge-tts，只補新句，可重跑）→ `node tools/check.cjs` → `node tools/test.cjs`

## 單字表（每語言 10,000 字）
- `data/words/<語言>.js`：每行 `單字|拼音|中文|詞性`，由常用到少用；進度以單字本身為鍵，順序可變
- **不要直接重建字表**：日、越、印尼、馬、菲的常用順序與補字是後來由 `tools/roots_src/applyw.py` 做的，重建後要再跑一次
- 來源與翻譯原始檔在 `tools/words_src/`（cand＝候選、bout＝翻譯）；重建：`python -X utf8 tools/build_words.py tools/words_src`；更正翻譯寫在該檔的 `FIX`
- 發音：`python -X utf8 tools/make_word_audio.py`，每 100 字一包放 `audio/w/`，可中斷重跑；缺檔時網頁改用瀏覽器內建語音
- 授權：Wiktionary／FrequencyWords 為 CC BY-SA，公開發布要保留首頁下方的出處

## 字根（data/roots/<語言>.js、data/icons.js，程式產生，勿手改）
- 每語言 roots：`字根|漢字|唸法|意思|圖名|類別|記憶句|其他形式|家族單字(36進位)`；parts＝單字拆解；icons＝單字配圖；ex＝例句
- 原始檔在 `tools/roots_src/`：rout＝記憶句、gout＝已驗證為假的拆解、mout＝成分中文、affix.py＝馬／印尼／菲前後綴
- 流程：ety.py（kaikki 詞源）→ stage1.py（拆解、家族）→ rrun.py（寫記憶句）→ grun.py（驗證推測拆解）→ stage3.py（合併輸出）。下載的大檔（ety/、tat/、icon/）沒有保留，要重抓
- 字表順序一變就要重跑 stage1、stage3，因為資料用單字序號連結
- 記憶句和字根用編號對應，重跑 stage1 會覆蓋 rin/ 批次檔；stage3 會印「對不上」提醒錯位
- 測試分段跑：`node tools/test.cjs roots flow`（段落名見檔頭）

## 加新語言
新增 `data/xx.js`、在 `index.html` 引入、`art.js` 加圖、`tools/load.cjs` 與 `tools/make_audio.py` 加代碼與語音。

## 上線
- GitHub Pages：改完 commit＋push main 即更新（`tools/` 只在本機，沒有上傳）
- claude.ai 線上版：單字音檔用 `tools/bundle_audio.cjs` 併檔後上傳

## 資料來源與授權
- 單字、詞源：[Wiktionary](https://www.wiktionary.org/)（經 kaikki.org 整理）與 [FrequencyWords](https://github.com/hermitdave/FrequencyWords)，CC BY-SA；`data/words/`、`data/roots/` 為改作，同樣以 CC BY-SA 4.0 釋出
- 例句：[Tatoeba](https://tatoeba.org/)，CC BY 2.0 FR
- 柬埔寨語詞庫：SBBIC、khmer_segmenter（MIT）
- 圖片：[Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji)，MIT
- 發音為電腦合成語音；中文翻譯與記憶句由 AI 協助編寫，少數可能不準確
