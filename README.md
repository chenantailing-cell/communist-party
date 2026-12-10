# 党课题库（网页版）

在线地址：**https://chenantailing-cell.github.io/communist-party/**

按四种题型浏览（单选 / 多选 / 填空 / 判断），每种题型内的小题按题目背景的历史时间先后排列；「时间轴」视图把四类混一起按年代串；「概念」按十一课归集概念；「党史」按时间串起建党以来的关键事件。「错题合集」只放按答题截图上传的「错题录入」，按四种题型归集：先看四种题型及各自错题数，点进去只看该题型的错题。录入题分十七批存在 `data/mistakes.json`、`data/mistakes2.json`、`data/mistakes3.json`、`data/mistakes4.json`、`data/mistakes5.json`、`data/mistakes6.json`、`data/mistakes7.json`、`data/mistakes8.json`、`data/mistakes9.json`、`data/mistakes10.json`、`data/mistakes11.json`、`data/mistakes12.json`、`data/mistakes13.json`、`data/mistakes14.json`、`data/mistakes15.json`、`data/mistakes16.json`、`data/mistakes17.json`，只出现在错题合集里，不并入四类题，也只记正确答案；本地「标记复习」只进「待复习」，不进错题合集。每道错题带「错误次数」，默认 1 次，可在卡片上用 − / +1 调整，次数存浏览器本地。

## 目录

```
index.html          入口页
assets/app.js       前端逻辑：读取、排序、渲染、错题标记与录入题
data/manifest.json  名单：网页要加载哪些套（只追加）
data/corrections.json  修正：按 id 改答案/补时间，不动已上传的套题
data/sets/<setId>.json 一套题一个文件，文件名 = 日期 + 序号
data/concepts.json  「概念」分类：十一课的概念条目，按课次
data/history.json   「党史」专栏：74 条事件，按时间
data/mistakes.json  「错题录入①」：按第一张截图整理的错题，只记正确答案，只进错题合集
data/mistakes2.json 「错题录入②」：按第二张截图整理的错题，同样只进错题合集
data/mistakes3.json 「错题录入③」：按第三张截图整理的错题，同样只进错题合集
data/mistakes4.json 「错题录入④」：按第四张截图整理的错题，同样只进错题合集
data/mistakes5.json 「错题录入⑤」：按第五张截图整理的错题，同样只进错题合集
data/mistakes6.json 「错题录入⑥」：按第六张截图整理的错题，同样只进错题合集
data/mistakes7.json 「错题录入⑦」：按第七张截图整理的错题，同样只进错题合集
data/mistakes8.json 「错题录入⑧」：按第八张截图整理的错题，同样只进错题合集
data/mistakes9.json 「错题录入⑨」：按第九张截图整理的错题，同样只进错题合集
data/mistakes10.json 「错题录入⑩」：按第十张截图整理的错题，同样只进错题合集
data/mistakes11.json 「错题录入⑪」：按第十一张截图整理的错题，同样只进错题合集
data/mistakes12.json 「错题录入⑫」：按第十二张截图整理的错题，同样只进错题合集
data/mistakes13.json 「错题录入⑬」：按第十三张截图整理的错题，同样只进错题合集
data/mistakes14.json 「错题录入⑭」：按第十四张截图整理的错题，同样只进错题合集
data/mistakes15.json 「错题录入⑮」：按第十五张截图整理的错题，同样只进错题合集
data/mistakes16.json 「错题录入⑯」：按第十六张截图整理的错题，同样只进错题合集
data/mistakes17.json 「错题录入⑰」：按第十七张截图整理的错题，同样只进错题合集
source/md2json.py   把 markdown 题库转成 sets/*.json
source/党课题库.md   题库源文件（唯一手工维护的地方）
source/concepts2json.py  概念 md → data/concepts.json
source/概念.md      概念源文件（按课次手工维护）
source/history2json.py  党史 md → data/history.json
source/党史.md      党史源文件（按阶段手工维护）
CHANGELOG.md        每套一行流水账
```

