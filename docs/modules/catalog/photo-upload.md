# Photo upload

**Screen:** product form. **Tables:** none. The returned link goes into `products.images` when the product is saved.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

## POST /api/v1/owner/uploads
Owner only. A form upload (`multipart/form-data`) with one file named `file`, under 3 MB.

```http
POST /api/v1/owner/uploads
Cookie: sid=<session-token>
Content-Type: multipart/form-data

file=@photo.png
```
Response `201`:

```json
{ "url": "/api/v1/uploads/30cfa8d0-b033-468d-a41e-31a5cf05f824.png" }
```

**Logic**
1. Look at the file's first bytes: only real JPG, PNG or WebP files pass, whatever the name says.
2. With `CLOUDINARY_URL` set (production requires it), send it to the `shagun` folder on Cloudinary and return that `https://` link.
3. Otherwise save it on the server's disk under a new random name.

| Status | Message | When |
|---|---|---|
| 400 | Choose a JPG, PNG or WebP image under 3 MB | No file, or not a real image |
| 413 | File too large | Over 3 MB |

503 "The photo could not be saved. Please try again." is the reply when Cloudinary refuses (`photo-store.spec.ts`, not observed live).

## GET /api/v1/uploads/:name
Sends back a photo saved on disk. Public. Used only without Cloudinary.

```http
GET /api/v1/uploads/30cfa8d0-b033-468d-a41e-31a5cf05f824.png
```
Response `200`: the image itself, `Content-Type: image/png`, kept by browsers for 7 days.

**Logic:** the name must be a random id ending in png, jpg or webp, so no other file on the server can be asked for.

| Status | Message | When |
|---|---|---|
| 404 | Not Found | No such photo, or a name of another shape |
