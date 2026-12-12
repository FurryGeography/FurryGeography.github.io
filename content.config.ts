import { defineCollection, defineContentConfig, z } from '@nuxt/content'

/**
 * 多语言文本字段（单文件多语言）：
 * - 直接写字符串：所有语言共用，例如 `venue: Sustainable Cities and Society`
 * - 写成对象：按当前语言取值，缺少的语言回退到英文，例如 `title: { en: ..., zh: ... }`
 *   键就是 nuxt.config.ts 里 locales 的 code，新增语言后直接加 `ja: ...` 即可
 * - 某个语言写空字符串 `''`：在该语言下隐藏这个字段
 */
const localizedText = () => z.union([
  z.string(),
  z.record(z.string(), z.string())
])

/** 日期写成 `2026`、`2026-08` 或 `2026-08-15` 都可以 */
const periodSchema = () => z.object({
  start: z.string(),
  end: z.string().optional()
})

const linkSchema = () => z.object({
  /**
   * 链接类型的键：显示名称在 i18n/locales/*.json 的 `links.<type>`，图标在 app.config.ts 的 `site.linkIcons`。
   * 新增类型时两处各加一行即可。
   */
  type: z.string(),
  /** 外部链接写完整 URL；站内页面写 `/toolkit/...`；public/ 下的文件写 `/papers/...pdf` */
  url: z.string()
})

/**
 * 标签：写 i18n/locales/*.json 里 `tags.<key>` 的键，按当前语言显示；
 * 找不到对应键时原样显示（适合只有一种语言的关键词）。
 */
const tagsSchema = () => z.array(z.string())

const publicationTypeSchema = () => z.enum(['journal', 'conference', 'preprint', 'patent', 'report', 'whitepaper', 'thesis', 'book', 'chapter'])
const publicationStatusSchema = () => z.enum(['under-review', 'accepted', 'in-press', 'working'])

const imageSchema = () => z.object({
  src: z.string(),
  alt: localizedText().optional(),
  caption: localizedText().optional()
})

/**
 * 首页"我的地理足迹"地图上的点：写在履历的教育、工作经历里，不写就不上地图。
 * 名称、学位/职位、起止时间直接取自这条经历。
 */
const mapPointSchema = () => z.object({
  /** [纬度, 经度] */
  coordinates: z.tuple([z.number(), z.number()]),
  /** 弹窗里显示的地点 */
  location: localizedText().optional(),
  /** 圆点颜色 */
  color: z.string().optional(),
  /** 常驻名称标签放在圆点的哪一侧，两个点离得近时错开，默认 top */
  label: z.enum(['top', 'bottom', 'left', 'right']).optional()
})

const awardSchema = () => z.object({
  title: localizedText(),
  /** 第二行：颁发方，或证书编号 */
  issuer: localizedText(),
  /** 第二行的链接，例如证书编号跳转到官方验证页面 */
  issuerUrl: z.string().optional(),
  date: z.string(),
  url: z.string().optional(),
  /** Markdown */
  summary: localizedText().optional()
})

