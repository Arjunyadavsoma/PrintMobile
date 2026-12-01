# Printelyx Design System — Android

Implementation: `src/design-system/` (single import surface via
`src/design-system/index.ts`). Tokens in `src/design-system/tokens.ts`
are the only source of color/spacing/type values; screens never hardcode
values.

## 1. Visual identity

- **Consumer surfaces:** blue-and-white — brand blue `#173BD6` over white
  surfaces on a soft blue-grey background `#F7F9FC`.
- **Merchant surfaces:** steel-blue `#3E5C76` and blue-violet `#5B4FC9`
  accents on the same neutral system — same components, different accent
  role, not a separate skin.
- **Admin surfaces:** neutral-first, restrained use of brand color.
- Modern rounded cards (radius 16), 1px borders, subtle shadows, no
  gradients or glows. One primary action per screen.

## 2. Tokens

### Color

| Token | Value | Use |
|---|---|---|
| `brand.primary` | `#173BD6` | Primary buttons, active states, links |
| `brand.primaryPressed` | `#1330B4` | Pressed primary |
| `brand.primarySoft` | `#E2E8FB` | Selected chips, selection backgrounds |
| `brand.primaryFaint` | `#F0F3FE` | Subtle tints, empty-state icon wells |
| `brand.onPrimary` | `#FFFFFF` | Text/icons on brand color |
| `semantic.success` | `#1E8E5A` | Completed, verified, online |
| `semantic.warning` | `#C77700` | Pending, offline, processing |
| `semantic.danger` | `#D14343` | Failed, rejected, destructive |
| `semantic.info` | `#175CD3` | Informational badges |
| `neutral.ink` → `neutral.muted` | `#0F1B33` → `#7A8299` | Text hierarchy |
| `neutral.border` | `#E2E8F0` | Hairlines, card outlines |
| `neutral.surface` / `background` | `#FFFFFF` / `#F7F9FC` | Surfaces |

Every semantic color has a `…Soft` tint used as its badge background.
Dark mode: full inverse palette (`neutral.inverse*` tokens); components
resolve via `useTheme().palette`, never token direct references.

### Typography

| Variant | Size/Line | Weight |
|---|---|---|
| display | 32/40 | 700 |
| title | 24/32 | 700 |
| heading | 20/28 | 600 |
| subheading | 17/24 | 600 |
| body | 15/22 | 400 |
| caption | 13/18 | 400 |
| micro | 11/14 | 500 |

### Spacing, radius, elevation, motion

- Spacing scale: 4/8/12/16/24/32/48 (`xs sm md lg xl xxl xxxl`). Screen
  padding is 16.
- Radii: 8 / 12 / 16 / 24 / pill.
- Elevation: none/low/medium/high (shadow + Android `elevation`).
- Motion: 150ms (fast feedback) / 250ms (standard) / 400ms (large
  surfaces). Skeletons pulse opacity (battery-friendly).

### Layout

- Touch targets: ≥ 44dp everywhere (buttons 48 tall).
- Content max width 640 on tablets; lists and forms never stretch.
- Tab bar height 56.

## 3. Iconography

Material Icons (`react-native-vector-icons/MaterialIcons`) at 13–32dp.
One icon set, one semantic mapping (e.g. `verified` only for backend-
vouched verification). Icon-only controls always carry
`accessibilityLabel`.

## 4. Component inventory

All components in `src/design-system/`, exported via the barrel:

| Component | States / notes |
|---|---|
| `Button` | primary, secondary, destructive, ghost; disabled, loading (spinner), pressed |
| `IconButton` | default, danger tone, disabled, pressed |
| `TextInput` / `PasswordInput` / `SearchField` | label, error, hint, focus ring, show/hide, clear |
| `Card` | static, pressable (feedback), elevation levels |
| `ShopCard` / `OrderCard` | cover fallback, verified flag, rating/distance only when real data exists |
| `StatusBadge` | semantic tones from pure status map (`status.ts`, unit tested) |
| `FilterChip` / `SelectionChip` | checkbox/radio roles, checked states |
| `Tabs` | scrollable, selected pill, counts |
| `TopAppBar` | back action, subtitle, trailing actions |
| `ListRow` | icon/value/chevron, static or pressable, danger variant |
| `Timeline` | done / current / pending event states |
| `Screen` | safe areas, scroll, pull-to-refresh, keyboard-aware, content cap |
| `Skeleton` / `ShopCardSkeleton` / `ListSkeleton` | opacity pulse loading |
| `EmptyState` / `ErrorState` / `OfflineBanner` | icons, messages, retry |
| `Spinner` / `PageLoading` / `BlockingProgress` / `ProgressBar` | deterministic and indeterminate progress |
| `Dialog` / `ConfirmationDialog` | destructive tone, loading confirm |
| `BottomSheet` | handle, title, close |
| `Snackbar` | provider + `useSnackbar`, info/success/error tones |
| `Avatar` | image with initials fallback |
| `Divider`, `Text` | structure + typography presets |

## 5. Rules of use

1. **No fabricated state.** Screens show data the backend returned, or
   loading/empty/error states — never invented ratings, distances,
   prices or shop photos (`ShopCard` renders fallbacks, not fakes).
2. **One primary action per screen**; all other actions are secondary or
   ghost.
3. **Status colors come from `status.ts`** — never hand-pick a tone for a
   domain status.
4. **Accessibility**: labels on every interactive control, roles
   (`button`, `checkbox`, `radio`, `tab`, `alert`), states announced,
   text contrast ≥ 4.5:1 on all combinations used.

## 6. Dark mode

`ThemeProvider` follows the system scheme. Palette swaps in
`useTheme().palette`; tokens for spacing/type/elevation are identical.
Semantic colors keep their hues; soft tints are darkened variants
defined in the palette, so badges stay legible on dark surfaces.
