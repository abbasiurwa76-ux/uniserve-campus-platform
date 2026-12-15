# UniServe Design System

**Version**: 1.0.0  
**Last Updated**: December 13, 2026

## Design Philosophy

UniServe's visual identity embodies **modern professionalism** with a focus on clarity, accessibility, and trust. The design balances sophistication with approachability—suitable for both students and administrative staff.

### Core Principles
1. **Clarity First**: Every interface element serves a clear purpose
2. **Accessible by Default**: WCAG 2.1 AA compliance minimum
3. **Smooth & Responsive**: Animations respect `prefers-reduced-motion`
4. **Consistent Patterns**: Reusable components across all features
5. **Data Transparency**: Show system state clearly (loading, errors, empty states)

---

## Color Palette

### Brand Colors

```css
--brand-primary: #3b82f6;      /* Blue 500 - Primary actions, links */
--brand-primary-dark: #2563eb; /* Blue 600 - Hover states */
--brand-primary-light: #60a5fa; /* Blue 400 - Accents */

--brand-secondary: #8b5cf6;    /* Violet 500 - Secondary actions */
--brand-secondary-dark: #7c3aed; /* Violet 600 - Hover */
--brand-secondary-light: #a78bfa; /* Violet 400 - Accents */

--brand-accent: #06b6d4;       /* Cyan 500 - Success, highlights */
--brand-accent-dark: #0891b2;  /* Cyan 600 */
```

### Semantic Colors

```css
/* Success */
--color-success: #10b981;      /* Green 500 */
--color-success-bg: #d1fae5;   /* Green 100 */
--color-success-border: #34d399; /* Green 400 */

/* Warning */
--color-warning: #f59e0b;      /* Amber 500 */
--color-warning-bg: #fef3c7;   /* Amber 100 */
--color-warning-border: #fbbf24; /* Amber 400 */

/* Error */
--color-error: #ef4444;        /* Red 500 */
--color-error-bg: #fee2e2;     /* Red 100 */
--color-error-border: #f87171; /* Red 400 */

/* Info */
--color-info: #3b82f6;         /* Blue 500 */
--color-info-bg: #dbeafe;      /* Blue 100 */
--color-info-border: #60a5fa;  /* Blue 400 */
```

### Status Colors (Complaint & Booking States)

```css
--status-submitted: #3b82f6;   /* Blue 500 */
--status-assigned: #8b5cf6;    /* Violet 500 */
--status-in-progress: #f59e0b; /* Amber 500 */
--status-resolved: #10b981;    /* Green 500 */
--status-closed: #6b7280;      /* Gray 500 */
--status-rejected: #ef4444;    /* Red 500 */
--status-reopened: #f97316;    /* Orange 500 */
--status-pending: #eab308;     /* Yellow 500 */
--status-approved: #10b981;    /* Green 500 */
--status-cancelled: #6b7280;   /* Gray 500 */
```

### Neutral Palette

**Light Mode:**
```css
--gray-50: #f9fafb;
--gray-100: #f3f4f6;
--gray-200: #e5e7eb;
--gray-300: #d1d5db;
--gray-400: #9ca3af;
--gray-500: #6b7280;
--gray-600: #4b5563;
--gray-700: #374151;
--gray-800: #1f2937;
--gray-900: #111827;
--gray-950: #030712;

--bg-primary: #ffffff;
--bg-secondary: #f9fafb;
--bg-tertiary: #f3f4f6;
--text-primary: #111827;
--text-secondary: #4b5563;
--text-tertiary: #6b7280;
--border-color: #e5e7eb;
```

**Dark Mode:**
```css
--gray-50: #18181b;
--gray-100: #27272a;
--gray-200: #3f3f46;
--gray-300: #52525b;
--gray-400: #71717a;
--gray-500: #a1a1aa;
--gray-600: #d4d4d8;
--gray-700: #e4e4e7;
--gray-800: #f4f4f5;
--gray-900: #fafafa;
--gray-950: #ffffff;

--bg-primary: #0a0a0b;
--bg-secondary: #18181b;
--bg-tertiary: #27272a;
--text-primary: #fafafa;
--text-secondary: #d4d4d8;
--text-tertiary: #a1a1aa;
--border-color: #3f3f46;
```

---

## Typography

### Font Families

```css
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
--font-mono: 'JetBrains Mono', 'Fira Code', 'Courier New', monospace;
```

