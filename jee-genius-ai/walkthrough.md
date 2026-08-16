# Dynamic PDF Viewer Upgrade

The NCERT Library has been successfully upgraded to read your actual PDFs directly from the `jee database` folder!

## Changes Made
- **Live Folder Scanning:** The backend now dynamically scans `jee database/11th ncert/extracted/` to build the catalog.
- **Accurate Grouping:** It groups the PDFs automatically by the folder names (e.g., `CHEMISTRY PART 1`) and uses the exact file names (e.g., `ANSWERS.pdf`, `STRUCTURE OF ATOM.pdf`) as the chapter titles in the web app.
- **Direct PDF Serving:** The backend now safely exposes these PDFs directly to the web app, allowing the built-in PDF viewer to load the actual, high-quality textbook chapters natively in the browser!
- **11th Class Only:** As per your request, the backend is currently set to only scan and serve the 11th Class PDFs for now.

## Verification
You can open the web app, navigate to the NCERT Library, and you will see all your Class 11 chapters perfectly organized. Click "Read" on any of them (like "STRUCTURE OF ATOM") and your actual PDF will instantly load inside the modal!
