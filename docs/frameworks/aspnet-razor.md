# ASP.NET Core Razor Pages with `um-*` Elements

Target versions reviewed on 2026-12-25: **.NET `10` (LTS)** and **.NET `11` (STS)**, **`@umstack/web`**.
Runnable example: [examples/aspnet-razor/](../../examples/aspnet-razor/).

## Why `um-*` works cleanly with Razor Pages

`@umstack/web` elements render native `<input>`, `<select>`, `<textarea>`, and `<button>` controls in light DOM. Inside a standard Razor `<form method="post">` with `@Html.AntiForgeryToken()`:

- `Request.Form` and `[BindProperty]` receive every field value under its `name` attribute without custom JavaScript glue.
- Server-side `ModelState` validation errors map directly back to `error-message="@error"` and `validation-state="invalid"` when `return Page()` re-renders the form.
- `<um-button type="submit" name="intent" value="submit">` acts as a real HTML submit button, and `<um-button type="reset">` resets the native form controls.

## Setup

1. Copy the single-file bundle `packages/web/dist/umstack.cdn.js` into `wwwroot/lib/umstack/umstack.cdn.js` (or bundle `@umstack/web` with Vite).
2. Load it once in [Pages/Shared/_Layout.cshtml](../../examples/aspnet-razor/Pages/Shared/_Layout.cshtml) with `<script defer src="~/lib/umstack/umstack.cdn.js" asp-append-version="true"></script>`.
3. Bind `[BindProperty]` values and `ModelState` errors as attributes on `<um-input>`, `<um-select>`, `<um-textarea>`, and `<um-checkbox>` in [Pages/Index.cshtml](../../examples/aspnet-razor/Pages/Index.cshtml).