**Load from Google Fonts:**
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
```

### Type Scale

```css
/* Headings */
--text-xs: 0.75rem;      /* 12px */
--text-sm: 0.875rem;     /* 14px */
--text-base: 1rem;       /* 16px */
--text-lg: 1.125rem;     /* 18px */
--text-xl: 1.25rem;      /* 20px */
--text-2xl: 1.5rem;      /* 24px */
--text-3xl: 1.875rem;    /* 30px */
--text-4xl: 2.25rem;     /* 36px */
--text-5xl: 3rem;        /* 48px */
--text-6xl: 3.75rem;     /* 60px */
--text-7xl: 4.5rem;      /* 72px */

/* Line Heights */
--leading-none: 1;
--leading-tight: 1.25;
--leading-snug: 1.375;
--leading-normal: 1.5;
--leading-relaxed: 1.625;
--leading-loose: 2;

/* Font Weights */
--font-light: 300;
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;
--font-extrabold: 800;
```

### Typography Usage

| Element | Size | Weight | Line Height | Use Case |
|---------|------|--------|-------------|----------|
| Hero Title | 4xl-6xl | 800 | tight | Landing page hero |
| Page Title | 3xl | 700 | tight | Dashboard headings |
| Section Heading | 2xl | 600 | tight | Card headers |
| Subsection | xl | 600 | snug | Panel titles |
| Body Large | lg | 400 | relaxed | Intro paragraphs |
| Body | base | 400 | normal | Main content |
| Body Small | sm | 400 | normal | Secondary text |
| Caption | xs | 400 | normal | Timestamps, hints |
| Label | sm | 500 | normal | Form labels |
| Button | base | 600 | none | Buttons |
| Code | sm | 400 | normal | Monospace inline |

---

## Spacing Scale

Based on 4px grid:

```css
--space-0: 0;
--space-1: 0.25rem;   /* 4px */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px */
--space-5: 1.25rem;   /* 20px */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-10: 2.5rem;   /* 40px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */
--space-20: 5rem;     /* 80px */
--space-24: 6rem;     /* 96px */
--space-32: 8rem;     /* 128px */
```

### Common Patterns

- **Component padding**: 4-6 (16-24px)
- **Card padding**: 6 (24px)
- **Section spacing**: 12-16 (48-64px)
- **Element gap**: 2-4 (8-16px)
- **Button padding**: 2.5-4 horizontal, 2-3 vertical
- **Input padding**: 3 (12px)

---

## Border Radius

```css
--radius-none: 0;
--radius-sm: 0.125rem;    /* 2px */
--radius-base: 0.375rem;  /* 6px */
--radius-md: 0.5rem;      /* 8px */
--radius-lg: 0.75rem;     /* 12px */
--radius-xl: 1rem;        /* 16px */
--radius-2xl: 1.5rem;     /* 24px */
--radius-full: 9999px;    /* Circular */
```

### Component Usage

| Component | Radius |
|-----------|--------|
| Button | lg |
| Input | md |
| Card | xl |
| Modal | xl |
| Badge | full |
| Avatar | full |
| Dropdown | lg |
| Tooltip | md |
| Alert | lg |

---

## Shadows

```css
/* Light Mode */
--shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
--shadow-base: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-md: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-lg: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
--shadow-xl: 0 25px 50px -12px rgb(0 0 0 / 0.25);
--shadow-2xl: 0 25px 50px -12px rgb(0 0 0 / 0.5);

/* Dark Mode */
--shadow-xs-dark: 0 1px 2px 0 rgb(0 0 0 / 0.5);
--shadow-sm-dark: 0 1px 3px 0 rgb(0 0 0 / 0.6);
--shadow-base-dark: 0 4px 6px -1px rgb(0 0 0 / 0.6);
--shadow-md-dark: 0 10px 15px -3px rgb(0 0 0 / 0.7);
--shadow-lg-dark: 0 20px 25px -5px rgb(0 0 0 / 0.7);
--shadow-xl-dark: 0 25px 50px -12px rgb(0 0 0 / 0.8);
--shadow-2xl-dark: 0 25px 50px -12px rgb(0 0 0 / 0.9);
```

---

## Glassmorphism Effects

Used for modals, sticky navigation, and overlays:

```css
/* Light Mode Glass */
--glass-bg: rgba(255, 255, 255, 0.7);
--glass-border: rgba(255, 255, 255, 0.3);
backdrop-filter: blur(12px) saturate(180%);
-webkit-backdrop-filter: blur(12px) saturate(180%);

