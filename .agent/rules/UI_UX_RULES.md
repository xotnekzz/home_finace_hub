# UI/UX Design Rules & Standards

This document defines the **Single Source of Truth** for UI/UX patterns in the Home Finance Hub project. All AI agents and developers must strictly adhere to these rules.

## 1. Design Tokens (CSS Variables)

Usage: Use `var(--token-name)` or Tailwind classes that map to these variables.

| Token | CSS Variable | Description |
| :--- | :--- | :--- |
| **Background** | `--bg-primary` | Main page background. |
| **Surface** | `--bg-secondary` | Cards, Modals, Sidebars. |
| **Glass** | `--bg-card` | Glassmorphism effect overlay. |
| **Text Main** | `--text-primary` | Headings, Body text. |
| **Text Muted** | `--text-secondary` | Labels, Captions. |
| **Accent** | `--accent` | Primary Brand Color. |
| **Border** | `--border` | Subtle borders. |
| **Radius** | `--radius` | Default border radius (`0.625rem` ≈ `10px`). |

## 2. Component Patterns

### Buttons
-   **Primary**: Solid background using `--accent` or `--text-primary`. High emphasis.
-   **Secondary/Outline**: Transparent background with `--border`. Medium emphasis.
-   **Ghost**: No background, hover effect only. Low emphasis/Icon buttons.
-   **Touch Target**: Minimum `44px` height on mobile.

### Cards & Surfaces
-   **Style**: Use `--bg-secondary` for solid cards or `.glass` utility for translucent ones.
-   **Shadows**: Use soft, diffused shadows (`shadow-sm`, `shadow-md`). Avoid harsh black shadows.
-   **Borders**: Thin, subtle borders (`border border-[var(--border)]`).

### Modals / Dialogs
-   **Overlay**: `bg-black/60 backdrop-blur-sm`.
-   **Content**: `bg-[var(--bg-secondary)]`. **NEVER** use transparent backgrounds for the content container itself.
-   **Animation**: `animate-in fade-in zoom-in-95` (Shadcn standard).

## 3. Responsive Design Strategy

-   **Mobile-First**: Design for `375px` width first, then expand.
-   **Breakpoints**:
    -   `sm` (640px): Tablets / Large Phones.
    -   `md` (768px): Small Laptops / Tablets in landscape.
    -   `lg` (1024px): Desktop.
-   **Handling Layouts**:
    -   **Mobile**: Single column (`flex-col`), full width (`w-full`).
    -   **Desktop**: Multi-column (`grid-cols-2`), max-width containers (`max-w-4xl`).

## 4. Accessibility (a11y) Rules

1.  **Contrast**: Ensure text has a contrast ratio of at least 4.5:1.
2.  **Focus States**: All interactive elements must have a visible `:focus-visible` ring.
3.  **Semantic HTML**: Use `button`, `a`, `h1-h6` correctly. Don't use `div` for buttons.

## 5. Coding Standards for UI

-   **Tailwind Order**: Layout $\rightarrow$ Box Model $\rightarrow$ Typography $\rightarrow$ Visuals $\rightarrow$ Misc.
-   **Dynamic Values**: Ensure all styles use the defined semantic variables.
