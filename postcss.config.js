/**
 * 只有 src/shared/mini/theme.css 里写了 @tailwind 指令，其它 CSS 走进来
 * 时 Tailwind 不做任何事；autoprefixer 顺带补齐厂商前缀。
 */
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