export default defineContentConfig({
  collections: {
    /** 个人资料：content/profile.yml */
    profile: defineCollection({
      type: 'data',
      source: 'profile.yml',
      schema: z.object({
        name: localizedText(),
        pronouns: localizedText().optional(),
        role: localizedText(),
        avatar: z.string().optional(),
        affiliations: z.array(z.object({
          name: localizedText(),
          url: z.string().optional()
        })),
        cv: localizedText().optional(),
        social: z.array(z.object({
          label: z.string(),
          icon: z.string(),
          url: z.string()
        })),
        interests: z.array(localizedText()),
        /** Markdown */
        bio: localizedText(),
        /** Markdown */
        research: localizedText().optional(),
        /** 首页"我的研究"下方的研究方向卡片 */
        researchAreas: z.array(z.object({
          icon: z.string(),
          title: localizedText(),
          description: localizedText()
        })).optional()
      })
    }),

    /** 合作者名录：content/collaborators.yml，只有多语言姓名和可选链接 */
    collaborators: defineCollection({
      type: 'data',
      source: 'collaborators.yml',
      schema: z.object({
        people: z.record(z.string(), z.object({
          name: localizedText(),
          link: z.string().optional()
        }))
      })
    }),

    /** 友情链接：content/links.yml，显示在每页页脚 */
    friendLinks: defineCollection({
      type: 'data',
      source: 'links.yml',
      schema: z.object({
        links: z.array(z.object({
          name: localizedText(),
          url: z.string(),
          /** Iconify 图标名（i-...），或图片地址（https://... 或 /images/... 这类本站路径） */
          icon: z.string().optional(),
          description: localizedText().optional()
        })).default([])
      })
    }),

    /** 履历：content/experience.yml */
    experience: defineCollection({
      type: 'data',
      source: 'experience.yml',
      schema: z.object({
        education: z.array(z.object({
          degree: localizedText(),
          institution: localizedText(),
          url: z.string().optional(),
          logo: z.string().optional(),
          period: periodSchema(),
          /** Markdown */
          summary: localizedText().optional(),
          /** 首页地图上的点 */
          map: mapPointSchema().optional()
        })),
        work: z.array(z.object({
          position: localizedText(),
          organization: localizedText(),
          url: z.string().optional(),
          logo: z.string().optional(),
          period: periodSchema(),
          /** Markdown */
          summary: localizedText().optional(),
          /** 首页地图上的点 */
          map: mapPointSchema().optional()
        })),
        skills: z.array(z.object({
          group: localizedText(),
          items: z.array(localizedText())
        })),
        qualifications: z.array(awardSchema()),
        awards: z.array(awardSchema()),
        languages: z.array(z.object({
          name: localizedText(),
          percent: z.number()
        }))
      })
    }),

    /** 论文：content/publications/<slug>.md，正文用 ::lang{code="en"} 区分语言 */
    publications: defineCollection({
      type: 'page',
      source: 'publications/*/index.md',
      schema: z.object({
        title: localizedText(),
        /** 合作者 ID（见 collaborators.yml），本人写 `me`；不在名录里的直接写姓名 */
        authors: z.array(z.string()),
        date: z.date(),
        type: publicationTypeSchema(),
        status: publicationStatusSchema().optional(),
        venue: localizedText(),
        /** 卷期页码等，例如 `139, 107217` */
        details: z.string().optional(),
        doi: z.string().optional(),
        featured: z.boolean().optional(),
        summary: localizedText().optional(),
        abstract: localizedText().optional(),
        tags: tagsSchema().optional(),
        links: z.array(linkSchema()).optional(),
        image: imageSchema().optional()
      })
    }),

    /** 项目：content/projects/<slug>.md */
    projects: defineCollection({
      type: 'page',
      source: 'projects/*/index.md',
      schema: z.object({
        title: localizedText(),
        date: z.date(),
        period: periodSchema().optional(),
        organization: localizedText().optional(),
        topic: localizedText().optional(),
        summary: localizedText().optional(),
        tags: tagsSchema().optional(),
        links: z.array(linkSchema()).optional(),
        image: imageSchema().optional(),
        /**
         * 可选：写了这一项，项目就会同时出现在"主要成果"列表里（标题、链接取自项目本身，
         * 点击进入项目页）。不写则只在项目页出现。
         */
        publication: z.object({
          /** 同论文的 authors：合作者 ID、`me` 或直接写姓名 */
          authors: z.array(z.string()),
          type: publicationTypeSchema(),
          status: publicationStatusSchema().optional(),
          venue: localizedText(),
          details: z.string().optional(),
          doi: z.string().optional(),
          /** 不写则用项目的 date */
          date: z.string().optional(),
          featured: z.boolean().optional()
        }).optional()
      })
    }),

    /** 工具文档：content/toolkit/<tool>/...，每个工具一个目录，index.md 为概览 */
    toolkit: defineCollection({
      type: 'page',
      source: 'toolkit/**/*.md',
      schema: z.object({
        title: localizedText(),
        /** 侧边导航里显示的短标题，不写则用 title */
        navTitle: localizedText().optional(),
        summary: localizedText().optional(),
        tags: tagsSchema().optional(),
        image: imageSchema().optional()
      })
    })
  }
})
