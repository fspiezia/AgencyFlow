# Agency Management Tool - Design Guidelines

## Design Approach: Hybrid System

**Primary Foundation**: Linear-inspired design system with Notion's content flexibility
**Rationale**: This is a utility-focused, information-dense productivity tool requiring excellent data visualization, clear hierarchy, and professional aesthetics. Linear's clean approach to complex data paired with Notion's content organization flexibility creates the ideal foundation.

## Core Design Principles

1. **Data Clarity Over Decoration**: Every visual element serves information architecture
2. **Purposeful Density**: Maximize information without overwhelming - smart use of whitespace between dense sections
3. **Cross-Context Consistency**: Unified design language across CRM, tasks, projects, and calendar modules
4. **Action-Oriented**: CTAs and interactive elements are always clearly identifiable

## Color Palette

**Light Mode**:
- Primary: 230 60% 30% (deep professional blue)
- Background: 0 0% 100% (pure white)
- Surface: 220 20% 98% (subtle cool gray)
- Border: 220 15% 90% (soft dividers)
- Text Primary: 220 15% 15% (near black)
- Text Secondary: 220 10% 45% (medium gray)
- Success: 142 70% 45% (professional green for deals/completion)
- Warning: 35 85% 55% (amber for pending items)
- Accent (sparingly): 260 60% 55% (purple for automation/AI features)

**Dark Mode**:
- Primary: 230 60% 60% (brightened blue)
- Background: 220 15% 10% (deep cool gray)
- Surface: 220 15% 14% (elevated surface)
- Border: 220 10% 20% (subtle dividers)
- Text Primary: 220 10% 95% (near white)
- Text Secondary: 220 8% 65% (muted text)
- Success: 142 60% 50%
- Warning: 35 75% 60%
- Accent: 260 55% 65%

## Typography

**Font Stack**: 
- Primary: 'Inter' (via Google Fonts) - excellent for UI and data
- Monospace: 'JetBrains Mono' (for email snippets, code-like elements)

**Type Scale**:
- Display/Headers: text-2xl to text-3xl, font-semibold (600)
- Section Titles: text-xl, font-semibold
- Body/Data: text-sm to text-base, font-normal (400)
- Labels: text-xs to text-sm, font-medium (500)
- Captions/Meta: text-xs, font-normal, opacity-70

## Layout System

**Spacing Primitives**: Use Tailwind units of 1, 2, 4, 6, 8, 12, 16
- Micro spacing: p-1, p-2 (compact UI elements)
- Component spacing: p-4, p-6, gap-4 (cards, forms)
- Section spacing: p-8, p-12, mb-8 (major layout divisions)
- Page margins: p-6 to p-16 (responsive container padding)

**Grid System**:
- Dashboard: 12-column responsive grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-12)
- CRM Tables: Full-width with fixed left column for key info
- Task Boards: Flexible column widths (min-w-80 for Kanban columns)
- Calendar: 7-column grid for week view, stacked for mobile

## Component Library

### Navigation
- **Sidebar**: Fixed left nav (w-64) with collapsible sections for CRM, Projects, Tasks, Calendar, Dashboard
- Icon + label pattern, active state with subtle background fill and bold primary color
- Module separators using border-b with border color from palette

### Data Display
- **Tables**: Sticky headers, alternating row backgrounds (surface color), hover states with 5% opacity increase
- **Cards**: Rounded corners (rounded-lg), subtle shadow (shadow-sm), hover lift (hover:shadow-md transition)
- **Contact Strength Indicator**: Gradient bar or dot indicator (green=strong, amber=moderate, gray=weak) based on email frequency
- **Deal Pipeline**: Horizontal progress stages with connecting lines, color-coded by deal source

### Forms & Inputs
- **Input Fields**: Border-2 with border color, rounded-md, focus:ring-2 focus:ring-primary
- **Select Menus**: Custom styled dropdowns with search capability for CRM fields
- **Date Pickers**: Calendar popup consistent with calendar view design
- **Source Selectors**: Pill-style radio buttons or dropdown with icons (LinkedIn icon, email icon, etc.)

### Task Management
- **Kanban Columns**: Vertical flex containers, min-w-80, background surface color, rounded-lg
- **Task Cards**: White/elevated background, compact padding (p-3), drag handle icon, assignment avatar(s)
- **View Switcher**: Toggle between Kanban/Table/Calendar views (pill-style tabs)

### Calendar Integration
- **Calendar Grid**: Clean borders, today highlighted with primary color, events as colored blocks
- **Event Creation**: Modal overlay with form, ability to link to contact/deal/project via dropdown search
- **Task Deadlines**: Appear as distinct visual elements (dotted border vs solid for events)

### Automation Builder
- **Workflow Cards**: If-then visual blocks, connecting lines showing logic flow
- **Trigger/Action Blocks**: Distinct shapes (rounded rectangle for triggers, hexagon for conditions, rectangle for actions)

### Cross-Linking UI
- **Link Badges**: Small pills showing connected items (contact name, project name) with remove option
- **Quick Search**: Universal search (Cmd+K) overlay to link any entity to any other

### Overlays & Modals
- **Modal Backgrounds**: Backdrop blur with 40% opacity dark overlay
- **Slide-out Panels**: Right-side drawer (w-96 to w-1/3) for quick views (contact details, deal info)

## Interactions & States

- **Hover States**: Subtle background opacity change (5-10%), maintain accessibility
- **Loading States**: Skeleton screens using surface color with pulse animation for tables/cards
- **Empty States**: Centered illustration + descriptive text + primary CTA
- **Drag & Drop**: Visual feedback with opacity reduction and dashed outline on drop zones
- **Animations**: Minimal - only transitions (150-300ms) for state changes, avoid gratuitous motion

## Dashboard Layout

**Structure**: 
- Top metrics row: 4 stat cards (active deals, tasks due, contact strength summary, project hours)
- Middle section: 2-column layout (recent activity feed + upcoming calendar events)
- Bottom: Deal pipeline visualization + quick action buttons
- All sections use consistent card pattern with surface background

## Responsive Breakpoints

- Mobile (< 768px): Stacked layout, collapsible sidebar to hamburger menu, simplified tables to cards
- Tablet (768-1024px): 2-column layouts, visible sidebar
- Desktop (> 1024px): Full multi-column layouts, all features visible

## Accessibility

- WCAG AA contrast ratios maintained in both modes
- Keyboard navigation throughout (focus rings using primary color with 2px offset)
- Screen reader labels on all interactive elements
- Dark mode toggle accessible in main nav