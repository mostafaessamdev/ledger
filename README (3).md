# Ledger — quote and invoice builder

Fill in the details and get a clean document you can print or save as PDF. Everything runs in the browser.

- Live: https://mostafaessamdev.github.io/ledger/
- Static site. No build step, no server, no API keys, no network calls.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The form and the preview container |
| `styles.css` | Styling, including the print stylesheet (font embedded as base64 at the top) |
| `app.js` | State, totals, live preview, local save, sample data |

## How it works

- Line items, tax, discount and currency all recalculate live. Totals use `Intl.NumberFormat` for the chosen currency.
- The document is saved to `localStorage` as you type, so a reload keeps your work. "Clear" resets it.
- "Print / PDF" uses the browser's print dialog; the print stylesheet hides the form and prints only the document on A4.
- "Load sample" fills in a complete example so you can see a finished document immediately.

## Notes

- The sample business and client are invented. Nothing is sent anywhere.
- Invoices and quotes use the same document with a different title and date label.