/* Dark Mode Glass */
--glass-bg-dark: rgba(10, 10, 11, 0.7);
--glass-border-dark: rgba(63, 63, 70, 0.3);
backdrop-filter: blur(12px) saturate(180%);
-webkit-backdrop-filter: blur(12px) saturate(180%);
```

**Example CSS:**
```css
.glass-nav {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  backdrop-filter: blur(12px) saturate(180%);
  box-shadow: var(--shadow-sm);
}
```

---

## Animations & Transitions

### Durations

```css
--duration-fast: 150ms;
--duration-base: 200ms;
--duration-slow: 300ms;
--duration-slower: 500ms;
```

### Easings

```css
--ease-in: cubic-bezier(0.4, 0, 1, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);
```

### Common Transitions

```css
/* Hover states */
transition: all var(--duration-base) var(--ease-out);

/* Button press */
transition: transform var(--duration-fast) var(--ease-in-out);

/* Modal appearance */
transition: opacity var(--duration-slow) var(--ease-out),
            transform var(--duration-slow) var(--ease-out);

/* Skeleton pulse */
animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
```

### Respect Motion Preferences

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Component Specifications

### Buttons

**Primary Button**
- Background: `--brand-primary`
- Hover: `--brand-primary-dark`
- Text: white
- Padding: `0.625rem 1.25rem` (10px 20px)
- Radius: `--radius-lg`
- Font: `--font-semibold`, `--text-base`
- Shadow: `--shadow-sm` on hover
- Transition: 200ms ease-out

**Secondary Button**
- Background: transparent
- Border: 2px solid `--border-color`
- Hover: background `--gray-100`
- Text: `--text-primary`

**Ghost Button**
- Background: transparent
- Hover: background `--gray-100`
- No border

**Danger Button**
- Background: `--color-error`
- Hover: darker red
- Text: white

**Sizes:**
- Small: `0.5rem 1rem`, `--text-sm`
- Medium: `0.625rem 1.25rem`, `--text-base`
- Large: `0.75rem 1.5rem`, `--text-lg`

### Inputs

- Border: 1px solid `--border-color`
- Focus: 2px ring `--brand-primary` with 20% opacity
- Radius: `--radius-md`
- Padding: `0.75rem` (12px)
- Font: `--text-base`
- Placeholder: `--text-tertiary`
- Error state: border `--color-error`, red ring

### Cards

- Background: `--bg-primary`
- Border: 1px solid `--border-color`
- Radius: `--radius-xl`
- Padding: `1.5rem` (24px)
- Shadow: `--shadow-sm`
- Hover: shadow `--shadow-md`, subtle scale (1.01)

### Badges

- Radius: `--radius-full`
- Padding: `0.25rem 0.75rem` (4px 12px)
- Font: `--text-xs`, `--font-medium`
- Shadow: none
- Status-based colors (see Status Colors)

### Modals

- Background: `--bg-primary`
- Radius: `--radius-xl`
- Shadow: `--shadow-2xl`
- Max width: 600px (small), 800px (medium), 1200px (large)
- Overlay: rgba(0, 0, 0, 0.5) with backdrop blur
- Animation: fade in + scale from 0.95

### Dropdowns

- Background: `--bg-primary`
- Border: 1px solid `--border-color`
- Radius: `--radius-lg`
- Shadow: `--shadow-lg`
- Max height: 300px with scroll
- Item hover: `--gray-100`
- Item padding: `0.75rem 1rem`

---

## Layout Grid

### Breakpoints

```css
/* Mobile first */
--screen-sm: 640px;   /* Tablet */
--screen-md: 768px;   /* Tablet landscape */
--screen-lg: 1024px;  /* Desktop */
--screen-xl: 1280px;  /* Large desktop */
--screen-2xl: 1536px; /* Extra large */
```

### Container

```css
.container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 1rem; /* Mobile */
}

@media (min-width: 768px) {
  .container {
    padding: 0 2rem;
  }
}
```

### Grid System

12-column grid with gap-4 (16px) or gap-6 (24px):

```css
.grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
}
```

---

## Icon System

Using **Lucide React** icons:

```bash
npm install lucide-react
```

**Standard sizes:**
- Icon small: 16px
- Icon medium: 20px
- Icon large: 24px
- Icon xlarge: 32px

**Usage:**
```tsx
import { Bell, User, Settings } from 'lucide-react';

