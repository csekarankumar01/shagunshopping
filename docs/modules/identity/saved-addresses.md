# Saved addresses

**Screens:** `/account` and `/checkout`. **Table:** `addresses`. Needs sign-in.

Examples are real replies, recorded on 2027-01-01 from this code running on the test database with made-up data. Codes and session tokens are replaced with placeholders.

An order keeps its own copy of the address, so removing a saved one never changes an old order.

## GET /api/v1/addresses
The signed-in person's addresses, newest first. Checkout picks the first.

Request (signed in):

```http
GET /api/v1/addresses
Cookie: sid=<session-token>
```

Response `200`:

```json
[
  {
    "id": "04c6be09-cfdf-4f6d-8cd7-47f45807752e",
    "userId": "7cb7ca66-924d-4b72-8995-27bee6970c92",
    "fullName": "Asha Verma",
    "phone": "9876543210",
    "line1": "12 Abu Lane",
    "line2": null,
    "city": "Meerut",
    "state": "Uttar Pradesh",
    "pincode": "250001",
    "createdAt": "2027-01-01T11:58:34.461Z"
  }
]
```

**Tables:** reads `addresses`.

## POST /api/v1/addresses
| Field | Rule |
|---|---|
| `fullName`, `city`, `state` | Required, up to 60 characters |
| `phone` | 10 digits, starting 6 to 9 |
| `line1` | Required, up to 120 characters |
| `line2` | Optional, up to 120 characters |
| `pincode` | 6 digits |

Request (signed in):

```http
POST /api/v1/addresses
Cookie: sid=<session-token>
Content-Type: application/json

{
  "fullName": "Asha Verma",
  "phone": "9876543210",
  "line1": "12 Abu Lane",
  "city": "Meerut",
  "state": "Uttar Pradesh",
  "pincode": "250001"
}
```

Response `201`:

```json
{
  "id": "04c6be09-cfdf-4f6d-8cd7-47f45807752e",
  "userId": "7cb7ca66-924d-4b72-8995-27bee6970c92",
  "fullName": "Asha Verma",
  "phone": "9876543210",
  "line1": "12 Abu Lane",
  "line2": null,
  "city": "Meerut",
  "state": "Uttar Pradesh",
  "pincode": "250001",
  "createdAt": "2027-01-01T11:58:34.461Z"
}
```
| Status | Message | When |
|---|---|---|
| 400 | phone: Enter a 10-digit mobile number / pincode: Enter a 6-digit PIN code | Fields break the rules |

**Logic:** saved against the signed-in person, whatever the request says. **Tables:** adds to `addresses`.

## DELETE /api/v1/addresses/:id
Request (signed in):

```http
DELETE /api/v1/addresses/04c6be09-cfdf-4f6d-8cd7-47f45807752e
Cookie: sid=<session-token>
```

Response `200`:

```json
{}
```

**Logic:** deletes only if the address belongs to the caller.

| Status | Message | When |
|---|---|---|
| 404 | Address not found | Already gone, or someone else's |
| 400 | Validation failed (uuid is expected) | The id is not a valid id |

**Tables:** deletes from `addresses`.
