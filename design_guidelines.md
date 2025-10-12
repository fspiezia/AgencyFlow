# Agency Management Tool - Design Guidelines

## Design Approach: Retool-Inspired Professional UI

**Primary Foundation**: Retool's data-focused design system with professional, compact aesthetics
**Rationale**: This is a utility-focused, information-dense productivity tool requiring excellent data visualization, clear hierarchy, and professional aesthetics. Retool's clean approach to complex data with minimal decoration creates the ideal foundation for an agency management platform.

## Core Design Principles

1. **Data First**: Every pixel serves the data - minimal decoration, maximum information
2. **Compact Density**: Maximize screen real estate with compact, efficient layouts
3. **Professional Aesthetics**: Clean, dark-themed interface with purposeful color accents
4. **Action-Oriented**: CTAs and interactive elements are always clearly identifiable

## Color Palette

**Dark Mode (Primary)**:
- Background: 222 15% 7% (deep dark gray)
- Surface: 222 15% 10% (slightly elevated dark)
- Border: 222 10% 18% (subtle dark borders)
- Header: 222 20% 12% (darker header background)
- Text Primary: 0 0% 95% (near white)
- Text Secondary: 0 0% 70% (muted gray text)
- Primary Accent: 210 100% 50% (bright blue for actions)
- Success: 142 70% 45% (green for success states)
- Warning: 35 85% 55% (amber for warnings)
- Danger: 0 70% 50% (red for destructive actions)

**Light Mode (Secondary)**:
- Background: 0 0% 100% (pure white)
- Surface: 220 20% 98% (subtle gray)
- Border: 220 15% 90% (soft dividers)
- Header: 222 20% 15% (dark header even in light mode - Retool style)
- Text Primary: 220 15% 15% (near black)
- Text Secondary: 220 10% 45% (medium gray)
- Primary Accent: 210 100% 45% (darker blue for light mode)
- Success: 142 70% 40%
- Warning: 35 85% 50%
- Danger: 0 70% 45%

## Typography

**Font Stack**: 
- Primary: 'Inter' (via Google Fonts) - clean, professional UI font
- Monospace: 'JetBrains Mono' (for data, emails, code)

**Type Scale** (Compact sizing):
- Headers: text-lg to text-xl, font-semibold (600)
- Section Titles: text-base, font-semibold
- Body/Data: text-sm, font-normal (400)
- Labels: text-xs, font-medium (500)
- Captions: text-xs, font-normal, opacity-60

## Layout System

**Spacing Primitives**: Compact spacing following Retool patterns
- Micro spacing: p-1, p-2 (tight UI)
- Component spacing: p-3, p-4, gap-3 (cards, forms)
- Section spacing: p-6, mb-6 (major divisions)
- Page margins: p-4 to p-8 (compact container padding)

**Header**:
- Dark header (bg-[#1a1d24]) with border-b
- Height: h-12 (compact 48px)
- Hamburger menu (left), logout button (right)
- Consistent across light/dark modes

**Sidebar**:
- Width: w-64 (256px) when expanded
- Dark background matching Retool's left nav
- Grouped sections with section headers
- Icon + label pattern with active states

## Component Library

### Navigation
- **Header**: Fixed dark header (h-12) with hamburger toggle and logout
- **Sidebar**: Collapsible left nav with grouped sections (Emails, CRM, Work, etc.)
- **Active States**: Primary blue background with white text for active items

### Data Display
- **Tables**: Compact rows, sticky headers, hover states
- **Cards**: Minimal borders, subtle shadows, compact padding (p-3 to p-4)
- **Status Badges**: Pill-shaped with appropriate colors (success, warning, etc.)
- **Metrics**: Large numbers with small labels, minimal decoration

### Forms & Inputs
- **Input Fields**: Compact height (h-9), border with focus ring
- **Select Menus**: Dropdown with search, compact styling
- **Buttons**: Compact height (h-9), clear primary/secondary hierarchy
- **Date Pickers**: Compact calendar popup

### Dashboard Components
- **Stat Cards**: Minimal design, large number with description
- **Tables**: Compact rows with alternating backgrounds
- **Charts**: Clean, minimal decoration, clear data focus
- **Quick Actions**: Icon buttons with tooltips

## Interactions & States

- **Hover States**: Subtle background change (5% lighter/darker)
- **Active States**: Primary blue background for selected items
- **Loading States**: Skeleton screens with pulse animation
- **Empty States**: Centered text with CTA
- **Animations**: Minimal - only 150ms transitions

## Dashboard Layout (Retool-Inspired)

**Structure** (Following user's requirements):
1. **This Week's Priorities**: Tasks due this week, grouped by status
2. **Active Clients/Projects**: Table view with key metrics
3. **KPIs Quick View**: Metrics cards with current/target values
4. **Goals & Experiments**: In-progress items with status
5. **CEO Time Blocks**: Weekly focus time slots
6. **Experiments & Idea Park**: Backlog of potential initiatives

## Responsive Breakpoints

- Mobile (< 768px): Stacked layout, hamburger menu
- Tablet (768-1024px): 2-column layouts, collapsible sidebar
- Desktop (> 1024px): Full multi-column layouts

## Accessibility

- WCAG AA contrast ratios maintained
- Keyboard navigation throughout
- Focus rings using primary color
- Screen reader labels on all interactive elements