## 加一套新题（三步）

1. 在 `source/党课题库.md` 里继续往下录，每题末尾写一行 `**时间：** 1945年4月 七大`。
2. 转换（在仓库根执行，需要 Python 3）：

   ```bash
   python source/md2json.py source/党课题库.md \
     --set 2026-11-22-02 --title "第二套" \
     --out data/sets --manifest data/manifest.json
   ```

   脚本会把新文件名追加进 `data/manifest.json`，已有套题文件不动。
3. `git add -A && git commit -m "新增：2026-11-22-02" && git push`。

## 加概念（按课次，十一课）

「概念」是独立分类，存在 `data/concepts.json`，不混进任何一套题，也不动已有套题。

1. 在 `source/概念.md` 里按课次加一节 `## 第X课 课名`，每条概念一个 `### 第 N 条`：

   ```markdown
   ## 第一课 党的性质与指导思想

   ### 第 1 条

   **概念：** 党的性质

   **释义：** 中国共产党是中国工人阶级的先锋队……

   **补充：** （补充释义必须整体用（）括起）

   **时间：** 2022年10月 现行党章      ← 可省略

   **标签：** 党章、性质                ← 可省略，课次标签自动加
   ```

2. 转换（在 `site/` 下执行）：

   ```bash
   python source/concepts2json.py source/概念.md --out data/concepts.json
   ```

3. 网页「概念」标签页按课次顺序显示，条目 id 形如 `concept-01-001`，直接可追溯到课次。

校验：同课内概念重名、条号重复、缺释义、补充没用（）括起，转换会报错且不写入；跨课重名只提示，留到最后统一合并时确认。

## 加党史事件

「党史」是独立栏目，存在 `data/history.json`，与四类题、概念、时间轴都不混。

1. 在 `source/党史.md` 的阶段标题下加一条，五要素逐项写：

   ```markdown
   ## 一、建党与大革命时期（1921—1927）

   ### 第 N 条

   **时间：** 1921年7月

   **地点：** 上海法租界望志路106号（今兴业路76号）、浙江嘉兴南湖游船

   **人物：** 毛泽东、董必武等13名代表

   **事件：** 中国共产党第一次全国代表大会召开……

   **影响：** 中国共产党成立后……

   **标签：** 建党、一大        ← 可省略
   ```

2. 转换（在 `site/` 下执行）：

   ```bash
   python source/history2json.py source/党史.md --out data/history.json
   ```

3. 网页「党史」标签页按时间顺序显示，阶段标题会作为分段；条目 id 形如 `history-001`。

校验：五要素缺项、时间无法解析、条号重复、时间顺序颠倒，转换会报错且不写入。

## 加错题录入（按截图整理）

「错题录入」是独立数据，按批次存在 `data/mistakes.json`、`data/mistakes2.json`、`data/mistakes3.json`、`data/mistakes4.json`、`data/mistakes5.json`、`data/mistakes6.json`、`data/mistakes7.json`、`data/mistakes8.json`、`data/mistakes9.json`、`data/mistakes10.json`、`data/mistakes11.json`、`data/mistakes12.json`、`data/mistakes13.json`、`data/mistakes14.json`、`data/mistakes15.json`、`data/mistakes16.json`、`data/mistakes17.json`，只在「错题合集」里显示，不并入四类题，也不写入浏览器标记；「待复习」只放本地标记复习的题。

```json
{
  "id": "mistakes-2026-12-07",
  "title": "错题录入 2026-12-07",
  "questions": [
    {
      "id": "mx-2026-12-07-01",
      "no": 1,
      "type": "single",
      "stem": "……",
      "options": ["A. ……", "B. ……", "C. ……", "D. ……"],
      "answer": "B",
      "explain": "",
      "tags": []
    }
  ]
}
```

