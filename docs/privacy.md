# Data and privacy

This describes version 0.2.0.

- **Trip choices** stay in the open tab. Closing it removes them.
- **Trip links** hold the dates, number of travelers, choices, plan and answers. They have no field for names, contact details or free text. All of it comes after the `#` in the address, which browsers do not send to the web server. The link itself can remain in the browser history and in the messenger used to send it, and anyone who has it can read it. It is not encrypted.
- **Questions:** the public page takes no free text. It accepts choices, a date, a time and a price.
- **Language** is saved in the browser's local storage under `isledesk.language`. Nothing else is stored, and there are no cookies.
- **Network:** after the page loads, it makes no requests for planning, suggestions or checking. Fonts are included in the page files.
- **Hosting:** GitHub Pages serves the files and may log visitor IP addresses under [GitHub's own privacy terms](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- **Copy and download** happen on the visitor's device. What happens to the brief afterwards is up to them.

All service listings are invented. The repository contains no customer, company or patient data.

The browser tests confirm that only the language setting is stored, that no request leaves the site, that trip details appear in no request and that the main features work offline after loading.
