# 发布与访问范围

本文件定义发布权限、字段、身份和引用契约。处理步骤见[内容管线](CONTENT_PIPELINE.md)，
页面职责与展示规则见[架构](ARCHITECTURE.md)，上传与验收见[部署](DEPLOYMENT.md)。

## 基本原则

私有研究仓库下称 private，本站公共仓库下称 public；canonical 指 private 中唯一维护的规范研究记录。

文件可读取不等于允许发布；允许网页阅读不等于允许进入 Git；不提供下载按钮也不构成访问控制。
每项内容按精确版本和具体渠道决定公开范围。

private 新增字段默认不公开。公开字段须由本文件对应契约允许、同步器显式序列化，并由读取端
schema 接受；字段结构按集合校验。各节标明严格结构的发布选择与生成对象拒绝额外字段，
不复制完整来源记录。以下各节列出具体结构与例外。

## private 公开接口

private 根目录的 `web/publication.json` 是获准 private 内容的唯一网站发布选择入口：

| 字段 | 内容 |
| --- | --- |
| `publication_scopes` | 公开范围：`website_public`、`internal_public` |
| `works` | 译文的 `work_id`、`publication_scope` 与 `work_json_path` |
| `records` | 研究记录的公开身份、范围、类型、定位、公开显示文字、来源与成稿选择 |
| `books` | 网站书籍记录的 `book_id`、`publication_scope` 与 `editorial_path` |
| `archive_taxonomy` | 可选的档案分类选择：`publication_scope`、`editorial_path` |
| `glossary` | 可选的术语表选择：`publication_scope`、`source_paths` |
| `timeline` | 必选的年表记录类型与成稿选择：`record_kinds`、`editorial_path` |
| `works_catalog` | 必选的作品目录成稿选择：`editorial_path` |
| `life` | 必选的生平成稿选择：`editorial_path` |
| `circle` | 必选的交往与活动成稿选择：`editorial_path` |

同步器只消费 `works`、`records`、`books` 中 `publication_scope = website_public` 的条目；
`internal_public` 不进入公共网站生成输入或 `dist/`。页面根选择不扩展这些条目的公开范围。
`work_json_path`、`record_path`、`source_path` 相对 private 仓库根目录解析；
canonical 事实、原文、译文、来源与权利证据保持各自的维护位置，接口不另存其副本。IFI、Readings、
年表、作品目录、生平与交往页面的公开文字由 `web/editorial/` 维护，经对应选择中的
`editorial_path` 选择。研究条目与页面选择按下文的字段契约校验。

## 三种网站状态

| 状态 | 公开页面 | 正文进入 public 静态构建 | 用途 |
| --- | --- | --- | --- |
| 全文公开 | 完整文本与来源说明 | 是 | private 清单中标记为 `website_public` 的译文 |
| 公开目录 | 作品、版本和外部来源 | 否 | 可以公开事实，但不能提供正文 |
| 小组研读 | 只公开目录状态 | 否 | 因版权或协作阶段仅供内部学习 |

`website_public` 允许内容进入 public 网站构建；译文可以生成网页全文，生成的 articles 仍不提交到
本仓库。`group_study` 是未来的受限研读渠道，不属于 public 网站构建；受限正文不得先进入公共
`dist/` 再依靠界面隐藏，而应部署到独立的受保护环境，在访问静态资源前进行身份验证。

全文公开译文中的配图同样受发布清单控制：只有 `website_public` 正文以 Markdown 明确引用、且与
正文同目录的图片才会进入构建。同步器不会扫描或整目录复制附件；图片的公开授权由 private 仓库
在把对应译文列为 `website_public` 前确认。

## 受控输出