<Bell className="w-5 h-5 text-gray-600" />
```

---

## Accessibility Guidelines

### Color Contrast
- Body text: minimum 4.5:1 contrast ratio
- Large text (18px+): minimum 3:1 contrast ratio
- UI components: minimum 3:1 contrast ratio

### Focus States
- All interactive elements have visible focus ring
- Focus ring: 2px offset, 2px width, primary color
- Skip keyboard trap scenarios

### ARIA Labels
- Icon-only buttons must have `aria-label`
- Form inputs must have associated labels or `aria-label`
- Dynamic content changes announce with `aria-live`

### Keyboard Navigation
- Tab order follows visual order
- All interactive elements reachable via keyboard
- Modal traps focus until closed
- Escape key closes modals and dropdowns

---

## Dark Mode Implementation

**Strategy:** CSS variables toggled via `data-theme` attribute on `<html>` element.

```tsx
// Toggle theme
document.documentElement.setAttribute('data-theme', 'dark');
localStorage.setItem('theme', 'dark');
```

**CSS:**
```css
:root {
  /* Light mode colors */
}

[data-theme="dark"] {
  /* Dark mode colors */
}
```

**System preference detection:**
```tsx
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
```

---

## Loading States

### Skeleton Loaders

```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.skeleton {
  background: var(--gray-200);
  border-radius: var(--radius-md);
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

### Spinners

Use animated SVG or CSS spinner:
```tsx
<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
```

---

## Empty States

Always include:
1. **Illustration** or icon (96x96px)
2. **Heading** (text-xl, semibold)
3. **Description** (text-sm, secondary color)
4. **Action button** (primary CTA)

Example:
```tsx
<div className="text-center py-12">
  <FileQuestion className="mx-auto h-24 w-24 text-gray-400" />
  <h3 className="mt-4 text-xl font-semibold">No complaints yet</h3>
  <p className="mt-2 text-sm text-gray-600">
    Submit your first complaint to get started.
  </p>
  <button className="mt-6 btn-primary">New Complaint</button>
</div>
```

---

## Error States

### Form Errors
- Display below input field
- Color: `--color-error`
- Font: `--text-sm`
- Icon: AlertCircle from Lucide

### Page Errors (404, 403, 500)
- Full-page centered layout
- Large error code (text-6xl)
- Friendly message
- Action buttons (Go Home, Contact Support)

---

## Component Library Reference

| Component | File | Usage |
|-----------|------|-------|
| Button | `components/ui/Button.tsx` | Primary, secondary, ghost, danger variants |
| Input | `components/ui/Input.tsx` | Text, email, password with validation |
| Badge | `components/ui/Badge.tsx` | Status indicators, tags |
| Card | `components/ui/Card.tsx` | Content containers |
| Modal | `components/ui/Modal.tsx` | Dialogs, confirmations |
| Dropdown | `components/ui/Dropdown.tsx` | Menus, select options |
| Tooltip | `components/ui/Tooltip.tsx` | Hover hints |
| Toast | `components/ui/Toast.tsx` | Notifications (react-hot-toast) |
| Skeleton | `components/ui/Skeleton.tsx` | Loading placeholders |
| EmptyState | `components/ui/EmptyState.tsx` | No data scenarios |
| DataTable | `components/ui/DataTable.tsx` | Sortable, filterable tables |
| Timeline | `components/ui/Timeline.tsx` | Status history |
| StatusBadge | `components/ui/StatusBadge.tsx` | Complaint/booking status |

---

## Export Figma Tokens (Optional)

For design handoff, export these tokens as JSON:

```json
{
  "colors": {
    "brand": {
      "primary": "#3b82f6",
      "secondary": "#8b5cf6",
      "accent": "#06b6d4"
    }
  },
  "spacing": { "1": "4px", "2": "8px", "4": "16px" },
  "typography": {
    "fontFamily": { "sans": "Inter" },
    "fontSize": { "base": "16px", "lg": "18px" }
  }
}
```

---

**Design System Status**: ✅ Approved for Implementation  
**Next Steps**: Configure Tailwind CSS with these tokens, build component library

