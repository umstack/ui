using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace UmstackRazorExample.Pages;

public sealed record FacultyOption(string Value, string Label);

public sealed class IndexModel : PageModel
{
    private static readonly FacultyOption[] Faculties =
    [
        new("cs", "Computer Science"),
        new("math", "Mathematics"),
        new("law", "Law"),
    ];

    /// <summary>The <c>options</c> attribute of um-select. Razor encodes it for HTML.</summary>
    public static string FacultyOptions { get; } = JsonSerializer.Serialize(Faculties, JsonSerializerOptions.Web);

    [BindProperty]
    [Required(ErrorMessage = "Enter your full name.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "Use 2 to 120 characters.")]
    public string? FullName { get; set; }

    [BindProperty]
    [Required(ErrorMessage = "Enter your email address.")]
    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    public string? Email { get; set; }

    [BindProperty]
    public string? Faculty { get; set; } = "cs";

    [BindProperty]
    [StringLength(1000, ErrorMessage = "Use at most 1000 characters.")]
    public string? Notes { get; set; }

    [BindProperty]
    public bool AcceptedTerms { get; set; }

    [TempData]
    public string? StatusMessage { get; set; }

    public string? FieldError(string field) =>
        ModelState.TryGetValue(field, out var entry) && entry.Errors.Count > 0
            ? entry.Errors[0].ErrorMessage
            : null;

    public void OnGet()
    {
    }

    public IActionResult OnPost()
    {
        // The browser offers only these faculties, but a request can hold any text.
        var faculty = Faculties.FirstOrDefault(option => option.Value == Faculty);
        if (faculty is null)
        {
            ModelState.AddModelError(nameof(Faculty), "Choose a faculty from the list.");
        }

        if (!AcceptedTerms)
        {
            ModelState.AddModelError(nameof(AcceptedTerms), "Confirm the details before you submit.");
        }

        if (!ModelState.IsValid)
        {
            return Page();
        }

        StatusMessage = $"Saved the application of {FullName} ({faculty?.Label}).";
        return RedirectToPage();
    }
}
