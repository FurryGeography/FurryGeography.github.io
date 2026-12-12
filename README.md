# Dingkang Teng · 学术主页

基于 [Nuxt UI](https://ui.nuxt.com) + [Nuxt Content](https://content.nuxt.com) + [@nuxtjs/i18n](https://i18n.nuxtjs.org)，静态部署到 GitHub Pages。

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # 生产构建
```

## 多语言怎么管理

| 内容 | 放在哪里 | 写法 |
| --- | --- | --- |
| 界面文字（导航、按钮、栏目标题…） | `i18n/locales/en.json`、`zh.json` | 传统 i18n 键值，组件里 `t('nav.home')` |
| 标签、链接类型（会反复复用的短词） | 同上，`tags.*`、`links.*` | 内容里只写键，例如 `tags: [working]` |
| 站点内容（个人资料、论文、项目…） | `content/` 下的**单个文件** | 每个字段里同时写各语言 |

某个语言缺少界面文字时回退显示英文。

内容字段的三种写法：

```yaml
venue: Sustainable Cities and Society   # 字符串：所有语言共用
title: { en: Projects, zh: 项目经验 }     # 按语言取值，缺少的语言回退到英文
pronouns: { en: he/him, zh: '' }        # 空字符串：在该语言下不显示
```

Markdown 正文用 `::lang` 块区分语言；块外的内容所有语言共用，某语言没有块时显示英文块：

```md
::lang{code="en"}
English text…
::

::lang{code="zh"}
中文内容……
::
```

块里如果还要嵌套组件，要多加一个冒号（`:::warning`、`::::card`）。正文里的方括号要转义成 `\[J\]`，否则会被 MDC 当成语法吞掉。

### 新增一种语言

语言列表只在 [nuxt.config.ts](nuxt.config.ts) 顶部的 `locales` 里写一次，网址、语言菜单、日期格式、组件自带文字、静态页面生成都从这里读取。以日语为例：

1. `locales` 加一行：

   ```ts
   { code: 'ja', language: 'ja-JP', name: '日本語' }
   ```

   - `code`：网址前缀（`/ja/...`），也是内容里的语言键。
   - `language`：BCP 47 语言标签，决定日期格式、`<html lang>` 和 Nuxt UI 组件自带文字（如"目录"）的语言。
   - `name`：语言菜单里显示的名字。
   - 阿拉伯语等从右往左书写的语言再加 `dir: 'rtl'`。

2. 新建 `i18n/locales/ja.json`，照着 `en.json` 翻译。没翻译的键显示英文，可以先只放一个 `{}`。
3. 内容里需要翻译的地方补上日语：字段写 `title: { en: ..., zh: ..., ja: ... }`，正文加 `::lang{code="ja"}` 块。没补的同样显示英文。

两种语言时右上角是一键切换按钮，三种及以上自动变成下拉菜单。

## 内容目录

```
content/
  profile.yml          个人资料、简介、研究方向、社交链接
  collaborators.yml    合作者名录：多语言姓名 + 可选链接
  experience.yml       教育、工作、资格证书、奖项、技能、语言
  publications/<名称>/ 每篇成果一个文件夹：index.md（frontmatter 是元数据，正文可选）
                       和它的封面图、cite.bib、PDF 等文件
  projects/<名称>/     每个项目一个文件夹，同上
  toolkit/<工具>/*.md  工具文档，index.md 为概览，文件名前的数字决定顺序
public/                全站共用的文件：头像、学校标志、简历等，用 /images/avatar.jpg 这样的路径引用
```

### 附件和内容放在一起

成果、项目的图片和文件直接放在它自己的文件夹里，在 index.md 里只写文件名：

```yaml
# content/publications/metro-evcs-integration/index.md
links:
  - type: bibtex
    url: cite.bib          # 同文件夹里的 cite.bib
image:
  src: featured.jpg        # 同文件夹里的 featured.jpg
```

正文里的图片也一样：`![研究区域](map.png)`。文件会发布在页面网址下面，例如 `/publications/metro-evcs-integration/cite.bib`。只有文件夹里真实存在的文件会被替换成网址，所以写错文件名时会原样保留，页面上显示为坏链接。

这个功能由 `modules/content-assets.ts` 提供，对 `content/` 下所有文件夹都有效（开源工具也可以这样放）。新增、删除附件后开发服务器会自动更新；如果新加的附件在页面上不显示，保存一下引用它的 index.md 即可。

### 合作者与作者列表

`collaborators.yml` 里每个人只有 `name` 和可选的 `link`：

```yaml
people:
  chengxiang-zhuge:
    name: { en: Chengxiang Zhuge, zh: 诸葛承祥 }
    link: https://example.com   # 可选，填了就显示为超链接
```

论文里用 ID 引用作者，本人写 `me`（自动加粗）：

```yaml
authors: [me, justin-tang, chengxiang-zhuge]
```

不在名录里的 ID 会原样显示，所以临时作者也可以直接写全名。

### 把项目列入成果

项目的 frontmatter 里加一个 `publication`，它就会同时出现在"主要成果"列表（和首页近期成果）里；标题、链接沿用项目自己的，点击进入项目页。不写则只在项目页出现。

```yaml
publication:
  authors: [ruichen-ma, me, chengxiang-zhuge]
  type: whitepaper        # 与论文的 type 相同，另有 whitepaper（白皮书）
  venue: The Hong Kong Polytechnic University
  # 可选：status、details、doi、date（默认用项目的 date）、featured
```

### 标签

内容里写键，显示文字在界面文字里管理：

```yaml
# content/projects/xxx/index.md
tags: [working, land-use]
```

```jsonc
// i18n/locales/en.json            // i18n/locales/zh.json
"tags": {                          "tags": {
  "working": "Working",              "working": "工作成果",
  "land-use": "Land Use"             "land-use": "土地利用"
}                                  }
```

新增标签：在两个语言文件的 `tags` 里各加一行。找不到键的标签会原样显示文字，但建议都写成键，这样中文页面会显示翻译，筛选时也能和其他条目的同一标签归到一起。

标签可以点击：在项目经验、开源工具、主要成果里，点击后回到所在栏目的列表页，只显示带同一个标签的条目（网址是 `/projects?tag=working`），页面顶部可以一键清除筛选。标签按键匹配，同一个意思请用同一个键（例如论文和项目都用 `electric-vehicle`）。

### 链接

```yaml
links:
  - type: code
    url: https://github.com/...
  - type: webgis
    url: https://...
```

`type` 是链接类型的键：按钮文字在语言文件的 `links.<type>`，图标在 `app/app.config.ts` 的 `site.linkIcons`。新增一种链接：两个语言文件的 `links` 各加一行文字，`linkIcons` 加一行图标（不加则用默认链接图标）。填了 `doi` 会自动生成 DOI 按钮。

链接地址：外部写完整 URL；站内页面写 `/toolkit/...`（自动加语言前缀）；同文件夹里的文件直接写文件名，如 `cite.bib`；`public/` 下的文件写 `/uploads/...pdf`。文件都在新标签页打开。

## 其他功能

- **搜索**：导航栏右上角的搜索按钮，或按 Ctrl/⌘ + K。可以搜到各栏目、成果（标题、作者、期刊）、项目、开源工具各页，以及正文里的小标题；只搜当前语言。搜索数据在第一次打开搜索框时才加载。
- **近期成果**：首页显示引用格式，英文版用 APA 第 7 版，中文版用 GB/T 7714—2025（在 `app/app.config.ts` 的 `site.citation` 里按语言设置）。作者名用文献本身的语言：中文标题的成果用中文名，其余用英文名（APA 为 `Zhuge, C.`，GB/T 为 `Zhuge Chengxiang`）。GB/T 把名录里有中文名的人的英文名当作汉语拼音，名用全称，其他人名缩写（`Tang J H C G`），所以拼音姓名的合作者最好在 `content/collaborators.yml` 里补上中文名。投稿中的成果两种格式都不写期刊名。格式规则在 `app/components/PublicationCitation.vue`。
- **我的地理足迹**：首页底部的地图。在 `content/experience.yml` 的教育或工作经历里加一个 `map`（`coordinates: [纬度, 经度]`、`location` 地点、`color` 圆点颜色、`label` 名称标签放在哪一侧），这条经历就会出现在地图上，名称、学位/职位和时间直接取自这条经历。底图在 `app/app.config.ts` 的 `site.geography` 里设置：中文页面用中科星图，其他语言按访客 IP 判断（中国大陆用中科星图，其他地区用 OpenStreetMap）。
- **友情链接**：每页页脚上方的一行，写在 `content/links.yml`（`name` 名字、`url` 网址，可选 `icon` 小图标和 `description` 鼠标悬停时的介绍）。`icon` 可以写 Iconify 图标名，也可以写图片地址。列表为空时整行不显示。
- **研究方向卡片**：首页"我的研究"下方的卡片，写在 `content/profile.yml` 的 `researchAreas`（`icon` 图标、`title` 标题、`description` 一两句说明）。删掉这一项就不显示卡片。
- **外观**：主色和中性色在 `app/app.config.ts` 的 `ui.colors`（现在是深青绿 `teal` 和暖灰 `stone`）。标题用衬线体（英文 Source Serif 4，中文思源宋体），正文用无衬线体，在 `app/assets/css/main.css` 里设置。首页顶部的等高线背景在 `app/components/TopoBackground.vue`，改里面的 `peaks` 可以调整山头位置和圈数。
