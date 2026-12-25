# ASP.NET Core Razor Pages with `um-*`

Example: [examples/aspnet-razor/](../../examples/aspnet-razor/). It targets .NET 10 and also runs on .NET 11. `pnpm build:examples aspnet-razor` publishes it, starts it and posts the form.

## Setup

1. Copy `umstack.cdn.js` from `@umstack/web/dist` to `wwwroot/lib/umstack/`. The example does not keep the file in Git, so copy it before you run the example. See [the one-file guide](cdn-html.md).
2. Load it in [_Layout.cshtml](../../examples/aspnet-razor/Pages/Shared/_Layout.cshtml):

   ```html
   <script defer src="~/lib/umstack/umstack.cdn.js" asp-append-version="true"></script>
   ```

3. Keep `_ViewImports.cshtml` with the ASP.NET tag helpers and `_ViewStart.cshtml` with the layout. Without the first, `~/` in the address is not replaced.

## Fields

The elements put real `<input>`, `<select>` and `<textarea>` controls on the page. The browser sends them under their `name`, and `[BindProperty]` reads them:

```html
<form method="post">
    <um-input name="Email" type="email" label="Email" value="@Model.Email" error-message="@emailError" required></um-input>
    <um-select name="Faculty" label="Faculty" value="@Model.Faculty" options="@IndexModel.FacultyOptions"></um-select>
    <um-checkbox name="AcceptedTerms" value="true" checked="@(Model.AcceptedTerms ? "" : null)">I agree</um-checkbox>
    <um-button type="submit">Send</um-button>
</form>
```

- Razor leaves an attribute out when its value is `null`. So `error-message` appears only with an error, and `checked` only for a selected box.
- Write `options` with `JsonSerializer.Serialize(options, JsonSerializerOptions.Web)`. Razor encodes the text for HTML.
- `um-checkbox` has no error text. Show its error in a `um-alert`.
- `<form method="post">` gets the anti-forgery token from the form tag helper. Do not add `@Html.AntiForgeryToken()` as well.
- The elements are not tag helpers: `asp-for` does nothing on them. Set `name` and `value` yourself.

## Check on the server

`required` works only in the browser. [Index.cshtml.cs](../../examples/aspnet-razor/Pages/Index.cshtml.cs) checks every value again, including that the faculty is in the list, and returns `Page()` with the errors and the typed values. After a valid post it redirects, so a page reload does not send the form twice.

The fields need JavaScript. Without it, the browser shows and sends none of them.