- 错题录入按批次分文件：`data/mistakes.json` 是第一批（页面显示「错题录入 ①」），`data/mistakes2.json` 是第二批（「错题录入 ②」），`data/mistakes3.json` 是第三批（「错题录入 ③」），`data/mistakes4.json` 是第四批（「错题录入 ④」），`data/mistakes5.json` 是第五批（「错题录入 ⑤」），`data/mistakes6.json` 是第六批（「错题录入 ⑥」），`data/mistakes7.json` 是第七批（「错题录入 ⑦」），`data/mistakes8.json` 是第八批（「错题录入 ⑧」），`data/mistakes9.json` 是第九批（「错题录入 ⑨」），`data/mistakes10.json` 是第十批（「错题录入 ⑩」），`data/mistakes11.json` 是第十一批（「错题录入 ⑪」），`data/mistakes12.json` 是第十二批（「错题录入 ⑫」），`data/mistakes13.json` 是第十三批（「错题录入 ⑬」），`data/mistakes14.json` 是第十四批（「错题录入 ⑭」），`data/mistakes15.json` 是第十五批（「错题录入 ⑮」），`data/mistakes16.json` 是第十六批（「错题录入 ⑯」），`data/mistakes17.json` 是第十七批（「错题录入 ⑰」）；十七批都只出现在错题合集里。
- `answer`：单选 / 多选写字母（多选如 `"ABC"`），判断写 `正确` / `错误`，填空写答案文本。
- 同一道题在四类题里已有答案且与截图不一致时，以录入数据为准，题库原文件不动。
- 录入题在卡片上不显示「标记复习」按钮，只显示「仅记正确答案」。

## 发布（本机网络受限，走 API）

这台机器上 `github.com` 不可达（`git push` / SSH / 网页全被挡），只有 `api.github.com` 通，所以发布用 API 直推：

```bash
set GITHUB_TOKEN=github_pat_xxx
python source/publish.py --repo chenantailing-cell/communist-party --root . --enable-pages --message "新增：2026-11-22-02"
```

`publish.py` 会把当前目录所有文件打成一次提交推到 `main`（已存在分支时基于它更新，不会丢历史）。
在**网络正常**的机器上也可以照常 `git push`，两条路等价。

## 本地预览

```bash
python -m http.server 8123
# 浏览器打开 http://127.0.0.1:8123/
```

## 说明

- 静态站：不能在线改答案。发现错题改 `data/corrections.json`（按 id 覆盖字段），旧套题保持原样。
- 「标记复习」和每题的「错误次数」都存在浏览器本地（localStorage），换设备不跟随；「标记复习」只进「待复习」，不进错题合集。2026-12-08 起旧标记已清空一次。
- 错题合集 = `data/mistakes.json` / `data/mistakes2.json` / `data/mistakes3.json` / `data/mistakes4.json` / `data/mistakes5.json` / `data/mistakes6.json` / `data/mistakes7.json` / `data/mistakes8.json` / `data/mistakes9.json` / `data/mistakes10.json` / `data/mistakes11.json` / `data/mistakes12.json` / `data/mistakes13.json` / `data/mistakes14.json` / `data/mistakes15.json` / `data/mistakes16.json` / `data/mistakes17.json` / `data/mistakes18.json` / `data/mistakes19.json` / `data/mistakes20.json` 的录入题，不含本地标记题；录入题只记正确答案，卡片上没有标记按钮，页面按「错题录入 ① / ② / ③ / ④ / ⑤ / ⑥ / ⑦ / ⑧ / ⑨ / ⑩ / ⑪ / ⑫ / ⑬ / ⑭ / ⑮ / ⑯ / ⑰ / ⑱ / ⑲ / ⑳」分批显示。
- 错题卡片显示「错误 N 次」，默认 1 次；点「+1」记一次新错误，点「−」纠正手滑。次数按题目 id 存在 `localStorage` 的 `dangke.wrong.v1`，换设备不跟随。
- 错题合集只统计四类题（单选 / 多选 / 填空 / 判断）；在概念、党史卡片上标记的条目不会进入错题合集。
