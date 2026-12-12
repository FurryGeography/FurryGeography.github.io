export default defineI18nConfig(() => ({
  // 某个语言缺少界面文字时，回退显示英文
  fallbackLocale: 'en',
  fallbackWarn: false
}))
