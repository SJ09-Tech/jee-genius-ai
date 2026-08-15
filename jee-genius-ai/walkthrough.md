# NCERT PDF Viewer Added

The NCERT Library has been fully upgraded to support reading complete books and downloading them for free!

## Changes Made
- **Pre-loaded Catalog:** Since the database was empty, I added a static catalog of **Class 11 and Class 12 Physics, Chemistry, and Mathematics** books directly into the backend `ncert.js` route. 
- **PDF Viewer Modal:** Clicking on any book in the NCERT Library now opens a beautiful, full-screen PDF viewer instead of a fake download toast.
- **Page-by-page Reading:** The viewer uses your browser's native PDF engine, allowing users to scroll page-by-page, zoom, and print.
- **Free Downloads:** A "Download PDF" button is prominently placed at the top of the modal. As requested, all NCERT content is available for free without requiring a Premium upgrade.

> [!NOTE]
> Since we do not have the heavy multi-megabyte NCERT PDF files on the server right now, I have mapped all the books to a **placeholder PDF URL** so you can see the viewer in action. In production, you would update the catalog in `server/routes/ncert.js` with your real PDF links.

## Next Steps
You can navigate to the NCERT Library in the app, click "Read" on any book, and test out the new PDF viewer!
