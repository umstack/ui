# Export umstack design values to Swift and Kotlin

This folder holds the umstack theme tokens generated from `packages/core/src/css/theme.css` and `packages/core/src/css/animations.css`:

- [UmstackTokens.swift](UmstackTokens.swift): SwiftUI `Color`, `CGFloat` dimensions, durations in seconds, opacities, numbers, and `UmstackEasing` timing curves
- [UmstackTokens.kt](UmstackTokens.kt): Jetpack Compose `UmstackLightColors` / `UmstackDarkColors` (`Color`), `Dp` dimensions, millisecond durations, `Float` opacities/numbers, and `CubicBezierEasing` curves
- [not-exported.md](not-exported.md): CSS-only values (box-shadows and `@keyframes` animations) that do not map to single native constants

## SwiftUI usage

Copy `UmstackTokens.swift` into your iOS/macOS target:

```swift
@Environment(\.colorScheme) private var colorScheme

Text("Saved")
    .foregroundStyle(UmstackTokens.Colors.primaryForeground.resolved(for: colorScheme))
    .padding(.horizontal, UmstackTokens.Dimensions.radiusMedium)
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

## For developers

`packages/core/src/css/` is the single source of truth. Never edit the generated files by hand.

```sh
pnpm tokens:native           # regenerate docs/native/ after changing tokens
pnpm tokens:native --check   # fail when docs/native/ is out of date
```