生平、服役、黑格尔大会、作品目录、伊里因科夫讨论会、IFI 网络、IFI 研讨会、研究者、外部资料
站点的结构化记录由 research 同步通道生成，统一遵守以下规则。这里的字段限制约束同步生成的研究
记录；通过 `editorial_path` 选定的成稿及 public 维护的其他导引文字见[公开编辑文字](#公开编辑文字)，
仍受来源与公开范围约束。

- 每一条都由 private 的 `web/publication.json` 中 `records` **逐项**标记选择。未被选中的条目，不因文件
  存在而视为可以公开，也不建立占位数据。
- 生平、服役、黑格尔大会、作品目录、伊里因科夫讨论会、IFI 网络、IFI 研讨会与研究者集合均须
  有获准条目，任一为空使同步失败。`researchSites` 字段必须存在，但允许没有获准资料站，输出
  空数组；非空时每条资料站仍须通过完整校验，且 `sections` 至少包含一项。
  Readings series 是另行选择的可选类型，不因 private 存在 series record 就自动输出，也不属于必备集合。
- 同步器只输出该条目获准的最小公开字段：稳定 ID、中文与原文题名、摘要或简短定位、历史日期或
  日期范围、地点或状态、明确选定的外部来源链接，以及类型契约允许的选定成稿。每项事实都必须由所选来源支持。
- 以下一律不经研究同步通道进入生成输入与 `dist/`：原始正文、自传原文、扫描件、附件、照片（研究者与人物总页
  以 `portrait_path` 明选的照片除外，见[研究者照片契约](#研究者身份与公开字段)与[人物总页契约](#ilyenkov-总页发布)）、视频、
  统计、成员名单与联系方式、机构与履历、内部置信度、冲突分析、研究备注、来源 ID、日志、问题记录、本地路径。
- 来源之间存在冲突时，公开数据只保留能够共同支持的最小事实，不在网站上代替研究系统作出裁决。
- 研究记录中的日期是历史事实，不是网站的发布或更新时间。
- 外部链接只用于资料定位，不表示本站拥有转载或下载授权。

选中的 canonical 记录身份、作品身份及来源身份须恰好匹配一项；缺失或重复匹配使同步失败。
source ID、选中的来源 URL、站点页面 URL 与文件路径作为引用键时均须唯一解析；唯一性要求限于选中的引用目标；歧义匹配使同步失败。

公开输出的字段、结构及跨记录引用契约统一定义在 `src/lib/research-record.mjs`。
研究规划器在完整规划结束、任何生成输入写入之前校验公开记录；网站读取端在读取
`research-records.json` 时再次使用同一 Schema。私有输入、发布选择、来源支持能力及身份映射
仍由同步器单独校验，共享输出 Schema 不授予发布权限。

`researchSites` 允许为空只调整发布数据包的集合数量规则，不新增资料站公开页面，
也不允许省略其他研究记录所需的来源。

### 年表与作品目录

publication 根对象 `timeline` 必须且只含 `record_kinds` 与 `editorial_path`。`record_kinds` 只允许
`biography_event`、`military_service`、`hegel_congress`，可选任意子集或空数组，未知或重复类型均
拒绝。它从 `records` 已选择的 `website_public` 条目中确定年表范围，不读取或公开其他 canonical
记录；空选择只生成空年表，不改变其他页面的记录集合。生成 `timeline.recordIds` 必须唯一解析
到已生成的生平、服役或大会记录；只引用公开 ID，不复制记录事实。排序与日期、来源格式见[内容管线](CONTENT_PIPELINE.md#年表与作品目录)和[架构](ARCHITECTURE.md#内容组织)。

publication 根对象 `works_catalog` 必须且只含 `editorial_path`，不另选或复制作品。生成的
`works` 集合仍来自获准 `works_catalog` 记录条目；各作品类型归属来自 publication 的 `work_type_zh`；分组与排序见[内容管线](CONTENT_PIPELINE.md#年表与作品目录)。

| 生成字段 | 所选成稿字段 |
| --- | --- |
| `timeline.editorial.description` | 年表的非空单行 `description` |
| `worksCatalog.editorial.description` | 作品目录的非空单行 `description` |
| `worksCatalog.editorial.lead`、`worksCatalog.editorial.note` | 作品目录的非空单行导语与范围说明 |
| `worksCatalog.editorial.typeNotes` | 以已公开作品的中文 `type` 为键、非空单行说明为值的对象 |

年表成稿只接受 `description`；作品目录成稿只接受 `description`、`lead`、`note`、`typeNotes`。
`typeNotes` 必须存在，可以为空对象；键必须匹配已公开作品的中文 `type`。撤下某类型的全部作品
时须同时撤下该类型说明。类型注记只承载内容说明，不承载布局、分组或排序配置，不新增类型身份。
两项根选择和成稿均必需；缺失、文件不存在、额外字段或无效字段使同步或 schema 校验失败，
不提供 public 默认文字或兼容路径。成稿路径遵守[公开编辑文字](#公开编辑文字)的限制。

### 生平与交往

publication 根对象 `life`、`circle` 必须且只含 `editorial_path`。生平成稿只接受非空单行
`description`、`lead`、`note` 与 `stages` 数组；交往成稿只接受非空单行 `description` 与
`sections` 数组。数组可以为空；根选择和成稿必需，缺失、额外字段或无效字段使同步或 schema
校验失败，不提供 public 默认内容或兼容路径。

生平每个 stage 接受 `title`、`links`，以及恰好一个 `record_ids` 或 `record_kind`，可选
`summary`。题名、链接标签与明确填写的摘要均为非空单行文字；`links` 可以为空，`target` 只允许
`timeline`、`circle`、`works`，实际路由由 public 映射。`record_kind` 只允许 `biography_event`、
`military_service`、`hegel_congress`、`works_catalog`，表示引用该类型已获准的记录。

`record_ids` 使用已有 publication 的 `public_id`，不得按 private 原始记录 ID 查找。引用数组
可以为空，重复、未知、未公开或缺失引用均失败；活动与作品不得混合在同一 stage。活动阶段未写
`summary` 时，getter 按引用顺序连接共享活动摘要；作品阶段必须明确填写摘要，不从作品事实补造
叙述。成稿不另存日期、地点、作品年份、题名、来源等事实副本。

交往每个 section 必须含 `title`、`lead`、`record_kind`，可选 `record_ids`。题名与导语均为非空
单行文字；类型只允许 `biography_event`、`military_service` 或 `hegel_congress`，分区题名不得重复。
同一类型可分为多个主题区，该类型的每个分区必须显式提供 `record_ids`。没有
`record_ids` 时采用该类型全部获准记录；存在时只引用其中明确选择的子集，空数组合法。
未知、重复、未公开、缺失或不属于指定类型的引用均失败；同一公开记录不得跨分区重复。
分区引用不自动扩大 publication 范围。

生成 `life.stages` 只包含题名、公开引用 `recordIds`、明确填写的摘要、链接及从引用派生的
`period` 或 `years`；空引用不生成期间或年份。生成 `circle.sections` 只包含类型、题名、导语与
`recordIds`。共享活动与作品事实仍只在已有集合中维护。读取时的摘要与记录解析见[生平与交往](CONTENT_PIPELINE.md#生平与交往)，
展示职责见[架构](ARCHITECTURE.md#内容组织)。

### 研究者身份与公开字段

人物事实的 canonical identity 由 private `people/persons.json` 维护。`researcher_profile`
publication 只选择哪个 person 成为公开研究者，并提供中文姓名、短摘要、资源选择及可选的成稿路径；不维护作品列表。
条目必须以 `record_path: people/persons.json`、`record_id = person_id` 唯一定位人物，要求非空
`name_original`、`title_zh` 和 `summary_zh`。

publication 严格只接受 `public_id`、`publication_scope`、`kind`、`record_path`、`record_id`、
`title_zh`、`summary_zh`、`resource_kinds` 与可选 `editorial_path`、`portrait_path`。

| 公开字段 | 来源与范围 |
| --- | --- |
| `id`、`name`、`summary` | publication 的 `public_id`、`title_zh`、`summary_zh` |
| `personId` | 唯一解析的 canonical `person_id`，与 publication 的 `record_id` 相等 |
| `originalName` | person 的非空 `name_original` |
| 可选 `editorial.introduction`、`editorial.workDescription` | `editorial_path` 选定的 Markdown 段落数组与非空单行研究工作说明 |
| 可选 `latinName` | person 的 `name_latin` |
| 可选 `roles`、`researchFields` | person 的 `roles`、`research_fields`；作为固定允许字段输出 |
| `resources[].kind`、`resources[].url` | publication 的 `resource_kinds` 明选，URL 只来自 person 的对应资源 |
| 可选 `portrait` | `portrait_path` 选定的照片，生成文件名为 `<public_id>.<jpg\|png\|webp>` |

`portrait_path` 相对 private 根目录，只能选择 `people/` 下的单个 `jpg`、`jpeg`、`png` 或 `webp`
文件，不扫描目录，不读取其他照片。选择即公开决定：private 须在写入该字段前确认照片的公开授权，
权利证据留在 private。同步器把照片复制到 `.website-input/portraits/`（伊里因科夫总页照片共用该目录），撤回选择时一并删除；
源路径不输出。构建时照片小于 560×747 即失败。照片布局见[架构](ARCHITECTURE.md#内容组织)。

资源种类只允许 `personal`、`orcid`、`institution`，选择不得重复；未知种类、所选资源缺失或无效
`http(s)` URL 均使同步失败。未选择的资源不输出，中文显示标签仅由页面层提供，不把资源统一称为官网。

`personId` 是允许公开的规范人物身份引用。研究者记录按上述字段生成，人物的其余字段适用通用发布边界。

`personId` 与公开文章的 `authorIds` 用于关联本站译文，处理过程见
[研究者同步与本站译文](CONTENT_PIPELINE.md#研究者同步与本站译文)。人物、译文与研究者的发布选择
相互独立：新增或删除研究者不改变文章公开范围，没有本站译文的研究者仍是有效记录，schema 不要求作品存在。

### Readings 活动定位

`ilyenkov_readings` publication 必须通过非空 `record_directory` 定位 private event，并唯一匹配
其 `local_directory`。目标必须是正式 Readings edition，所选来源文件须属于同一活动目录；
该类型以 `record_directory` 为唯一活动定位字段，拒绝额外的 `record_id`。
公开题名直接读取 canonical event 的非空 `title_zh`；发布条目只选择活动，不另存题名。

日期按 canonical 记录的精度输出。起止日期均明确为 `null` 且 `year` 为有效四位整数时，
只输出年份期间，并要求所选来源支持 `conference_year`；具体日期要求来源支持 `conference_dates`。
单边缺失、无效日期或缺少年份证据须失败，不推定月日。

directory 只在同步阶段用于定位，不进入生成数据；活动的公开身份始终来自 `public_id`。
定位与来源校验见[Readings 活动定位与系列同步](CONTENT_PIPELINE.md#readings-活动定位与系列同步)。

### Readings series 的公开字段

`ilyenkov_readings_series` 使用 research publication 通道，采用显式允许契约。条目以
`record_path: research/readings/series.json` 和 `record_id = series_id` 选择唯一 series record。
publication 只允许 `public_id`、`publication_scope`、`kind`、`record_path`、`record_id`、`title_zh`、
`summary_zh`、`resource_kinds` 与可选的 `editorial_path`。

| 公开字段 | 来源与范围 |
| --- | --- |
| `id`、`title`、`summary` | publication 的 `public_id`、`title_zh`、`summary_zh`；正式中文显示名为“伊里因科夫学术报告会” |
| `name`、`type` | series 的非空 `name_ru`，以及固定类型 `academic_conference_series` |
| `history.earliestArchivedEventId` | 将 `earliest_archived_event_directory` 解析为唯一正式 Readings edition，再映射为该活动唯一获准条目的 `public_id` |
| `history.firstInternationalEventId` | 将 `first_international_event_directory` 解析为 `edition_roman === "I"` 的 Readings，再映射为该活动唯一获准条目的 `public_id` |
| `resources[].kind`、`resources[].url` | publication 的 `resource_kinds` 选择种类；URL 只来自 series 的对应资源 |
| 可选 `editorial.introduction` | `editorial_path` 选定成稿的非空 Markdown 段落数组 |

资源种类只允许 `archive`、`society`、`historical_archive`，选择不得重复；所选资源必须存在并提供
合法非空 `http(s)` URL。资源对象结构为 `{ kind, url }`；
未选择的资源不输出。中文题名与摘要来自 publication，完整介绍来自选定成稿，不自动翻译或透传俄文事实摘要。

历史关系必须经过“private directory → 唯一 Readings edition → 唯一 `website_public`
`ilyenkov_readings` publication → public ID”。缺失、错误活动类型、未公开或重复发布匹配都使同步失败；
共享输出 Schema 还要求两条关系各自在 `readings` 中恰好解析到一条记录。series 不嵌入活动列表或复制
活动日期、题名与地点；directory 只用于 private publication 定位，不是公开身份。

未启用 series publication 时，生成输入不包含 `readingsSeries`，getter 返回空数组；启用时该数组必须
非空。集合规模由 publication 选择决定，不是固定 schema 要求。当前网站栏目的目标身份及
缺失行为见[Readings 页面依赖](CONTENT_PIPELINE.md#readings-页面依赖)。

### IFI 网络的公开字段

IFI 网络按下列契约生成到 `.website-input/research-records.json`。

IFI network publication 只接受 `public_id`、`publication_scope`、`kind`、`record_path`、`record_id`、
`title_zh`、`summary_zh`、`resource_kinds` 与可选的 `editorial_path`。

公开字段：

| 公开字段 | 来源与范围 |
| --- | --- |
| `id`、`title`、`summary` | publication 的 `public_id`、`title_zh`、`summary_zh`；中文介绍不从 `positioning_en` 翻译或透传 |
| `name`、`abbreviation` | organization 的 `name_en`、`abbr` |
| `url` | 只读取 organization 的非空合法 `http(s)` 官网 URL；publication 不另提供 URL，不设回退内容 |
| `formation.symposiumId` | 将 organization 的 `formation_event_id` 解析并映射为获准公开的 symposium ID；不输出 private event ID |
| `activityModes` | 严格枚举 `symposium`、`webinar`、`collective_reading`、`discussion`，保持 private 顺序 |
| `resources[].kind`、`resources[].url` | publication 的 `resource_kinds` 选择资源种类，URL 只来自 organization 的对应资源 |
| 可选 `editorial.introduction`、`editorial.symposiumsLead` | `editorial_path` 选定成稿的 Markdown 段落数组与历史列表导语 |

资源种类只允许 `about`、`history`、`texts`、`symposiums`、`youtube`、`facebook`。选择列表不得重复，
所选资源必须存在且提供合法非空 `http(s)` URL；未知活动方式、未知资源种类、缺失资源或无效 URL 都
使同步或 schema 校验失败。资源对象结构为 `{ kind, url }`，仅输出选定项。

形成关系引用独立的公开 symposium；活动事实保存在该记录中，形成年份取其 `period.start`。
映射与引用校验见[IFI 网络同步](CONTENT_PIPELINE.md#ifi-网络同步)。资源链接的转载权限适用通用发布边界。
Webinar series 的 `official_page` 属于其独立 private 记录，本契约不建立 webinar public 类型。

### IFI 专题研讨会的公开状态

专题研讨会只接受 canonical `event_status` 为 `confirmed` 或 `planned` 的记录；
公开 `status` 保留该枚举，`format` 只接受 `in_person`、`online`、`hybrid`。
计划活动的日期表示公告会期，页面须明确标记计划状态；
组织形成关系仍只引用 `confirmed` 活动，不以日期经过自动改变活动状态。

### Ilyenkov 总页发布

`records` 中的 `ilyenkov_profile` 只接受 `public_id`、`publication_scope`、`kind`、
`record_path`、`record_id`、`title_zh`、`birth_record_id`、`editorial_path` 与可选 `resource_kinds`、
`portrait_path`、`portrait_credit_zh`。
`record_path` 必须为 `people/persons.json`；`record_id` 必须唯一解析为 person_id。
`birth_record_id` 必须唯一解析为已获准生成的 biography 记录，不能指向其他类型或未公开记录。
人物原名取 canonical `name_original`；生年取所选出生记录日期，死亡年份取 canonical `death_year`。
只允许一个获准的总页 profile。成稿路径沿用 `web/editorial/<slug>.json` 及实际文件边界。
`resource_kinds` 明选外部资料入口，目前只允许 `wikipedia_zh`；URL 只取 canonical person 的
`resources` 中对应项，必须为 `https`。未知、重复或缺失的资源使同步失败；未选择时不输出 `resources`，
页面也不显示入口。外部链接只用于资料定位，网站不摘录维基百科文字。
`portrait_path` 与 `portrait_credit_zh` 必须同时出现：照片沿用研究者照片的选择规则、`portraits/` 生成目录与
560×747 最小尺寸，生成文件名为 `<public_id>.<ext>`；署名必须为单行文字。授权证据
（例如家属授权）留在 private，署名只说明公开时须注明的来源。
照片与署名的呈现见[架构](ARCHITECTURE.md#内容组织)。

成稿只接受非空短摘要 `summary`、非空单行 `description`、非空段落数组 `introduction` 与
有序 `entrances` 数组。入口只接受 `target`、`label`、`summary`；target 为 life、timeline、
works、circle，不得重复。入口数组可以为空，不保存路由、事件或作品清单。
介绍中的 `{{identity}}`、`{{originalName}}`、`{{lifespan}}` 只引用当前获准身份投影；未知引用失败。
第一段必须以 `{{identity}}（{{originalName}}，{{lifespan}}）` 起首；起首不符时构建失败。
段首布局见[架构](ARCHITECTURE.md#内容组织)。
成稿不另存姓名、生卒年或 canonical 记录副本，不扩大发布范围。
未选择或非 website_public 条目不读取成稿；撤回后清除生成 profile，不保留回退内容。

## 公开编辑文字

可选成稿的字段如下；所列字段均须存在，额外字段使同步失败。

| 类型 | 成稿字段 |
| --- | --- |
| 研究者 | 非空 Markdown 段落数组 `introduction`；非空单行 `workDescription` |
| IFI（`web/editorial/ifi.json`） | 非空 Markdown 段落数组 `introduction`；非空历史列表导语 `symposiumsLead` |
| Readings（`web/editorial/readings.json`） | 非空 Markdown 段落数组 `introduction` |

研究者基本摘要 `summary` 来自 publication 的 `summary_zh`；正式工作说明 `editorial.workDescription`
和正式简介 `editorial.introduction` 仅来自选定成稿，成稿不保存人物事实、文章清单或布局字段。
目录介绍优先使用 `editorial.workDescription`，未选择成稿时使用基本 `summary`；此回退只决定目录
介绍的展示，不产生正式工作说明，也不改变 `editorial` 的生成条件。详情页正式简介只使用
`editorial.introduction`，缺省时不渲染该节。

`ifi_network`、`ilyenkov_readings_series` 与 `researcher_profile` 条目可用 `editorial_path` 明确选择成稿文件，路径相对
private 仓库根目录解析。路径必须为 `web/editorial/<slug>.json`，slug 使用小写字母、数字与连字符；
绝对路径、目录穿越、其他目录以及实际解析后离开 `web/editorial/` 的符号链接均拒绝。
只有获准条目选择的成稿才进入生成 network、series 或 researcher 的可选 `editorial`；路径本身不输出。没有
选择时，即使成稿文件存在也不输出，正式简介、IFI 导语及研究者正式工作说明均缺省；不使用本地
文字副本、默认文字或自动发现的成稿补齐这些字段。研究者目录可按上述规则展示基本摘要。
选定文件缺失或字段无效时同步失败。

年表与作品目录文字分别维护在 private `web/editorial/timeline.json` 与 `web/editorial/works.json`，
由 publication 根对象 `timeline`、`works_catalog` 的 `editorial_path` 选择，并适用同样的路径限制。
它们是必选输入，字段与引用契约见[年表与作品目录](#年表与作品目录)。

生平与交往成稿分别维护在 private `web/editorial/life.json` 与 `web/editorial/circle.json`，由
publication 根对象 `life`、`circle` 选择，并适用同样的路径限制；字段与引用契约见
[生平与交往](#生平与交往)。

其他 public 编辑文字仍在 public `editorial/` 或对应页面中
维护。这些文字依据来源组织和解释已获准公开的内容；canonical 研究事实、来源证据与发布决定仍由
private 维护，不由公开编辑文字替代。

公开编辑文字只使用已经公开或已明确选择公开的内容，不读取未公开的 private 数据，也不通过改写、
摘述或嵌入把受限正文、原始材料、内部备注与未获准来源送入公共构建。编辑叙述不扩大授权范围，
也不替代具体版本和渠道的发布决定。

## 小组联系信息

正式小组邮箱由 public 仓库的 `editorial/site.json` 中 `contact.email` 唯一维护；联系页从同一配置
生成可点击的邮箱和 `mailto:` 链接，不在页面或文档中另写一份。它是小组公开联系方式，不读取或替代
private 中的个人联系方式，也不改变研究资料的公开字段边界。

## 论坛与文章讨论关联

中文伊里因科夫论坛是站外讨论入口。论坛基址由 `editorial/site.json` 的 `forumUrl` 唯一维护（`https`，
以 `/` 结尾）；主导航末尾的“讨论”、首页小组区域与小组页“关于小组”中的“讨论社区”、联系页的论坛链接
及文章话题地址都由它派生，论坛迁移域名而话题编号不变时只改这一处。主导航的站内栏目仍只来自
`navigation` 并受站内路径校验，“讨论”不参与当前栏目标记。网站不调用论坛 API、不嵌入评论、不做
跨站登录，论坛只在读者点击后访问。

文章与话题的关联由 public 的 `editorial/discussions.json` 人工维护，属于网站编辑标注，不经过 private
发布选择或译文同步，不授权新正文，也不复制论坛内容：

```json
{
  "<文章公开 ID>": { "topicId": 123, "relation": "article" }
}
```

- 键是文章已有的公开 ID（`/archive/<id>/` 的 `<id>`），不使用页面路径；对象结构决定每篇至多一个话题；
- `topicId` 为正整数，话题地址统一为 `<forumUrl>t/<topicId>`，不保存标题 slug、帖子或回复数；
- `relation` 只取 `article`（显示“讨论本文”，话题专门讨论本文）或 `related`（显示“相关讨论”）；
- 未列出的文章不输出任何讨论区域。入口位于全文与原文信息之后、篇末导航之前，不进入搜索正文、
  页内目录或 RSS；
- 关联到未发布文章的 ID 使构建失败。private 撤回已关联的文章后，须同步删除本文件中的对应标注再构建。

JSON 对象中重复的键会被后一项静默覆盖，编辑时注意一篇只写一项。2026-10-24 核实论坛可匿名阅读：
话题列表与 `/t/<编号>` 无需登录即可打开，各分类均未设访问限制；论坛权限变更后应重新确认。

联系页职责与静态呈现见[架构](ARCHITECTURE.md#内容组织)。

## 译文的公开字段

译文由 `scripts/sync-translations.mjs` 生成，经 `src/lib/site-data.ts` 的
`GeneratedArticleSchema` 校验，适用通用发布边界。

| 类别 | 字段 | 说明 |
| --- | --- | --- |
| 允许公开的来源字段 | `title` `title_zh` `year` `source_edition` `source_url` `doi`；`authors[].person_id`、`authors[].name_zh` | 从 private `work.json` 读取；作者对象经身份校验后只生成下面两项数组，`source_url`、`doi` 缺省时不写 |
| public 生成字段 | `author` `author_ids` `title_notes` `type` `generated_from` `generated_rev` | `author`、`author_ids` 从同一 `authors[]` 按输入顺序生成；`title_notes` 从正文开头一级标题的脚注引用生成，`generated_from`、`generated_rev` 是构建溯源，`type` 是固定字面量 |
| private-only 字段 | `work_id` `source_path` `rights_status` `source_text_status` `orcid` `udc` `copyright` `translator` | 一律不进 public 与 `dist/`：内部标识与路径、权利证据、校勘与置信状态、学术表单信息、英译者 |

`rights_status`、`source_text_status`、`source_path` 等必须在**同步阶段**就被挡住，不允许先进
生成文件再靠页面隐藏。

### `year` 与作者的语义

- **`year`**：原文文献的发表年份，或所在出版物的年份；复杂出版经历由 private 元数据明确口径。
  本站公开日期另行维护，见[RSS 的公开边界](#rss-的公开边界)。
- **`author`**：原文作者的中文显示姓名数组，至少一项且不重复；按 `work.json` 的 `authors[]` 生成。
  中文译者属于站点层面事实，英译者字段属于 private-only。
- **`author_ids`**：与 `author` 等长、逐项对应的规范人物身份引用，身份不得重复。
  文章涉及的人物分类与研究者发布选择独立维护。

### 译文作者输入与身份边界

被 `website_public` 选择的 work 必须提供非空 `authors[]`。每项严格只有两个非空字符串字段：
`person_id` 与 `name_zh`；同一作品的 `person_id` 不得重复。

canonical identity 来自 private `people/persons.json`。同步器校验 registry 的 `records` 结构与
`person_id` 唯一性，并要求每个公开 work 的作者 ID 在其中唯一解析；未知 ID 使同步失败。
中文显示名仍来自该 work 的 `name_zh`，不从人物别名、目录名或 Archive taxonomy 推断。

两数组从同一 `authors[]` 按原顺序生成；`GeneratedArticleSchema` 校验非空数组、非空字符串、
身份唯一与长度一致。读取端的 `ReadableDocument.authorIds` 用于身份引用，`author` 与
`authorLabel` 用于显示署名。身份引用本身不生成作者链接或人物页面。

人物表仅验证作者身份；作者显示名仍取自作品。人物与译文各自独立选择发布，作者无需已有
研究者发布条目。未公开作品缺少 `authors[]` 不阻塞同步，被选择公开时须满足本节契约。

### Archive 分类

`topics` 与 `persons` 是 private 的 Archive 编辑分类，不写进 translation `work.json`。
`persons` 表示文章研究或涉及的人物，不能派生作者，也不接收 `author_ids`。
`web/publication.json` 的可选 `archive_taxonomy` 只接受 `publication_scope` 与 `editorial_path`；
website_public 选择只允许 `web/editorial/archive-taxonomy.json`，实际文件不得越出 editorial 目录。
成稿只接受 topics、persons 词表（公开 label）及以 work_id 为键的 articles 指派（词条 ID 数组）。
不复制文章事实，不读取其他分类文件，不自动发布引用的文章。
指派须与已获准的生成文章完全一致；缺失、悬空引用、非 website_public、重复发布身份、
未定义词条或重复指派均失败。未选择 taxonomy 时不读取文件且撤回生成输入。
正常同步遇到错误会移除旧 taxonomy 并失败；--check 只报告不改写。
Archive 构建必须有有效的生成 taxonomy，不保留 public 成稿或回退内容。

## 术语库的公开字段

`glossary` 是可选根对象，只接受 `publication_scope` 与 `source_paths`；只有
`publication_scope = website_public` 时读取所选术语表。`source_paths` 为不重复的路径数组，可以为空。
路径相对 private 根目录，必须为 `glossary/<slug>.json`；`slug` 使用小写字母、数字和连字符，
不得有首尾或连续连字符。实际文件必须在 private 的 `glossary/` 内，不得通过符号链接越出该目录。

private 术语表是词条内容的唯一手工维护来源。表须为词条数组，同表 `id` 不得重复；
只输出 `status = approved` 的条目。跨表同名或同 ID 的词条分别保留，以 `(collection, id)`
共同确定公开身份，不在原表另加网站身份、类别或作者字段。

生成的 `.website-input/glossary.json` 为词条数组，每条只接受以下字段：

| 字段 | 契约 |
| --- | --- |
| `collection` | 从所选文件名去除 `.json` 派生的表标识 |
| `id` | 原有词条 ID；沿用表标识的 slug 格式 |
| `canonical` | 非空外文原词或名称 |
| `forms` | 外文词形与固定形式的字符串数组，可以为空，成员不得为空 |
| `zh_preferred` | 非空中文主译 |
| `zh_alternatives` | 其他中文形式的字符串数组，可以为空，成员不得为空 |
| `notes` | 保留原文的用法与译名说明，可以为空字符串 |
| `type` | 只在 `collection = glossary` 时输出且必需；允许 `person`、`organization`、`institution`、`work`、`journal` |

不输出 `status`、private 路径、发布选择字段或原表的其他字段。所选 `approved` 条目的公开字段
缺失或无效时同步失败。`notes` 作为普通文字展示，其中的参见不自动建立关系、读取文件或发布其他词条。
类别、作者显示标签与详情路由由 public 从 `collection` 和 `id` 派生，不作为手工内容维护。

未选择根对象、选择非 `website_public` 或路径数组为空时生成空数组。撤回表、删除词条或撤销
`approved` 后，同步移除对应生成条目。正常同步遇到无效输入时删除旧术语生成输入并失败；
`--check` 只报告，不改写。页面只读取生成输入，缺失或无效时失败，不提供 private 读取或旧内容回退。

## 书籍与正式成果

书籍记录必须有发布选择指定的稳定 book_id、非空书名与责任者、至少一条包含非空版本号和日期的版次记录，
以及非空内容简介。原文出处、文件校验值、公开与下载的权利说明、勘误和修订说明是可选字段，
应在材料已经确认且可公开时补充。字段可选不免除具体版本和渠道的权利判断。

private 中存在 LaTeX 或 PDF 不构成发行。正式记录只在对应版本获准后建立；大文件可以作为项目
Release 或外部对象存储中的版本化附件，但其公开选择和维护记录由 private 网站接口承载。

### 记录位置与格式

每本书的成稿在 private `web/editorial/books/<book_id>.md`，由 `web/publication.json` 的 `books`
显式选择。条目只接受 `book_id`、`publication_scope`、`editorial_path`；只读取 website_public，
获准 ID 不得重复，路径须对应上述文件名且实际文件不得越出成稿目录。books 数组可以为空。
同步器校验所选 front matter 和非空介绍，输出 `.website-input/books.json`；public 的
`src/lib/books.ts` 只消费生成输入，生成
`/books/<book_id>` 页面。front matter 保存出版元数据，正文是**内容简介**——由小组撰写、用于介绍这本
书的文字，不是书籍正文。

```yaml
title: 中文书名
original_title: 原文书名          # 可选
author: 责任者
current_form: 排版校样            # 可选；页面显示的当前译本形态
translation_note: 译本说明        # 可选；底本与校阅情况
cover: /covers/<book_id>.png      # 可选；jpg / png / webp，放在 public/covers/
original_source: 原文出处          # 可选；缺省则页面不显示这一行
original_year: '1997'             # 可选，四位年份字符串；原著年份
work_type: 专著                    # 可选，自由格式；缺省时列表页退回 category 的标签
category: translation             # 可选，缺省是 translation；另一个值是 digitization
collection: 文集或丛书名           # 可选；写同一个名字的书在列表页聚成一组
volume_label: 第一卷              # 可选，只在写了 collection 时才显示，自由格式
rights: 公开、下载与印刷的权利依据 # 可选；未写则不显示权利说明
download:                         # 可选；缺省即页面声明不提供下载
  label: 链接文字
  href: 链接地址
editions:
  - version: v1.0                 # 可以是版本号，也可以是内部修订标识（如 private 仓库的短哈希）
    date: 2026-01-01
    checksum: 文件校验值          # 可选
    note: 版次说明                # 可选
errata: [勘误条目]                # 可选
```

没有 `translators` 字段：本站的书统一由中文伊里因科夫小组制作，这是站点层面的事实。

`category`、`collection` 的展示见[架构](ARCHITECTURE.md#内容组织)，组内排序见
[网站书籍成稿](CONTENT_PIPELINE.md#网站书籍成稿)。

版次记录保留同一网站书籍 ID 下的内部版本、日期与修订说明；页面不展示其版本标识与日期。

书籍以书目记录与封面图的形式公开；成书文件与未获许可的正文不进入 `public/`，也不进入 `dist/`。

网站书籍选择与 `works` 的正文公开选择相互独立：选择书籍成稿不将 internal_public 正文提升为
website_public，不读取作品正文、PDF、EPUB 或扫描件，也不推导下载许可。封面以 public 路径随记录输出。
同步只读取选定成稿，输出书籍公开字段；撤回时清理对应记录，全部撤回时生成空数组。
页面只读取 `.website-input/books.json`，输入缺失时失败；私有定位字段与 `publication_scope` 不输出。

## 小组通讯

只归档中文伊里因科夫小组以自身名义公开的研究、活动和阶段性成果，按**期**记录，每期一个文件：
`editorial/group/<issue>.md`，由 `src/lib/group.ts` 读取并校验，生成 `/group` 列表与 `/group/<issue>`
详情页。期号就是这一期的稳定公共身份，不把标题放进 URL。这是经过编辑选择的长期公共记录，不是 changelog。

小组通讯由 public 直接维护和读取，每期正文只保存在对应 Markdown 文件中。
`.website-input/` 为同步器专用生成目录，小组通讯不写入其中。

```yaml
issue: 0                    # 必填；非负整数，且必须与文件名一致
title: 本期标题              # 必填
kind: 小组说明               # 必填；简短类型标签，如“研究”“讨论记录”“资料整理”
published: 2026-10-01       # 必填；ISO 日期
summary: 列表页用的简短摘要    # 必填
```

`published` **表示这一期在网站公开的日期**，不是文本所记历史事件的发生日期。历史日期属于研究记录，
见 `src/lib/research-records.ts` 的 `period`；两类日期不得混用，也不要拿本期日期顶替史料年份。

字段级的准确定义以 `src/lib/group.ts` 的 schema 为准；schema 与本文不一致时以 schema 为准，并修正
本文。

## 近期动态

整个网站、翻译、资料整理、研究与小组通讯中值得公开说明的近期变化记录在 `editorial/updates.json`，由 public 仓库
自行维护。它是首页、`/updates/` 与 RSS 的单一事实源，其他消费者也应复用。
它承担高频、简短、按时间顺序的变化记录，不记录普通重构、CSS 调整、测试、部署或元数据维护等
开发日志。动态不是文章，没有正文页面，也不复制既有内容的正文或元数据。

收录判据：增加信息、内容或能力的记；不增加信息的呈现变化不记。

- 记：新公开的页面、栏目、文本与书目记录；内容层面的编辑成果（新增译介、校订术语、补齐来源、清理正文）；新增的读者能力或入口（检索、筛选、浏览入口）；小组自身的公开记录。
- 不记：实现细节（构建、部署、地址规范化、缓存与性能、字段与同步器实现）；项目文档与规范；净零变化；不增加信息的呈现变化（字号、间距、版面重排、导航简化、面包屑）；内部重构；数据修正（除非影响版本或来源信息的准确性）；政策与规范类公开声明；撤回与删除。

粒度：同一天同一主题合并为一条，不同主题分条；单日不超过 2–3 条。单篇译文上线不记，批量上线或出现新作者、新主题时记一条。

写作口径：面向读者，不写开发口吻；一句话，不写沿革、不带因果解释；只说明变化，事实留在目标页面；能指向具体页面时写 `link` 与 `link_label`。

文件为严格 JSON 数组，每项只接受以下字段：

| 字段 | 必填 | 约定 |
| --- | --- | --- |
| `date` | 是 | 真实有效的 ISO `YYYY-MM-DD` 日期字符串，表示公开工作变化的发生日期 |
| `summary` | 是 | 简短的纯文本说明，不使用 Markdown 或 HTML |
| `link` | 否 | 对应内容的站内绝对路径（以单个 `/` 开始）或 `http(s)` 地址 |
| `link_label` | 否 | 链接文字；仅在存在 `link` 时可填写，缺省为“查看相关内容” |

结构示例（实际维护时应填写已确认的公开变化）：

```json
[
  {
    "date": "2026-10-05",
    "summary": "公开一组研究会议资料，便于查阅相关讨论。",
    "link": "/research/",
    "link_label": "查看研究资料"
  }
]
```

只记录已经确认且可公开的变化，不把计划、待确认的研究结论或内部协作状态写成公开成果。不能自动从
Git 提交日期、构建日期或内部修订日期推断公开日期；记录工作完成也不表示已经生产部署。动态记录本身
不代替 private 的发布决定。受限正文、内部备注
与未获准公开的资料仍不得进入此文件或公共构建。

列表按日期倒序展示，同一天保留数组中的编辑顺序。不另设类型、ID、月份分组或重复的首页数据；需要
更丰富的工作记录时，链接已有的小组按期内容或其他公开页面。

## RSS 的公开边界

RSS 只复用已有小组公开记录与动态的日期、摘要和链接，不输出正文，也不扩展公开授权。未记录本站首次
公开日期的译文不作为内容条目纳入；原文年份、研究历史日期和内部版次日期不能代替 `pubDate`。将来接入
译文须由 private 发布清单明确记录 `website_published`，并显式更新公开字段契约、同步器与 schema，
不得在 public 侧补造日期。排序、重复处理与动态身份规则见[RSS 订阅](CONTENT_PIPELINE.md#rss-订阅)。
