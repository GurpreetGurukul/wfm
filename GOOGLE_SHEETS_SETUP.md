# Google Sheets course catalog

The site reads the published CSV from one Google Sheets tab. The starter `courses.csv` includes the current workshop and courses and can be imported into a new spreadsheet.

## Connect your sheet

1. In Google Drive, create a Google Sheet by importing `courses.csv` (`File` → `Import` → `Upload`). Name the tab `Courses`.
2. In the sheet, choose `File` → `Share` → `Publish to web`. Select only the `Courses` tab and choose `Comma-separated values (.csv)`, then publish it.
3. Copy the published CSV URL and paste it between the quotes in `courses-config.js`:

   ```js
   window.COURSE_CSV_URL = "PASTE_PUBLISHED_CSV_URL_HERE";
   ```

4. Save and deploy the updated site. The site stores the latest loaded CSV in the current browser tab so the course and Home pages stay consistent while navigating. Use the browser's Reload button to fetch a fresh CSV. Google can still take a short time to publish spreadsheet edits.

Publishing makes the selected tab readable to anyone with the published link. Keep private information out of that tab. Only spreadsheet editors can change the courses.

## Manage courses

- Add a course by adding a row. Set `id` to a unique lowercase slug using letters, numbers, or hyphens, such as `new-course`.
- Set `active` to `TRUE` to show a course or `FALSE` to hide it. You can also delete a row.
- `sort_order` controls the order of cards; lower numbers appear first.
- Keep the first row of column names unchanged. Separate multiple `features` and `topics` with `|`.
- Use `card_image_url` for the optional listing card image and `image_url` for the course detail image. Cards without a `card_image_url` do not show an image.
- A course card and its detail page are both generated from the same row. The `course.html?id=...` links are generated automatically.

## Drive images

1. In Google Drive, share each image with **Anyone with the link** set to **Viewer**.
2. Either paste the normal Drive file-sharing link into `card_image_url`, `image_url`, or `qr_image_url`, or use this direct thumbnail URL with `FILE_ID` from the sharing link:

   ```text
   https://drive.google.com/thumbnail?id=FILE_ID&sz=w1200
   ```

The main image appears on the card and the course page. The QR image is optional. Public Drive images can be throttled by Google, so use them for a modest-traffic site.

## Column reference

| Column | Purpose |
| --- | --- |
| `id` | Unique lowercase ID used in the course page URL |
| `active` | `TRUE` to show, `FALSE` to hide |
| `sort_order` | Card order, ascending |
| `title`, `badge`, `description`, `price` | Card and page heading information |
| `detail_badge` | Optional badge shown on the course detail page; defaults to `badge` |
| `image_url` | Public image URL used on the course detail page |
| `card_image_url` | Optional public image URL used only on course cards |
| `subtitle`, `duration`, `classes`, `format`, `max_candidates` | Detail page information |
| `features`, `topics` | Multiple values separated by `|` |
| `enroll_label`, `enroll_url` | Button text and registration link |
| `one_time_payment`, `installment_option`, `reservation`, `payment_note` | Optional payment details |
| `qr_image_url` | Optional public payment QR image |
| `footer_message`, `email`, `phone` | Detail page contact information |
