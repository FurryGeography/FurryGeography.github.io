/** 首页地图上的一个点（由 content/experience.yml 里写了 map 的经历生成） */
export interface MapPoint {
  /** 学校或机构名称，常驻显示在圆点旁 */
  name: string
  /** 学位或职位 */
  subtitle: string
  location: string
  period: string
  /** [纬度, 经度] */
  coordinates: [number, number]
  color?: string
  label?: 'top' | 'bottom' | 'left' | 'right'
}
