# 主題與樣式

## OKLCH 色彩系統

本專案使用 **OKLCH** 色彩空間定義所有主題色彩，定義在 `src/index.css` 中。OKLCH 相較於 HSL 提供更均勻的感知亮度，確保不同色相在視覺上保持一致的亮度對比。

主題基調為 **Developer Dark -- Slate 色系**：
- Light 模式：`#F8FAFC` 背景 / `#0F172A` 文字
- Dark 模式：`#0F172A` 背景 / `#F8FAFC` 文字

## CSS 變數分類

### 基礎色彩

| 變數 | 用途 | 說明 |
|------|------|------|
| `--background` | 頁面背景 | Light: 接近白色, Dark: 深藍灰 |
| `--foreground` | 主要文字 | Light: 深藍灰, Dark: 接近白色 |

### 元件色彩

| 變數 | 用途 |
|------|------|
| `--card` / `--card-foreground` | Card 元件背景/文字 |
| `--popover` / `--popover-foreground` | Popover 背景/文字 |
| `--primary` / `--primary-foreground` | 主要按鈕/強調元素 |
| `--secondary` / `--secondary-foreground` | 次要元素 |

### 輔助色彩

| 變數 | 用途 |
|------|------|
| `--muted` / `--muted-foreground` | 靜音/低對比元素 |
| `--accent` / `--accent-foreground` | 強調色 |
| `--destructive` / `--destructive-foreground` | 危險/刪除操作 |

### 邊框與輸入

| 變數 | 用途 |
|------|------|
| `--border` | 邊框色 |
| `--input` | 輸入框邊框 |
| `--ring` | 焦點環 |

### 圖表色彩（shadcn 預設）

| 變數 | 色調 |
|------|------|
| `--chart-1` | 綠色系 |
| `--chart-2` | 藍色系 |
| `--chart-3` | 灰色系 |
| `--chart-4` | 黃色系 |
| `--chart-5` | 橙色系 |

### 模型專用色彩

| 變數 | 色彩 | 用途 |
|------|------|------|
| `--opus` | 紫色 | Opus 模型標識 |
| `--sonnet` | 藍色 | Sonnet 模型標識 |
| `--haiku` | 綠色 | Haiku 模型標識 |

透過 `@theme inline` 映射為 `--color-opus`、`--color-sonnet`、`--color-haiku`，可在 Tailwind 中直接使用 `bg-opus`、`text-sonnet` 等。

### Gauge 色彩（MaxValueGauge）

| 變數 | 色彩 | 用途 |
|------|------|------|
| `--gauge-red` | 紅色 | ROI 弧形低值區段 |
| `--gauge-yellow` | 黃色 | ROI 弧形中值區段 |
| `--gauge-green` | 綠色 | ROI 弧形高值區段 |
| `--gauge-purple` | 紫色 | ROI 弧形最高值區段 |

### Heatmap 強度色階（WeeklyActivityHeatmap）

| 變數 | 強度 | 說明 |
|------|------|------|
| `--heatmap-0` | 無活動 | 最淺（背景色） |
| `--heatmap-1` | 低活動 | 淺綠 |
| `--heatmap-2` | 中等活動 | 中綠 |
| `--heatmap-3` | 高活動 | 深綠 |
| `--heatmap-4` | 最高活動 | 最深綠 |

### 配額狀態色彩

| 變數 | 色彩 | 說明 |
|------|------|------|
| `--quota-ok` | 綠色 | 配額充裕 |
| `--quota-warn` | 琥珀色 | 配額接近上限 |
| `--quota-danger` | 紅色 | 配額耗盡 |

### 警告色彩

| 變數 | 色彩 | 說明 |
|------|------|------|
| `--warning` | 琥珀色 | 警告提示（配額閾值等） |

## Class-Based Dark Mode

本專案採用 **class-based** dark mode（非 `prefers-color-scheme` media query），透過在 `<html>` 元素上切換 `.dark` class 來控制主題。

### useTheme Hook

`src/hooks/useTheme.ts` 實作 dark mode 偵測與切換：

```typescript
function useTheme(): "dark" | "light" {
  // 1. 使用 useSyncExternalStore 訂閱 matchMedia 變更
  // 2. 監聽 prefers-color-scheme: dark
  // 3. 當系統主題變更時自動切換 .dark class
}
```

運作機制：
1. `window.matchMedia("(prefers-color-scheme: dark)")` 偵測 macOS 系統主題
2. `useSyncExternalStore` 確保狀態與外部來源（mediaQuery）同步
3. `useEffect` 根據偵測結果在 `document.documentElement` 上加入/移除 `.dark` class
4. 監聽 `matchMedia` 的 `change` 事件，即時跟隨系統切換

### CSS 自訂變體

```css
@custom-variant dark (&:is(.dark *));
```

這使得 Tailwind 的 `dark:` 變體基於 `.dark` class 而非 media query。

## Tailwind CSS v4

本專案使用 **Tailwind CSS v4**，採用 **CSS-first 配置**：

- **不需要** `tailwind.config.js` -- 所有配置透過 CSS 完成
- 使用 `@theme inline` 在 `src/index.css` 中定義自訂顏色與圓角
- 使用 `@tailwindcss/vite` plugin 整合 Vite 建置
- `@import "tailwindcss"` 引入基礎樣式
- `@import "tw-animate-css"` 引入動畫

### @theme inline

`@theme inline` 區塊將 CSS 變數映射為 Tailwind 可用的 design tokens：

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-opus: var(--opus);
  --radius-lg: var(--radius);
  /* ... */
}
```

映射後即可在元件中使用 `bg-background`、`text-foreground`、`bg-opus`、`rounded-lg` 等。

## shadcn/ui 設定

### 設定檔（components.json）

| 設定項 | 值 | 說明 |
|--------|-----|------|
| `style` | `new-york` | 元件風格（較緊湊） |
| `tailwind.baseColor` | `neutral` | 基礎灰色系 |
| `tailwind.cssVariables` | `true` | 使用 CSS 變數 |
| `iconLibrary` | `lucide` | 圖示庫 |
| `rsc` | `false` | 非 React Server Components |

### 已安裝元件

| 元件 | 用途 |
|------|------|
| `button` | 按鈕 |
| `card` | 資訊卡片（Dashboard widgets） |
| `chart` | Recharts 包裝層（ChartContainer, ChartTooltip） |
| `input` | 文字輸入框 |
| `label` | 表單標籤 |
| `progress` | 進度條（配額顯示） |
| `radio-group` | 單選群組（設定頁面） |
| `separator` | 分隔線 |
| `skeleton` | 載入佔位符 |
| `switch` | 開關（設定頁面） |
| `table` | 資料表格（模型用量） |
| `tabs` | 分頁（Dashboard） |
| `toggle` | 切換按鈕 |
| `toggle-group` | 切換群組（時間範圍選擇） |

### 安裝新元件

```bash
pnpm dlx shadcn@latest add <component-name>
```

元件會被複製到 `src/components/ui/`，可自由修改。

### Chart 元件

shadcn 的 Chart 元件是 Recharts 的包裝層：

- `ChartContainer` -- 提供 responsive 容器與主題整合
- `ChartTooltip` + `ChartTooltipContent` -- 統一的 tooltip 樣式
- 圖表色彩自動使用 `--chart-*` CSS 變數，確保 light/dark 主題一致

## 相關文件

- [架構概覽](./architecture.md) -- 系統整體架構
- [疑難排解](./troubleshooting.md) -- 主題相關問題排解
