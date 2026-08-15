# Dynamic NCERT PDF Integration Plan

Currently, the NCERT Library displays a static list of placeholder books. To fulfill your request of displaying actual PDFs directly from the `jee database` folder organized by chapter, I will implement the following:

## Proposed Changes

### 1. Backend: Serve Local Folders (`server/index.js`)
- I will securely expose the `jee database` directory via a static file server route (`/ncert-pdfs`).
- This will allow the web application to stream and display the PDFs natively in the browser without having to copy or duplicate the massive files.

### 2. Backend: Dynamic Catalog (`server/routes/ncert.js`)
- I will rewrite the `/api/ncert/books` endpoint to automatically scan your `jee database/11th ncert/extracted/` and `12th ncert/extracted/` folders.
- It will read the folder structure (e.g. `chemistry part 1`, `maths`) and extract every `.pdf` file.
- The title of the book in the UI will become the exact Chapter Name from the PDF filename (e.g., `STRUCTURE OF ATOM`).

### 3. Frontend: Adapt Library UI (`src/pages/NCERTLibrary.jsx`)
- The UI will be slightly updated to support the new dynamic structure (where we have multiple PDFs/chapters under specific subject volumes like "CHEMISTRY PART 1").
- The PDF Viewer Modal will remain fully functional, allowing users to read the chapter page-by-page and download it for free.

## Impact
- **No manual uploads required:** As you add or remove PDFs in the `jee database` folder, the web app will automatically update.
- **Accurate Chapter Names:** The names in the app will reflect the exact filenames you have organized.

Please approve this plan to proceed!
