# Export umstack design values to Swift and Kotlin

This folder holds the umstack theme tokens generated from `packages/core/src/css/theme.css` and `packages/core/src/css/animations.css`:

- [UmstackTokens.swift](UmstackTokens.swift): SwiftUI `Color`, `CGFloat` dimensions in points, durations in seconds, opacities, numbers, and `UmstackEasing` timing curves
- [UmstackTokens.kt](UmstackTokens.kt): Jetpack Compose `UmstackLightColors` / `UmstackDarkColors` (`Color`), `Dp` dimensions, `sp` font sizes and line heights, millisecond durations, `Float` opacities/numbers, and `CubicBezierEasing` curves
- [not-exported.md](not-exported.md): shadows, `@keyframes` animations and web page settings, which have no single native constant

## SwiftUI usage

Copy `UmstackTokens.swift` into your iOS/macOS target:

```swift
@Environment(\.colorScheme) private var colorScheme

Text("Saved")
    .foregroundStyle(UmstackTokens.Colors.primaryForeground.resolved(for: colorScheme))
    .padding(.horizontal, 12)
    .background(UmstackTokens.Colors.primary.resolved(for: colorScheme))
    .clipShape(RoundedRectangle(cornerRadius: UmstackTokens.Dimensions.radiusMedium))
```

## Jetpack Compose usage

Copy `UmstackTokens.kt` into your Android module:

```kotlin
val colors = if (isSystemInDarkTheme()) UmstackDarkColors else UmstackLightColors

Surface(
    color = colors.content1,
    contentColor = colors.content1Foreground,
    shape = RoundedCornerShape(UmstackDimensions.radiusLarge),
) {
    Text("Saved")
}
```

## Names

`--um-primary-500` becomes `primary500`. A name that is a keyword of the language stays the same in
backticks, for example ``UmstackTokens.Colors.`default` ``. A value that is not a color and differs
between the themes, such as the hover opacity, has one name for light and one for dark.

`1rem` counts as 16 points, dp or sp. In Compose, `sp` follows the text size the user chose in
Android. In SwiftUI a font size is a plain number in points, so use `Font.custom(_:size:relativeTo:)` or
`@ScaledMetric` when the text must follow Dynamic Type.

## For developers

`packages/core/src/css/` is the single source of truth. Never edit the generated files by hand.

```sh
pnpm tokens:native           # regenerate docs/native/ after changing tokens
pnpm tokens:native --check   # fail when docs/native/ is out of date
```
