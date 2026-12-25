using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace UmstackRazorExample.Pages;

public class IndexModel : PageModel
{
    [BindProperty]
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(120, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [BindProperty]
    [Required(ErrorMessage = "Work email is required.")]
    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    public string Email { get; set; } = string.Empty;

    [BindProperty]
    [Required(ErrorMessage = "Select a faculty.")]
    public string Faculty { get; set; } = "cs";

    [BindProperty]
    public string? Notes { get; set; }

    [BindProperty]
    public bool AcceptedTerms { get; set; }

    [TempData]
    public string? StatusMessage { get; set; }

    public string? FieldError(string key) =>
        ModelState.TryGetValue(key, out var entry) && entry.Errors.Count > 0
            ? entry.Errors[0].ErrorMessage
            : null;

    public void OnGet() { }

    public IActionResult OnPost()
    {
        if (!AcceptedTerms)
        {
            ModelState.AddModelError(nameof(AcceptedTerms), "Please confirm the policy before submitting.");
        }

        if (!ModelState.IsValid)
        {
            return Page();
        }

        StatusMessage = $"Saved application for {FullName} ({Faculty}).";
        return RedirectToPage();
    }
}
