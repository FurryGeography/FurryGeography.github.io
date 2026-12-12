export default defineAppConfig({
  ui: {
    /** 主色深青绿、中性色暖灰；可选的颜色名见 https://tailwindcss.com/docs/colors */
    colors: {
      primary: 'teal',
      neutral: 'stone'
    }
  },
  site: {
    /** 页脚显示的内容许可协议 */
    license: {
      label: 'CC BY-NC-ND 4.0',
      url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/'
    },
    /**
     * 论文、项目链接按钮的图标（Iconify 名称：https://icones.js.org）。
     * 键与内容里 links 的 type、以及 i18n/locales/*.json 里 `links.<type>` 一一对应；
     * 没写图标的类型用默认的链接图标。
     */
    linkIcons: {
      'pdf': 'i-lucide-file-text',
      'doi': 'i-lucide-link',
      'code': 'i-lucide-code',
      'dataset': 'i-lucide-database',
      'poster': 'i-lucide-presentation',
      'slides': 'i-lucide-presentation',
      'video': 'i-lucide-video',
      'source': 'i-lucide-external-link',
      'bibtex': 'i-lucide-quote',
      'website': 'i-lucide-globe',
      'toolkit': 'i-lucide-wrench',
      'webgis': 'i-lucide-map',
      'patent-certificate': 'i-lucide-file-badge',
      'land-price-monitoring': 'i-lucide-chart-line',
      'announcement': 'i-lucide-megaphone',
      'news': 'i-lucide-newspaper'
    } as Record<string, string>,
    /**
     * 首页"近期成果"的引用格式：每种语言用哪种，没写的语言用 apa。
     * - apa：APA 第 7 版
     * - gb7714：GB/T 7714—2025《信息与文献 参考文献著录规则》（顺序编码制的著录格式）
     */
    citation: { zh: 'gb7714' } as Record<string, 'apa' | 'gb7714'>,
    /**
     * 首页"我的地理足迹"地图（地图上的点写在 content/experience.yml 各条经历的 map 里）。
     * provider：每种语言用哪种底图，没写的语言用 auto。
     * - auto：按访客 IP 判断，中国大陆用中科星图，其他地区用 OpenStreetMap / Esri 卫星图
     *   （会向 ipwho.is 查询访客所在国家，2.5 秒内没有结果就用 OpenStreetMap）
     * - china：总用中科星图
     * - global：总用 OpenStreetMap / Esri 卫星图
     */
    geography: {
      provider: { zh: 'china' } as Record<string, 'auto' | 'china' | 'global'>,
      /** 中科星图（GeoVis Earth）的访问令牌：会出现在网页里，是公开的 */
      geovisToken: '6e2c06344f8697689935f49ef3967f1e'
    }
  }
})
